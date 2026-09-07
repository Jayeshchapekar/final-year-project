"""
Step 6: Dialogue Manager + Flask API.

This is the core chatbot server. It:
1. Receives a farmer's message via POST /chat
2. Classifies the intent (using the model trained in train_intent_model.py)
3. Extracts entities (equipment, service, date) from the message
4. Tracks conversation state per user (slot filling across turns)
5. Queries/updates the real agriconnect database
6. Returns a reply

Run with:  python app.py
Test with: POST http://127.0.0.1:5000/chat  body: {"user_id": "...", "message": "..."}
"""

import os
import re
import uuid
import joblib
import mysql.connector
from flask import Flask, request, jsonify
from dotenv import load_dotenv

try:
    from app.chatbot.entity_extraction import extract_entities, load_known_entities
except ImportError:
    from entity_extraction import extract_entities, load_known_entities

load_dotenv()

app = Flask(__name__)

# ---------- Load trained model + vectorizer once at startup ----------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "intent_model.pkl")
VECTORIZER_PATH = os.path.join(BASE_DIR, "vectorizer.pkl")

if os.path.exists(MODEL_PATH) and os.path.exists(VECTORIZER_PATH):
    model = joblib.load(MODEL_PATH)
    vectorizer = joblib.load(VECTORIZER_PATH)
else:
    model = None
    vectorizer = None

# Below this confidence, treat the prediction as fallback instead of
# trusting a low-confidence guess.
CONFIDENCE_THRESHOLD = 0.35

# ---------- In-memory session store ----------
# NOTE: this resets whenever the Flask server restarts, and won't work
# across multiple server processes. Fine for a prototype/demo; swap for
# Redis before real deployment.
sessions = {}


def clean_text(text: str) -> str:
    text = text.lower()
    text = re.sub(r"[^a-z0-9\u0900-\u097F\s]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def get_db_connection():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "agriconnect"),
        port=int(os.getenv("DB_PORT", 3306))
    )


# ---------- Cache known equipment/service names (refresh occasionally in real use) ----------
try:
    _db_for_cache = get_db_connection()
    KNOWN_CATEGORIES, KNOWN_SERVICES = load_known_entities(_db_for_cache)
    _db_for_cache.close()
except Exception:
    KNOWN_CATEGORIES = [
        "tractor", "harvester", "rotavator", "cultivator",
        "seed drill", "sprayer", "power tiller", "thresher",
        "baler", "laser land leveler"
    ]
    KNOWN_SERVICES = [
        "ploughing", "rotavator", "cultivator", "seed sowing",
        "spraying", "harvesting", "transportation", "water tank"
    ]


def classify_intent(text: str):
    cleaned = clean_text(text)
    vec = vectorizer.transform([cleaned])
    pred = model.predict(vec)[0]
    confidence = model.predict_proba(vec).max()

    if confidence < CONFIDENCE_THRESHOLD:
        return "fallback", confidence
    return pred, confidence


def get_session(user_id: str) -> dict:
    if user_id not in sessions:
        sessions[user_id] = {
            "intent": None,
            "slots": {"equipment": None, "service": None, "date": None},
        }
    return sessions[user_id]


def reset_session(user_id: str):
    sessions[user_id] = {
        "intent": None,
        "slots": {"equipment": None, "service": None, "date": None},
    }


# =====================================================================
# Intent handlers -- each returns a reply string
# =====================================================================

def handle_greeting():
    return ("Namaste! Main aapki equipment booking mein madad kar sakta hoon. "
            "Aap poochh sakte hain: equipment available hai kya, price kya hai, "
            "ya booking karna chahte hain.")


def handle_fallback():
    return ("Maaf kijiye, mujhe samajh nahi aaya. Aap equipment availability, "
            "price, ya booking ke baare mein pooch sakte hain.")


def handle_check_availability(session):
    equipment = session["slots"]["equipment"]

    if not equipment:
        return "Kaunsa equipment check karna hai? (jaise: Tractor, Harvester, Rotavator)"

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT e.equipment_name, e.status, e.brand_name
        FROM equipment e
        JOIN equipment_categories c ON e.category_id = c.id
        WHERE LOWER(c.category_name) = %s AND e.is_active = 1
    """, (equipment,))
    results = cursor.fetchall()
    cursor.close()
    conn.close()

    if not results:
        return f"Maaf kijiye, abhi {equipment} category mein koi equipment registered nahi hai."

    available = [r for r in results if r["status"] == "AVAILABLE"]
    if not available:
        return f"{equipment} abhi available nahi hai. Sab {equipment} booked ya maintenance mein hain."

    names = ", ".join(f"{r['equipment_name']} ({r['brand_name']})" for r in available)
    return f"Haan, ye {equipment} available hain: {names}"


def handle_check_price(session):
    equipment = session["slots"]["equipment"]
    service = session["slots"]["service"]

    if not equipment:
        return "Kis equipment ka price jaanna chahte hain?"

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    if service:
        cursor.execute("""
            SELECT e.equipment_name, s.service_name, ep.price, s.service_unit
            FROM equipment_pricing ep
            JOIN equipment e ON ep.equipment_id = e.id
            JOIN equipment_categories c ON e.category_id = c.id
            JOIN services s ON ep.service_id = s.id
            WHERE LOWER(c.category_name) = %s AND LOWER(s.service_name) = %s
              AND ep.is_active = 1
        """, (equipment, service))
    else:
        cursor.execute("""
            SELECT e.equipment_name, s.service_name, ep.price, s.service_unit
            FROM equipment_pricing ep
            JOIN equipment e ON ep.equipment_id = e.id
            JOIN equipment_categories c ON e.category_id = c.id
            JOIN services s ON ep.service_id = s.id
            WHERE LOWER(c.category_name) = %s AND ep.is_active = 1
        """, (equipment,))

    results = cursor.fetchall()
    cursor.close()
    conn.close()

    if not results:
        return f"{equipment} ke liye pricing information abhi available nahi hai."

    lines = [f"{r['service_name']}: Γé╣{r['price']} ({r['service_unit']})" for r in results]
    return f"{equipment} ke rates:\n" + "\n".join(lines)


def handle_book_equipment(session, farmer_user_id):
    slots = session["slots"]

    # Slot filling: ask for whatever is still missing
    if not slots["equipment"]:
        return "Kaunsa equipment chahiye? (jaise: Tractor, Harvester, Rotavator)"
    if not slots["service"]:
        return f"{slots['equipment']} se kaunsi service chahiye? (jaise: Ploughing, Harvesting)"
    if not slots["date"]:
        return "Kis date ke liye chahiye?"

    # All slots filled -- attempt booking
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("""
        SELECT e.id AS equipment_id, ep.id AS pricing_id, ep.price, s.id AS service_id
        FROM equipment e
        JOIN equipment_categories c ON e.category_id = c.id
        JOIN equipment_pricing ep ON ep.equipment_id = e.id
        JOIN services s ON ep.service_id = s.id
        WHERE LOWER(c.category_name) = %s AND LOWER(s.service_name) = %s
          AND e.status = 'AVAILABLE' AND e.is_active = 1
        LIMIT 1
    """, (slots["equipment"], slots["service"]))
    match = cursor.fetchone()

    if not match:
        cursor.close()
        conn.close()
        reset_session(farmer_user_id)
        return (f"Maaf kijiye, {slots['equipment']} ke liye {slots['service']} service "
                f"abhi available nahi hai.")

    booking_id = str(uuid.uuid4())
    booking_code = "BKG" + str(uuid.uuid4().int)[:6]

    cursor.execute("""
        INSERT INTO bookings
        (id, booking_code, user_id, equipment_id, service_id, equipment_pricing_id,
         booking_start, booking_end, booked_price, pricing_unit, booking_status)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'PER_ACRE', 'PENDING')
    """, (
        booking_id, booking_code, farmer_user_id, match["equipment_id"],
        match["service_id"], match["pricing_id"],
        f"{slots['date']} 08:00:00", f"{slots['date']} 17:00:00", match["price"]
    ))
    conn.commit()
    cursor.close()
    conn.close()

    reset_session(farmer_user_id)
    return (f"Booking confirm ho gayi! Booking code: {booking_code}. "
            f"{slots['equipment']} ({slots['service']}) {slots['date']} ke liye "
            f"Γé╣{match['price']} mein book ho gaya. Owner ke accept karne ka wait karein.")


def handle_check_booking_status(farmer_user_id, message=None):
    import re
    from fastapi import HTTPException, status

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    # Check if a specific booking code or UUID was mentioned
    target_code_or_id = None
    if message:
        m = re.search(r"\b(BKG[0-9a-zA-Z]+|[0-9a-fA-F-]{36})\b", message)
        if m:
            target_code_or_id = m.group(1)

    if target_code_or_id:
        cursor.execute("""
            SELECT b.id, b.booking_code, b.booking_status, b.booking_start, b.user_id, e.equipment_name
            FROM bookings b
            JOIN equipment e ON b.equipment_id = e.id
            WHERE b.booking_code = %s OR b.id = %s
            LIMIT 1
        """, (target_code_or_id, target_code_or_id))
        booking = cursor.fetchone()
        cursor.close()
        conn.close()

        if not booking:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Booking '{target_code_or_id}' not found.")
        if booking["user_id"] != farmer_user_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden: You are not authorized to view this booking.")

        return f"Booking {booking['booking_code']} ({booking['equipment_name']}) status: {booking['booking_status']} (Start: {booking['booking_start']})"

    cursor.execute("""
        SELECT b.booking_code, b.booking_status, b.booking_start, e.equipment_name
        FROM bookings b
        JOIN equipment e ON b.equipment_id = e.id
        WHERE b.user_id = %s
        ORDER BY b.created_at DESC
        LIMIT 5
    """, (farmer_user_id,))
    results = cursor.fetchall()
    cursor.close()
    conn.close()

    if not results:
        return "Aapki koi booking nahi mili."

    lines = [f"{r['booking_code']}: {r['equipment_name']} - {r['booking_status']} "
             f"({r['booking_start']})" for r in results]
    return "Aapki recent bookings:\n" + "\n".join(lines)


def handle_cancel_booking(farmer_user_id, message=None):
    import re
    from fastapi import HTTPException, status

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    # Check if a specific booking code or UUID was requested for cancellation
    target_code_or_id = None
    if message:
        m = re.search(r"\b(BKG[0-9a-zA-Z]+|[0-9a-fA-F-]{36})\b", message)
        if m:
            target_code_or_id = m.group(1)

    if target_code_or_id:
        cursor.execute("""
            SELECT id, booking_code, user_id, booking_status FROM bookings
            WHERE booking_code = %s OR id = %s
            LIMIT 1
        """, (target_code_or_id, target_code_or_id))
        booking = cursor.fetchone()

        if not booking:
            cursor.close()
            conn.close()
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Booking '{target_code_or_id}' not found.")

        # IDOR prevention check
        if booking["user_id"] != farmer_user_id:
            cursor.close()
            conn.close()
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden: You are not authorized to cancel this booking.")

        if booking["booking_status"] not in ('PENDING', 'ACCEPTED'):
            cursor.close()
            conn.close()
            return f"Booking {booking['booking_code']} cancel nahi ki ja sakti kyunki iska status '{booking['booking_status']}' hai."
    else:
        cursor.execute("""
            SELECT id, booking_code, user_id, booking_status FROM bookings
            WHERE user_id = %s AND booking_status IN ('PENDING', 'ACCEPTED')
            ORDER BY created_at DESC LIMIT 1
        """, (farmer_user_id,))
        booking = cursor.fetchone()

    if not booking:
        cursor.close()
        conn.close()
        return "Aapki koi active booking nahi mili jise cancel kiya ja sake."

    cursor.execute("""
        UPDATE bookings SET booking_status = 'CANCELLED' WHERE id = %s
    """, (booking["id"],))
    conn.commit()
    cursor.close()
    conn.close()

    return f"Booking {booking['booking_code']} cancel ho gayi hai."


# =====================================================================
# Main chat endpoint
# =====================================================================

@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json()
    user_id = data.get("user_id")
    message = data.get("message")

    if not user_id or not message:
        return jsonify({"error": "user_id and message are required"}), 400

    session = get_session(user_id)

    intent, confidence = classify_intent(message)

    # Merge newly-extracted entities into the session's slots
    # (only fill slots that are still empty, so earlier answers aren't overwritten)
    extracted = extract_entities(message, KNOWN_CATEGORIES, KNOWN_SERVICES)
    for key in ["equipment", "service", "date"]:
        if extracted[key] and not session["slots"][key]:
            session["slots"][key] = extracted[key]

    # If we were already mid-booking-flow, keep routing to book_equipment
    # until all slots are filled, regardless of what intent this turn matched.
    if session["intent"] == "book_equipment" and any(v is None for v in session["slots"].values()):
        intent = "book_equipment"
    else:
        session["intent"] = intent

    if intent == "greeting":
        reply = handle_greeting()
    elif intent == "check_availability":
        reply = handle_check_availability(session)
    elif intent == "check_price":
        reply = handle_check_price(session)
    elif intent == "book_equipment":
        reply = handle_book_equipment(session, user_id)
    elif intent == "check_booking_status":
        reply = handle_check_booking_status(user_id)
    elif intent == "cancel_booking":
        reply = handle_cancel_booking(user_id)
    else:
        reply = handle_fallback()

    return jsonify({
        "reply": reply,
        "intent": intent,
        "confidence": round(float(confidence), 2),
        "slots": session["slots"]
    })


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
