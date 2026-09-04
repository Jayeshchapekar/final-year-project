"""
FastAPI Router for AgriConnect AI AgriBot Chatbot.
Directly interfaces with the NLP intent classification and dialogue manager engine
created in app.chatbot.app.
"""
from fastapi import APIRouter, HTTPException, Depends
from typing import Optional
from app.chatbot.schemas import ChatQueryRequest, ChatResetRequest, ChatQueryResponse
import app.chatbot.app as chatbot_engine

router = APIRouter(prefix="/chatbot", tags=["AgriBot AI Chatbot"])


@router.post("/chat", response_model=ChatQueryResponse)
def chat_with_agribot(payload: ChatQueryRequest):
    """
    Process farmer query using the trained ML Intent Classifier
    and dialogue manager slot-filling engine.
    """
    user_id = payload.user_id or "anonymous_farmer"
    message = payload.message

    if not message or not message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    session = chatbot_engine.get_session(user_id)
    intent, confidence = chatbot_engine.classify_intent(message)

    # Extract entities and merge into session slots
    extracted = chatbot_engine.extract_entities(
        message, 
        chatbot_engine.KNOWN_CATEGORIES, 
        chatbot_engine.KNOWN_SERVICES
    )
    for key in ["equipment", "service", "date"]:
        if extracted[key] and not session["slots"][key]:
            session["slots"][key] = extracted[key]

    # Booking flow continuity
    if session["intent"] == "book_equipment" and any(v is None for v in session["slots"].values()):
        intent = "book_equipment"
    else:
        session["intent"] = intent

    # Dispatch to intent handlers
    try:
        if intent == "greeting":
            reply = chatbot_engine.handle_greeting()
        elif intent == "check_availability":
            reply = chatbot_engine.handle_check_availability(session)
        elif intent == "check_price":
            reply = chatbot_engine.handle_check_price(session)
        elif intent == "book_equipment":
            reply = chatbot_engine.handle_book_equipment(session, user_id)
        elif intent == "check_booking_status":
            reply = chatbot_engine.handle_check_booking_status(user_id)
        elif intent == "cancel_booking":
            reply = chatbot_engine.handle_cancel_booking(user_id)
        else:
            reply = chatbot_engine.handle_fallback()
    except Exception as e:
        reply = f"Kripya dobara koshish karein. (Error: {str(e)})"

    return ChatQueryResponse(
        reply=reply,
        intent=intent,
        confidence=round(float(confidence), 2),
        slots=session["slots"]
    )


@router.post("/reset")
def reset_agribot_session(payload: ChatResetRequest):
    """
    Reset slot-filling session for a given user or guest.
    """
    user_id = payload.user_id or "anonymous_farmer"
    chatbot_engine.reset_session(user_id)
    return {"status": "ok", "message": f"Session for {user_id} reset successfully"}


@router.get("/suggestions")
def get_agribot_suggestions():
    """
    Returns quick-reply sample queries for farmers.
    """
    return {
        "suggestions": [
            "Tractor available hai kya?",
            "Rotavator ka price kya hai?",
            "Mujhe kal tractor chahiye ploughing ke liye",
            "Mera booking status batao",
            "Booking cancel karni hai",
            "Harvester ka daily rate kya hai?"
        ]
    }


@router.get("/health")
def agribot_health():
    """
    Check if the ML model is loaded and ready.
    """
    is_ready = chatbot_engine.model is not None and chatbot_engine.vectorizer is not None
    return {
        "status": "ready" if is_ready else "initializing",
        "model_loaded": is_ready,
        "categories_count": len(chatbot_engine.KNOWN_CATEGORIES),
        "services_count": len(chatbot_engine.KNOWN_SERVICES)
    }
