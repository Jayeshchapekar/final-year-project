"""
Step 5: Entity extraction.

Given a farmer's message, this extracts:
- equipment_category (Tractor, Harvester, Rotavator, etc.)
- service (Ploughing, Harvesting, etc.)
- date (tomorrow, next monday, 15 august, etc.)

Equipment/service names are pulled from the database so they always
match what's actually in equipment_categories / services tables.
"""

import re
from datetime import datetime, timedelta
try:
    import dateparser
    import dateparser.search
except Exception:
    dateparser = None

try:
    from dateutil import parser as dateutil_parser
except Exception:
    dateutil_parser = None


# ---------- 1. Load known equipment categories & services from DB ----------

def load_known_entities(db_connection):
    """
    Fetch equipment category names and service names from the DB
    so extraction always matches real values, not a hardcoded list.
    Returns two lists of lowercase strings.
    """
    cursor = db_connection.cursor(dictionary=True)

    cursor.execute("SELECT category_name FROM equipment_categories WHERE is_active = 1")
    categories = [row["category_name"].lower() for row in cursor.fetchall()]

    cursor.execute("SELECT service_name FROM services WHERE is_active = 1")
    services = [row["service_name"].lower() for row in cursor.fetchall()]

    cursor.close()
    return categories, services


# ---------- 2. Extract equipment / service by keyword matching ----------

def extract_equipment(text: str, known_categories: list) -> str | None:
    """
    Returns the matched equipment category name (original case as stored
    in DB is not preserved here -- caller should re-fetch with the id/name).
    Handles simple aliases like 'tiller' -> 'power tiller'.
    """
    text_lower = text.lower()

    aliases = {
        "tiller": "power tiller",
        "combine": "harvester",
        "leveler": "laser land leveler",
        "leveller": "laser land leveler",
    }

    for alias, real_name in aliases.items():
        if alias in text_lower and real_name in known_categories:
            return real_name

    for category in known_categories:
        if category in text_lower:
            return category

    return None


def extract_service(text: str, known_services: list) -> str | None:
    text_lower = text.lower()
    for service in known_services:
        if service in text_lower:
            return service
    return None


# ---------- 3. Extract date using dateparser ----------

DATE_SIGNAL_WORDS = [
    "aaj", "kal", "parso", "today", "tomorrow", "monday", "tuesday",
    "wednesday", "thursday", "friday", "saturday", "sunday",
    "january", "february", "march", "april", "may", "june", "july",
    "august", "september", "october", "november", "december",
    "week", "hafte", "din",
]


def extract_date(text: str) -> str | None:
    """
    Returns an ISO date string (YYYY-MM-DD) if a date/relative-date
    phrase is found in the text, else None.
    Handles: "kal", "tomorrow", "next monday", "15 august", etc.

    Only attempts parsing when the text contains a date-like signal
    (a weekday/month name, a relative-date word, or a digit) --
    otherwise dateparser can hallucinate dates from unrelated words.
    """
    text_lower = text.lower()

    has_digit = any(ch.isdigit() for ch in text_lower)
    has_signal_word = any(word in text_lower for word in DATE_SIGNAL_WORDS)

    if not (has_digit or has_signal_word):
        return None

    hindi_date_words = {
        "aaj": "today",
        "kal": "tomorrow",
        "parso": "day after tomorrow",
    }
    text_for_parsing = text_lower
    for hi_word, en_word in hindi_date_words.items():
        text_for_parsing = re.sub(rf"\b{hi_word}\b", en_word, text_for_parsing)

    if dateparser:
        try:
            settings = {
                "PREFER_DATES_FROM": "future",
                "RELATIVE_BASE": datetime.now()
            }
            result = dateparser.search.search_dates(text_for_parsing, settings=settings)
            if result:
                # search_dates returns list of (matched_text, datetime_obj)
                return result[0][1].strftime("%Y-%m-%d")
        except Exception:
            pass

    now = datetime.now()
    if "tomorrow" in text_for_parsing:
        return (now + timedelta(days=1)).strftime("%Y-%m-%d")
    if "day after tomorrow" in text_for_parsing:
        return (now + timedelta(days=2)).strftime("%Y-%m-%d")
    if "today" in text_for_parsing:
        return now.strftime("%Y-%m-%d")

    if dateutil_parser:
        try:
            dt = dateutil_parser.parse(text_for_parsing, fuzzy=True, default=now)
            return dt.strftime("%Y-%m-%d")
        except Exception:
            pass

    return None


# ---------- 4. Combined extraction ----------

def extract_entities(text: str, known_categories: list, known_services: list) -> dict:
    return {
        "equipment": extract_equipment(text, known_categories),
        "service": extract_service(text, known_services),
        "date": extract_date(text),
    }


# ---------- Quick manual test ----------
if __name__ == "__main__":
    # Fake known lists for standalone testing (normally comes from DB)
    known_categories = ["tractor", "harvester", "rotavator", "cultivator",
                         "seed drill", "sprayer", "power tiller", "thresher",
                         "baler", "laser land leveler"]
    known_services = ["ploughing", "rotavator", "cultivator", "seed sowing",
                       "spraying", "harvesting", "transportation", "water tank"]

    test_messages = [
        "mujhe kal tractor chahiye ploughing ke liye",
        "harvester available hai kya is weekend",
        "power tiller chahiye 15 august ko",
        "rotavator ka price kya hai",
    ]

    for msg in test_messages:
        entities = extract_entities(msg, known_categories, known_services)
        print(f"'{msg}'\n  -> {entities}\n")
