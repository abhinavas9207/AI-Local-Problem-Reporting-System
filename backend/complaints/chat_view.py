"""
chat_view.py — AI Civic Assistant backend for FixMyStreet Local
POST /api/chat/

Two-tier design:
  1. If ANTHROPIC_API_KEY is set → uses Claude claude-opus-4-5 with tool calling
  2. If key is missing → uses a built-in smart rule-based chatbot (always works)

Response format:
  { "reply": str, "draft": null | { title, category, location, description } }
  "draft" is set when the bot has collected enough info to redirect to Report Problem page.
"""
import json
import re
from django.conf import settings
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status as drf_status
from .models import User, Complaint
from .ai_service import classify_complaint

# ---------------------------------------------------------------------------
# Rate limiter (in-memory, resets on server restart)
# ---------------------------------------------------------------------------
_rate_counts: dict = {}
RATE_LIMIT = 100

# ---------------------------------------------------------------------------
# System prompt for Claude
# ---------------------------------------------------------------------------
SYSTEM_PROMPT = """You are a helpful AI civic assistant for FixMyStreet Local, an AI-powered local problem reporting system in Kerala, India.

Your responsibilities:
1. Help citizens file complaints about local problems — potholes, garbage, broken streetlights, water leakage, drainage issues, etc.
2. Answer questions about the status of their complaints.
3. Explain how the system works (departments, priority levels, resolution times).
4. Be friendly, concise, and empathetic.

Strict rules:
- ONLY discuss civic issues, complaint filing, and system-related questions.
- NEVER discuss unrelated topics (politics, entertainment, personal matters).
- ALWAYS confirm before filing — show a summary and ask "Shall I submit this complaint?" first.
- Reply in the SAME language the user writes in (English, Malayalam, or Hindi).
- When extracting a complaint, identify: title, category, location, description.
- Valid categories: Garbage, Damaged Roads, Streetlights, Water Leakage, Drainage, Other.

Complaint filing flow:
Step 1 — User describes a problem in natural language.
Step 2 — Ask 1-2 clarifying questions if needed (location, severity).
Step 3 — Show a summary in EXACTLY this format (do not omit the markers):
  📋 Complaint Summary:
  • Title: [title]
  • Category: [category]
  • Location: [location]
  • Description: [description]
  
  Thank you for sharing the details! To report this issue officially, would you like to continue to the Report Problem page?
Step 4 — Wait for user confirmation. Do NOT auto-submit.

For status questions, call get_my_complaints first, then answer based on the returned data.

Priority meanings:
- Low: Minor inconvenience, resolved within 2 weeks
- Medium: Noticeable problem, resolved within 1 week
- High: Significant issue affecting many, resolved within 2-3 days
- Critical: Safety hazard, resolved within 24 hours

Departments:
- Garbage → Sanitation Department
- Damaged Roads → Public Works Department (PWD)
- Streetlights → Electrical Department
- Water Leakage → Kerala Water Authority (KWA)
- Drainage → Municipal Drainage Division
- Other → General Administration
"""

TOOLS = [
    {
        "name": "get_my_complaints",
        "description": "Fetch the current logged-in user's complaints to answer status questions. Returns up to 10 most recent.",
        "input_schema": {
            "type": "object",
            "properties": {
                "status_filter": {
                    "type": "string",
                    "description": "Filter by complaint status.",
                    "enum": ["All", "Pending", "In Progress", "Resolved", "Rejected"],
                }
            },
            "required": [],
        },
    },
]

# ---------------------------------------------------------------------------
# Auth helper
# ---------------------------------------------------------------------------
def _get_user_from_token(token: str):
    if not token or not token.startswith("tok-"):
        return None
    parts = token.split("-", 2)
    if len(parts) < 2:
        return None
    try:
        return User.objects.get(id=int(parts[1]))
    except (ValueError, User.DoesNotExist):
        return None

# ---------------------------------------------------------------------------
# Tool executor
# ---------------------------------------------------------------------------
def _execute_tool(name: str, tool_input: dict, user: User) -> dict:
    if name == "get_my_complaints":
        status_filter = tool_input.get("status_filter", "All")
        qs = Complaint.objects.filter(user=user)
        if status_filter and status_filter != "All":
            qs = qs.filter(status=status_filter)
        qs = qs.order_by("-created_at")[:10]
        return {
            "complaints": [
                {
                    "id": c.id,
                    "title": c.title,
                    "category": c.category,
                    "location": c.location,
                    "status": c.status,
                    "priority": c.priority,
                    "admin_notes": c.admin_notes or "",
                    "created_at": c.created_at.strftime("%Y-%m-%d"),
                }
                for c in qs
            ]
        }
    return {"error": f"Unknown tool: {name}"}

# ---------------------------------------------------------------------------
# Draft extractor — parses the bot's summary message to get form prefill data
# ---------------------------------------------------------------------------
def _extract_draft_from_summary(text: str) -> dict | None:
    """
    If the reply contains a '📋 Complaint Summary:' block, extract the
    draft fields to pre-fill the Report Problem form.
    """
    if "📋 Complaint Summary" not in text and "Complaint Summary" not in text:
        return None

    title_m = re.search(r'Title:\s*(.+)', text)
    cat_m = re.search(r'Category:\s*(.+)', text)
    loc_m = re.search(r'Location:\s*(.+)', text)
    desc_m = re.search(r'Description:\s*(.+)', text)

    if not (title_m and cat_m):
        return None

    # Clean up the extracted values (strip bullet chars, markdown bold, etc.)
    def clean(s):
        return re.sub(r'[*_•]', '', s).strip()

    title = clean(title_m.group(1))
    category = clean(cat_m.group(1))
    location = clean(loc_m.group(1)) if loc_m else ""
    description = clean(desc_m.group(1)) if desc_m else ""

    # Validate category
    valid_cats = ["Garbage", "Damaged Roads", "Streetlights", "Water Leakage", "Drainage", "Other"]
    if category not in valid_cats:
        # Try to match partially
        matched = next((c for c in valid_cats if c.lower() in category.lower()), "Other")
        category = matched

    return {
        "title": title[:100],
        "category": category,
        "location": location,
        "description": description,
    }

# ---------------------------------------------------------------------------
# Content block serializer for Claude agentic loop
# ---------------------------------------------------------------------------
def _blocks_to_params(content_blocks) -> list:
    result = []
    for block in content_blocks:
        btype = getattr(block, "type", None)
        if btype == "text":
            result.append({"type": "text", "text": block.text})
        elif btype == "tool_use":
            result.append({"type": "tool_use", "id": block.id, "name": block.name, "input": block.input})
        elif btype == "thinking":
            result.append({"type": "thinking", "thinking": getattr(block, "thinking", "")})
    return result

# ---------------------------------------------------------------------------
# Claude-powered path
# ---------------------------------------------------------------------------
def _claude_chat(messages: list, user: User, api_key: str) -> str:
    import anthropic as _anthropic
    client = _anthropic.Anthropic(api_key=api_key)
    system_prompt = (
        SYSTEM_PROMPT
        + f"\n\nLogged-in user: {user.name} (ID: {user.id}), "
        f"Area: {getattr(user, 'area', 'Unknown') or 'Unknown'}"
    )
    current_messages = messages[:]
    for _round in range(6):
        try:
            response = client.messages.create(
                model="claude-opus-4-5",
                max_tokens=1024,
                system=system_prompt,
                tools=TOOLS,
                messages=current_messages,
            )
        except _anthropic.APIStatusError as exc:
            raise RuntimeError(f"Claude API error ({exc.status_code}): {exc.message}")

        stop_reason = response.stop_reason
        if stop_reason == "end_turn":
            return "".join(
                getattr(b, "text", "") for b in response.content if getattr(b, "type", "") == "text"
            ).strip()

        if stop_reason == "tool_use":
            current_messages.append({"role": "assistant", "content": _blocks_to_params(response.content)})
            tool_results = []
            for block in response.content:
                if getattr(block, "type", "") == "tool_use":
                    result_data = _execute_tool(block.name, block.input, user)
                    tool_results.append({
                        "type": "tool_result",
                        "tool_use_id": block.id,
                        "content": json.dumps(result_data),
                    })
            if tool_results:
                current_messages.append({"role": "user", "content": tool_results})
            continue

        return "".join(
            getattr(b, "text", "") for b in response.content if getattr(b, "type", "") == "text"
        ).strip() or "I ran into an issue. Please try again."

    return "I encountered an unexpected loop. Please try again."

# ---------------------------------------------------------------------------
# Smart rule-based chatbot (works WITHOUT any API key)
# ---------------------------------------------------------------------------

CONFIRM_WORDS = {"yes", "ok", "submit", "confirm", "sure", "go ahead", "proceed",
                 "haan", "ha", "ശരി", "അതെ", "हाँ", "हां", "yeah", "yep", "do it", "file it"}

DENY_WORDS = {"no", "cancel", "stop", "don't", "nope", "no thanks", "back", "nahi", "വേണ്ട"}

GREETINGS = {"hi", "hello", "hey", "hii", "helo", "good morning", "good afternoon",
             "good evening", "namaste", "നമസ്കാരം", "vanakkam"}

def _is_greeting(text_lower: str) -> bool:
    """Word-boundary greeting check to avoid matching 'hi' inside 'which', 'this', etc."""
    for g in GREETINGS:
        # Use word boundary regex so 'hi' doesn't match 'which' or 'this'
        if re.search(r'\b' + re.escape(g) + r'\b', text_lower):
            return True
    return False

# Words that ONLY mean "show me MY complaints" when present
STATUS_WORDS = {"my complaint", "my complaints", "my reports", "my issues",
                "what happened", "any update", "എന്റെ", "പരാതി", "शिकायत"}

# Personal pronouns that make a status query personal
_STATUS_PRONOUNS = {"my ", "mine", "i filed", "i reported", "i submitted", "i raised"}

# Status-related words that must co-occur with a personal pronoun
_STATUS_CONTEXT = {"status", "update", "pending", "progress", "resolved", "rejected",
                   "tracking", "track", "check", "complaint", "complaints", "report"}

def _is_status_query(text_lower: str) -> bool:
    """Return True only when user is clearly asking about THEIR OWN complaints."""
    # Direct match on personal phrases
    if any(w in text_lower for w in STATUS_WORDS):
        return True
    # Complaint number reference: #42 or "complaint 42"
    if re.search(r'#?\d+', text_lower) and any(w in text_lower for w in _STATUS_CONTEXT):
        return True
    # Personal pronoun + status word
    has_pronoun = any(p in text_lower for p in _STATUS_PRONOUNS)
    has_context = any(w in text_lower for w in _STATUS_CONTEXT)
    return has_pronoun and has_context

CATEGORY_MAP = {
    "garbage": "Garbage",
    "trash": "Garbage",
    "waste": "Garbage",
    "litter": "Garbage",
    "rubbish": "Garbage",
    "dump": "Garbage",
    "pothole": "Damaged Roads",
    "road": "Damaged Roads",
    "pavement": "Damaged Roads",
    "asphalt": "Damaged Roads",
    "broken road": "Damaged Roads",
    "streetlight": "Streetlights",
    "light": "Streetlights",
    "lamp": "Streetlights",
    "dark": "Streetlights",
    "bulb": "Streetlights",
    "water": "Water Leakage",
    "leak": "Water Leakage",
    "pipe": "Water Leakage",
    "burst": "Water Leakage",
    "flood": "Water Leakage",
    "drain": "Drainage",
    "drainage": "Drainage",
    "sewage": "Drainage",
    "gutter": "Drainage",
    "overflow": "Drainage",
    "blocked drain": "Drainage",
}

DEPT_MAP = {
    "Garbage": "Sanitation Department",
    "Damaged Roads": "Public Works Department (PWD)",
    "Streetlights": "Electrical Department",
    "Water Leakage": "Kerala Water Authority (KWA)",
    "Drainage": "Municipal Drainage Division",
    "Other": "General Administration",
}

def _detect_category(text: str) -> str:
    t = text.lower()
    for kw, cat in CATEGORY_MAP.items():
        if kw in t:
            return cat
    return "Other"

def _extract_location(text: str, user_area: str) -> str:
    patterns = [
        r'near\s+([\w\s,]+?)(?:\.|,|$)',
        r'\bon\s+([\w\s]+(?:road|street|avenue|lane|nagar|colony))',
        r'\bat\s+([\w\s,]+?)(?:\.|,|$)',
        r'\bin\s+([\w\s,]+?)(?:\.|,|$)',
    ]
    for pat in patterns:
        m = re.search(pat, text, re.IGNORECASE)
        if m:
            loc = m.group(1).strip().title()
            if len(loc) > 3:
                return loc
    return user_area or "Unknown Location"

def _format_complaints_list(complaints: list) -> str:
    if not complaints:
        return "You have no complaints filed yet. Would you like to report a problem?"
    lines = ["Here are your recent complaints:\n"]
    for c in complaints:
        emoji = {"Pending": "🕐", "In Progress": "🔧", "Resolved": "✅", "Rejected": "❌"}.get(c["status"], "📋")
        lines.append(f"{emoji} **#{c['id']} — {c['title']}**")
        lines.append(f"   Status: {c['status']} | Priority: {c['priority']}")
        lines.append(f"   Category: {c['category']} | Location: {c['location']}")
        if c.get("admin_notes"):
            lines.append(f"   📝 Note: {c['admin_notes']}")
        lines.append(f"   Filed: {c['created_at']}\n")
    return "\n".join(lines)

def _smart_chat(messages: list, user: User) -> str:
    """Rule-based chatbot — fully functional without any API key."""
    user_msg = ""
    for m in reversed(messages):
        if m.get("role") == "user":
            content = m.get("content", "")
            if isinstance(content, str):
                user_msg = content.strip()
                break

    if not user_msg:
        return "I didn't catch that. Could you please repeat?"

    text_lower = user_msg.lower()
    user_area = getattr(user, "area", "your area") or "your area"

    # ---- GREETING ----
    if _is_greeting(text_lower) and len(user_msg.split()) <= 4:
        return (
            f"Hi {user.name}! 👋 I'm your AI civic assistant.\n\n"
            "I can help you:\n"
            "• Report a civic problem — just describe it in plain language\n"
            "• Check the status of your existing complaints\n"
            "• Answer questions about departments and resolution times\n\n"
            "What problem are you facing today?"
        )

    # ---- PENDING REDIRECT CONFIRMATION (look in conversation history) ----
    pending_summary = None
    for i, m in enumerate(messages[:-1]):
        if m.get("role") == "assistant":
            content = m.get("content", "")
            if isinstance(content, str) and "📋 Complaint Summary" in content:
                # Only treat as pending if no later submission or cancellation
                later_done = [
                    mm for mm in messages[i+1:]
                    if mm.get("role") == "assistant" and (
                        "✅" in str(mm.get("content", "")) or
                        "cancelled" in str(mm.get("content", "")).lower()
                    )
                ]
                if not later_done:
                    pending_summary = content
                    break

    if pending_summary:
        if any(w in text_lower for w in DENY_WORDS):
            return (
                "No problem! The complaint details have been discarded.\n\n"
                "Feel free to describe a different issue or ask me anything else. 😊"
            )
        # For any other response after a summary, remind them of the two options
        # (the frontend handles the actual redirect buttons; here we just re-state)
        if any(w in text_lower for w in CONFIRM_WORDS) or "report" in text_lower or "continue" in text_lower:
            return (
                "Great! Please use the **Continue to Report Problem** button above "
                "to open the form with your details pre-filled. "
                "You can then add a photo, adjust the location, and submit officially. 📝"
            )

    # ---- STATUS CHECK ----
    if _is_status_query(text_lower):
        result = _execute_tool("get_my_complaints", {"status_filter": "All"}, user)
        complaints = result.get("complaints", [])

        num_m = re.search(r'#?(\d+)', user_msg)
        if num_m:
            cid = int(num_m.group(1))
            matching = [c for c in complaints if c["id"] == cid]
            if matching:
                c = matching[0]
                emoji = {"Pending": "🕐", "In Progress": "🔧", "Resolved": "✅", "Rejected": "❌"}.get(c["status"], "📋")
                reply = (
                    f"{emoji} **Complaint #{c['id']} — {c['title']}**\n\n"
                    f"• Status: **{c['status']}**\n"
                    f"• Category: {c['category']}\n"
                    f"• Location: {c['location']}\n"
                    f"• Priority: {c['priority']}\n"
                    f"• Filed: {c['created_at']}\n"
                )
                if c.get("admin_notes"):
                    reply += f"\n📝 Admin note: _{c['admin_notes']}_"
                return reply
            else:
                return f"I couldn't find complaint #{cid} in your records."

        filter_map = {
            "pending": "Pending", "in progress": "In Progress",
            "resolved": "Resolved", "rejected": "Rejected"
        }
        status_filter = "All"
        for kw, sf in filter_map.items():
            if kw in text_lower:
                status_filter = sf
                break

        if status_filter != "All":
            filtered = [c for c in complaints if c["status"] == status_filter]
            return _format_complaints_list(filtered)

        return _format_complaints_list(complaints)

    # ---- SYSTEM / FAQ QUESTIONS ----
    # Each entry: (tuple-of-keywords, answer)
    # Checked in ORDER — first match wins. More specific entries first.
    faq_entries = [
        (
            ("department", "sanitation", "pwd", "electrical", "kwa", "drainage division", "which team", "which dept"),
            "🏢 **Department responsibilities:**\n\n"
            "• 🗑️ Garbage → Sanitation Department\n"
            "• 🛣️ Damaged Roads → Public Works Department (PWD)\n"
            "• 💡 Streetlights → Electrical Department\n"
            "• 💧 Water Leakage → Kerala Water Authority (KWA)\n"
            "• 🌊 Drainage → Municipal Drainage Division\n"
            "• 📋 Other → General Administration"
        ),
        (
            ("priority", "critical", "urgency", "severity", "high priority", "low priority", "medium priority"),
            "⚡ **Priority levels:**\n\n"
            "🔴 **Critical** — Safety hazard, resolved within 24 hours\n"
            "🟠 **High** — Significant issue, resolved within 2-3 days\n"
            "🟡 **Medium** — Noticeable problem, resolved within 1 week\n"
            "🟢 **Low** — Minor inconvenience, resolved within 2 weeks"
        ),
        (
            ("how long", "resolution time", "time to resolve", "takes to", "resolved in", "within how many"),
            "⏱️ **Typical resolution times:**\n\n"
            "• Critical issues: **24 hours**\n"
            "• High priority: **2-3 days**\n"
            "• Medium priority: **1 week**\n"
            "• Low priority: **2 weeks**\n\n"
            "Times may vary based on department workload."
        ),
        (
            ("category", "categories", "types of complaint", "type of issue", "kind of problem"),
            "📂 **Complaint categories:**\n\n"
            "• 🗑️ Garbage\n"
            "• 🛣️ Damaged Roads\n"
            "• 💡 Streetlights\n"
            "• 💧 Water Leakage\n"
            "• 🌊 Drainage\n"
            "• 📋 Other"
        ),
        (
            ("system info", "system information", "how does it work", "how does this work",
             "about the system", "tell me about", "how the system", "what is fixmystreet",
             "how does fixmystreet", "what can you do", "what can you help"),
            "ℹ️ **About FixMyStreet Local:**\n\n"
            "FixMyStreet Local is an AI-powered civic complaint management system for Kerala, India.\n\n"
            "**How it works:**\n"
            "1. 📝 You describe a problem (road damage, garbage, streetlight, etc.)\n"
            "2. 🤖 Our AI classifies it and sets priority automatically\n"
            "3. 📨 It's routed to the right department\n"
            "4. 📊 You can track status updates in real time\n\n"
            "**You can ask me to:**\n"
            "• File a complaint — just describe the problem\n"
            "• Check your complaint status\n"
            "• Explain departments, priorities, or resolution times"
        ),
        (
            ("how to file", "how to report", "how to submit", "how do i file", "how do i report",
             "how do i submit", "file a complaint", "report a problem", "submit a complaint",
             "raise a complaint", "register a complaint"),
            "📝 **How to file a complaint:**\n\n"
            "**Option 1 — Chat with me:**\n"
            "Just describe your problem: _\"There's garbage piling up near MG Road\"_\n"
            "I'll extract the details and show you a summary, then redirect you to the form.\n\n"
            "**Option 2 — Report Problem page:**\n"
            "Click **Report Problem** in the top menu → fill in the form → add a photo → submit.\n\n"
            "Either way, the AI will auto-classify and route it to the right team. ✅"
        ),
        (
            ("track", "tracking", "how to track", "follow up", "follow-up", "monitor"),
            "📊 **Tracking your complaints:**\n\n"
            "• Go to **My Reports** or **Track Reports** in the top menu\n"
            "• Or ask me: _\"What is the status of my complaints?\"_\n"
            "• Or ask about a specific one: _\"What happened to complaint #42?\"_\n\n"
            "You'll see status updates and any notes added by the authority."
        ),
    ]

    for keywords, answer in faq_entries:
        if any(kw in text_lower for kw in keywords):
            return answer

    # ---- COMPLAINT FILING (extract from natural language → show summary with redirect prompt) ----
    complaint_triggers = [
        "there is", "there's", "i see", "noticed", "found", "problem", "issue", "broken",
        "not working", "need", "request", "complaint", "report", "pothole", "garbage",
        "light", "water", "drain", "road", "street", "ഉണ്ട്", "ആണ്", "है", "हैं",
        "electricity", "electric", "power", "cut",
    ]
    is_complaint = any(t in text_lower for t in complaint_triggers)
    if not is_complaint and len(user_msg.split()) >= 5:
        is_complaint = True

    if is_complaint:
        category = _detect_category(user_msg)
        location = _extract_location(user_msg, user_area)
        title_words = user_msg.split()[:8]
        title = " ".join(title_words).strip(".,!?").title()
        if len(title) > 80:
            title = title[:77] + "..."

        return (
            f"I understand you're facing a civic issue. Here's what I've captured:\n\n"
            f"📋 **Complaint Summary:**\n"
            f"• **Title:** {title}\n"
            f"• **Category:** {category}\n"
            f"• **Location:** {location}\n"
            f"• **Description:** {user_msg}\n\n"
            f"📌 This will be handled by the **{DEPT_MAP.get(category, 'General Administration')}**.\n\n"
            f"Thank you for sharing the details! To report this issue officially and help us resolve it faster, "
            f"would you like to continue to the Report Problem page?"
        )

    # ---- DEFAULT ----
    return (
        "I'm your civic assistant for FixMyStreet Local. I can help you:\n\n"
        "• 📝 **Report a problem** — just describe the issue in plain language\n"
        "• 📊 **Check status** — ask about your existing complaints\n"
        "• ❓ **System info** — departments, priorities, timelines\n\n"
        "What would you like to do?"
    )

# ---------------------------------------------------------------------------
# Main view
# ---------------------------------------------------------------------------
@api_view(["POST"])
def chat(request):
    """
    POST /api/chat/
    Headers: Authorization: Bearer tok-{id}-{email}
    Body:    { "messages": [{"role": "user"|"assistant", "content": "..."}, ...] }
    Response: { "reply": str, "draft": null | { title, category, location, description } }
    """
    # ---- Auth ----
    auth_header = request.headers.get("Authorization", "")
    token = auth_header.replace("Bearer ", "").strip() or request.data.get("token", "")
    user = _get_user_from_token(token)
    if not user:
        return Response({"error": "Authentication required."}, status=drf_status.HTTP_401_UNAUTHORIZED)

    # ---- Rate limit ----
    _rate_counts.setdefault(user.id, 0)
    if _rate_counts[user.id] >= RATE_LIMIT:
        return Response(
            {"error": "You have reached the message limit for this session. Please refresh the page."},
            status=drf_status.HTTP_429_TOO_MANY_REQUESTS,
        )
    _rate_counts[user.id] += 1

    # ---- Validate messages ----
    raw_messages = request.data.get("messages", [])
    if not isinstance(raw_messages, list) or not raw_messages:
        return Response({"error": "'messages' array is required."}, status=drf_status.HTTP_400_BAD_REQUEST)

    clean_messages = []
    for msg in raw_messages:
        role = msg.get("role")
        content = msg.get("content", "")
        if role in ("user", "assistant") and isinstance(content, str) and content.strip():
            clean_messages.append({"role": role, "content": content.strip()})

    if not clean_messages:
        return Response({"error": "No valid messages provided."}, status=drf_status.HTTP_400_BAD_REQUEST)

    # ---- Route to Claude or rule-based ----
    api_key = getattr(settings, "ANTHROPIC_API_KEY", "").strip()

    try:
        if api_key:
            reply = _claude_chat(clean_messages, user, api_key)
        else:
            reply = _smart_chat(clean_messages, user)
    except RuntimeError:
        reply = _smart_chat(clean_messages, user)
    except Exception as exc:
        return Response(
            {"error": f"Unexpected error: {str(exc)}"},
            status=drf_status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    # ---- Extract draft if the reply contains a complaint summary ----
    draft = _extract_draft_from_summary(reply)

    return Response({"reply": reply, "draft": draft})
