import re, sys

path = r'D:\Ai Local Probelm Reporting\backend\complaints\chat_view.py'
with open(path, 'r', encoding='utf-8') as f:
    src = f.read()

# ============================================================
# FIX 1: GREETINGS — use word-boundary matching, not substring
# Replace the greeting check logic
# ============================================================
OLD_GREETINGS_DEF = '''GREETINGS = {"hi", "hello", "hey", "hii", "helo", "good morning", "good afternoon",
             "good evening", "namaste", "നമസ്കാരം", "vanakkam"}'''

NEW_GREETINGS_DEF = '''GREETINGS = {"hi", "hello", "hey", "hii", "helo", "good morning", "good afternoon",
             "good evening", "namaste", "നമസ്കാരം", "vanakkam"}

def _is_greeting(text_lower: str) -> bool:
    """Word-boundary greeting check to avoid matching 'hi' inside 'which', 'this', etc."""
    for g in GREETINGS:
        # Use word boundary regex so 'hi' doesn\'t match 'which' or 'this'
        if re.search(r\'\\b\' + re.escape(g) + r\'\\b\', text_lower):
            return True
    return False'''

if OLD_GREETINGS_DEF in src:
    src = src.replace(OLD_GREETINGS_DEF, NEW_GREETINGS_DEF, 1)
    print("FIX 1 (GREETINGS def): OK")
else:
    print("ERROR: GREETINGS def not found")
    sys.exit(1)

# ============================================================
# FIX 2: STATUS_WORDS — make it personal-only (require "my"/"mine"
#         or a complaint ID). Remove generic words like "track",
#         "check" that hijack FAQ queries.
# ============================================================
OLD_STATUS_WORDS = '''STATUS_WORDS = {"status", "update", "pending", "progress", "resolved", "my complaint",
                "complaints", "tracking", "track", "check", "what happened", "any update",
                "എന്റെ", "പരാതി", "शिकायत"}'''

NEW_STATUS_WORDS = '''# Words that ONLY mean "show me MY complaints" when present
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
    if re.search(r\'#?\\d+\', text_lower) and any(w in text_lower for w in _STATUS_CONTEXT):
        return True
    # Personal pronoun + status word
    has_pronoun = any(p in text_lower for p in _STATUS_PRONOUNS)
    has_context = any(w in text_lower for w in _STATUS_CONTEXT)
    return has_pronoun and has_context'''

if OLD_STATUS_WORDS in src:
    src = src.replace(OLD_STATUS_WORDS, NEW_STATUS_WORDS, 1)
    print("FIX 2 (STATUS_WORDS): OK")
else:
    print("ERROR: STATUS_WORDS not found")
    sys.exit(1)

# ============================================================
# FIX 3: Replace the greeting check line in _smart_chat
# ============================================================
OLD_GREETING_CHECK = '''    # ---- GREETING ----
    if any(g in text_lower for g in GREETINGS) and len(user_msg.split()) <= 4:'''

NEW_GREETING_CHECK = '''    # ---- GREETING ----
    if _is_greeting(text_lower) and len(user_msg.split()) <= 4:'''

if OLD_GREETING_CHECK in src:
    src = src.replace(OLD_GREETING_CHECK, NEW_GREETING_CHECK, 1)
    print("FIX 3 (greeting check): OK")
else:
    print("ERROR: greeting check line not found")
    sys.exit(1)

# ============================================================
# FIX 4: Replace the STATUS check line in _smart_chat
# ============================================================
OLD_STATUS_CHECK = '''    # ---- STATUS CHECK ----
    if any(w in text_lower for w in STATUS_WORDS):'''

NEW_STATUS_CHECK = '''    # ---- STATUS CHECK ----
    if _is_status_query(text_lower):'''

if OLD_STATUS_CHECK in src:
    src = src.replace(OLD_STATUS_CHECK, NEW_STATUS_CHECK, 1)
    print("FIX 4 (status check): OK")
else:
    print("ERROR: status check line not found")
    sys.exit(1)

# ============================================================
# FIX 5: Expand FAQ topics and add system info + "how to report"
# ============================================================
OLD_FAQ = '''    # ---- SYSTEM / FAQ QUESTIONS ----
    faq_answers = {
        ("department", "handle", "who"): (
            "🏢 **Department responsibilities:**\\n\\n"
            "• 🗑️ Garbage → Sanitation Department\\n"
            "• 🛣️ Damaged Roads → Public Works Department (PWD)\\n"
            "• 💡 Streetlights → Electrical Department\\n"
            "• 💧 Water Leakage → Kerala Water Authority (KWA)\\n"
            "• 🌊 Drainage → Municipal Drainage Division\\n"
            "• 📋 Other → General Administration"
        ),
        ("priority", "critical", "mean", "level"): (
            "⚡ **Priority levels:**\\n\\n"
            "🔴 **Critical** — Safety hazard, resolved within 24 hours\\n"
            "🟠 **High** — Significant issue, resolved within 2-3 days\\n"
            "🟡 **Medium** — Noticeable problem, resolved within 1 week\\n"
            "🟢 **Low** — Minor inconvenience, resolved within 2 weeks"
        ),
        ("how long", "resolution", "time", "resolve"): (
            "⏱️ **Typical resolution times:**\\n\\n"
            "• Critical issues: **24 hours**\\n"
            "• High priority: **2-3 days**\\n"
            "• Medium priority: **1 week**\\n"
            "• Low priority: **2 weeks**\\n\\n"
            "Times may vary based on department workload."
        ),
        ("how", "file", "submit", "report", "complaint"): (
            "📝 **How to file a complaint:**\\n\\n"
            "Just describe your problem to me in plain language! For example:\\n"
            "_\\"There\'s a pothole on MG Road near the bus stop\\"_\\n\\n"
            "I\'ll capture the details and offer to redirect you to the full Report Problem page, "
            "where you can add photos and your GPS location before submitting."
        ),
        ("what", "category", "categories", "type"): (
            "📂 **Complaint categories:**\\n\\n"
            "• 🗑️ Garbage\\n"
            "• 🛣️ Damaged Roads\\n"
            "• 💡 Streetlights\\n"
            "• 💧 Water Leakage\\n"
            "• 🌊 Drainage\\n"
            "• 📋 Other"
        ),
    }

    for keywords, answer in faq_answers.items():
        if any(kw in text_lower for kw in keywords):
            return answer'''

NEW_FAQ = '''    # ---- SYSTEM / FAQ QUESTIONS ----
    # Each entry: (tuple-of-keywords, answer)
    # Checked in ORDER — first match wins. More specific entries first.
    faq_entries = [
        (
            ("department", "sanitation", "pwd", "electrical", "kwa", "drainage division", "which team", "which dept"),
            "🏢 **Department responsibilities:**\\n\\n"
            "• 🗑️ Garbage → Sanitation Department\\n"
            "• 🛣️ Damaged Roads → Public Works Department (PWD)\\n"
            "• 💡 Streetlights → Electrical Department\\n"
            "• 💧 Water Leakage → Kerala Water Authority (KWA)\\n"
            "• 🌊 Drainage → Municipal Drainage Division\\n"
            "• 📋 Other → General Administration"
        ),
        (
            ("priority", "critical", "urgency", "severity", "high priority", "low priority", "medium priority"),
            "⚡ **Priority levels:**\\n\\n"
            "🔴 **Critical** — Safety hazard, resolved within 24 hours\\n"
            "🟠 **High** — Significant issue, resolved within 2-3 days\\n"
            "🟡 **Medium** — Noticeable problem, resolved within 1 week\\n"
            "🟢 **Low** — Minor inconvenience, resolved within 2 weeks"
        ),
        (
            ("how long", "resolution time", "time to resolve", "takes to", "resolved in", "within how many"),
            "⏱️ **Typical resolution times:**\\n\\n"
            "• Critical issues: **24 hours**\\n"
            "• High priority: **2-3 days**\\n"
            "• Medium priority: **1 week**\\n"
            "• Low priority: **2 weeks**\\n\\n"
            "Times may vary based on department workload."
        ),
        (
            ("category", "categories", "types of complaint", "type of issue", "kind of problem"),
            "📂 **Complaint categories:**\\n\\n"
            "• 🗑️ Garbage\\n"
            "• 🛣️ Damaged Roads\\n"
            "• 💡 Streetlights\\n"
            "• 💧 Water Leakage\\n"
            "• 🌊 Drainage\\n"
            "• 📋 Other"
        ),
        (
            ("system info", "system information", "how does it work", "how does this work",
             "about the system", "tell me about", "how the system", "what is fixmystreet",
             "how does fixmystreet", "what can you do", "what can you help"),
            "ℹ️ **About FixMyStreet Local:**\\n\\n"
            "FixMyStreet Local is an AI-powered civic complaint management system for Kerala, India.\\n\\n"
            "**How it works:**\\n"
            "1. 📝 You describe a problem (road damage, garbage, streetlight, etc.)\\n"
            "2. 🤖 Our AI classifies it and sets priority automatically\\n"
            "3. 📨 It\'s routed to the right department\\n"
            "4. 📊 You can track status updates in real time\\n\\n"
            "**You can ask me to:**\\n"
            "• File a complaint — just describe the problem\\n"
            "• Check your complaint status\\n"
            "• Explain departments, priorities, or resolution times"
        ),
        (
            ("how to file", "how to report", "how to submit", "how do i file", "how do i report",
             "how do i submit", "file a complaint", "report a problem", "submit a complaint",
             "raise a complaint", "register a complaint"),
            "📝 **How to file a complaint:**\\n\\n"
            "**Option 1 — Chat with me:**\\n"
            "Just describe your problem: _\\"There\'s garbage piling up near MG Road\\"_\\n"
            "I\'ll extract the details and show you a summary, then redirect you to the form.\\n\\n"
            "**Option 2 — Report Problem page:**\\n"
            "Click **Report Problem** in the top menu → fill in the form → add a photo → submit.\\n\\n"
            "Either way, the AI will auto-classify and route it to the right team. ✅"
        ),
        (
            ("track", "tracking", "how to track", "follow up", "follow-up", "monitor"),
            "📊 **Tracking your complaints:**\\n\\n"
            "• Go to **My Reports** or **Track Reports** in the top menu\\n"
            "• Or ask me: _\\"What is the status of my complaints?\\"_\\n"
            "• Or ask about a specific one: _\\"What happened to complaint #42?\\"_\\n\\n"
            "You\'ll see status updates and any notes added by the authority."
        ),
    ]

    for keywords, answer in faq_entries:
        if any(kw in text_lower for kw in keywords):
            return answer'''

if OLD_FAQ in src:
    src = src.replace(OLD_FAQ, NEW_FAQ, 1)
    print("FIX 5 (FAQ expansion): OK")
else:
    print("ERROR: FAQ block not found")
    sys.exit(1)

with open(path, 'w', encoding='utf-8') as f:
    f.write(src)
print("All fixes applied.")
