"""
ai_service.py – Keyword-based AI classifier for FixMyStreet Local
Classifies complaint text into category and priority with confidence score.
"""
import re


# ---------------------------------------------------------------------------
# Category rules – ordered by specificity (most specific first)
# Each rule: (category_name, [keywords], [strong_keywords_worth_2])
# Strong keywords count double so they win ties vs. generic words like "road"
# ---------------------------------------------------------------------------
_CATEGORY_RULES = [
    (
        "Garbage",
        ["garbage", "trash", "waste", "dump", "litter", "rubbish", "stench",
         "refuse", "debris", "filth", "dirty", "unclean", "decompos", "rot",
         "smell", "odour", "odor", "bin", "municipal waste"],
        ["garbage", "trash", "rubbish", "litter", "refuse"],          # strong
    ),
    (
        "Damaged Roads",
        ["pothole", "pavement", "asphalt", "tarmac", "broken road",
         "road damage", "road crack", "road broken", "road bad",
         "road bad condition", "bumpy", "speed breaker broken",
         "footpath broken", "sidewalk broken", "manhole", "road",
         "crack", "ditch", "unpaved"],
        ["pothole", "pavement", "asphalt", "manhole", "broken road"],  # strong
    ),
    (
        "Streetlights",
        ["streetlight", "street light", "lamp post", "lamp", "light",
         "dark street", "dark road", "pole", "bulb", "illuminat",
         "no light", "light broken", "light not working", "light out",
         "light off", "electrical pole"],
        ["streetlight", "street light", "lamp post", "lamp post"],    # strong
    ),
    (
        "Water Leakage",
        ["water leak", "pipe leak", "pipe burst", "water pipe", "burst pipe",
         "water main", "leak", "pipe", "water supply", "no water",
         "water cut", "water shortage", "moisture", "seepage",
         "water logging", "waterlogging", "puddle", "flood", "burst", "water"],
        ["water leak", "pipe burst", "burst pipe", "pipe leak", "leakage"],  # strong
    ),
    (
        "Drainage",
        ["drain", "drainage", "sewage", "sewer", "gutter", "overflow",
         "blocked drain", "clogged drain", "manhole overflow", "storm drain",
         "open drain", "drainage blocked", "drainage overflow",
         "drain clogged", "drainage clogged", "waterlogged", "stagnant water"],
        ["sewage", "drainage", "drain", "sewer", "gutter"],           # strong
    ),
    (
        "Electricity",
        ["electricity", "electric", "power cut", "power outage", "power failure",
         "no power", "transformer", "wire", "wires", "current", "voltage",
         "short circuit", "electric pole", "electrical fault", "power supply",
         "load shedding", "blackout"],
        ["electricity", "power cut", "power outage", "electric"],    # strong
    ),
]

# ---------------------------------------------------------------------------
# Priority rules – evaluated top-down, first match wins
# ---------------------------------------------------------------------------
_PRIORITY_RULES = [
    (
        "Critical",
        # Must be unmistakably dangerous/life-threatening
        ["urgent", "emergency", "life threatening", "dangerous",
         "accident", "fire", "burst pipe", "pipe burst", "gas leak",
         "collapse", "collapsed", "electric shock", "electrocution",
         "road collapse", "building collapse", "major flood"],
    ),
    (
        "High",
        # Significant impact but not life-threatening
        ["severe", "major", "flooding", "overflowing", "overflow",
         "no water supply", "no electricity", "power outage", "power failure",
         "weeks", "long time", "continuously", "repeated", "unresolved",
         "blocking traffic", "road blocked", "vehicle damage",
         "multiple", "entire area", "whole area", "whole street",
         "public nuisance", "health hazard", "disease"],
    ),
    (
        "Low",
        # Clearly minor
        ["minor", "small", "slight", "little", "tiny", "few days",
         "not urgent", "sometime", "occasionally", "mild"],
    ),
    # Default → Medium (returned when none of the above match)
]


def _word_in_text(word: str, text: str) -> bool:
    """Check if a keyword phrase appears in text (whole-word boundary for single words)."""
    if " " in word:
        return word in text            # phrase match is fine as substring
    return bool(re.search(r"\b" + re.escape(word) + r"\b", text))


def classify_complaint(title: str, description: str) -> dict:
    """
    Classify a complaint into category and priority.

    Returns:
        {
            "category":   str,   # e.g. "Damaged Roads"
            "priority":   str,   # "Low" | "Medium" | "High" | "Critical"
            "confidence": float, # 0.50 – 0.95
        }
    """
    # Combine title + description; title words carry extra weight
    text = (title.lower() + " " + title.lower() + " " + description.lower())

    # ----------------------------------------------------------------
    # Category scoring
    # ----------------------------------------------------------------
    best_cat   = "Other"
    best_score = 0

    for cat, keywords, strong_kws in _CATEGORY_RULES:
        score = 0
        for kw in keywords:
            if _word_in_text(kw, text):
                # Strong keywords count 2x to beat accidental generic hits
                score += 2 if kw in strong_kws else 1

        if score > best_score:
            best_cat   = cat
            best_score = score

    # Confidence: 0.50 base + 0.08 per matched keyword point, capped at 0.95
    confidence = round(min(0.95, 0.50 + best_score * 0.08), 2)

    # ----------------------------------------------------------------
    # Priority detection
    # ----------------------------------------------------------------
    priority = "Medium"
    for pri, keywords in _PRIORITY_RULES:
        if any(_word_in_text(kw, text) for kw in keywords):
            priority = pri
            break

    return {
        "category":   best_cat,
        "priority":   priority,
        "confidence": confidence,
    }
