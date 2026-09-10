"""
FastAPI Router for AgriConnect AI AgriBot Chatbot.
Directly interfaces with the NLP intent classification and dialogue manager engine
created in app.chatbot.app.
"""
from fastapi import APIRouter, HTTPException, Depends, status, Request
import logging
from typing import Optional
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.limiter import limiter, get_chatbot_limit, get_user_or_ip_key
from app.chatbot.schemas import ChatQueryRequest, ChatResetRequest, ChatQueryResponse
from app.models.models import User
from app.utils.auth import get_optional_current_user
from app.services.gemini_service import ask_farming_expert
import app.chatbot.app as chatbot_engine

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chatbot", tags=["AgriBot AI Chatbot"])

ACCOUNT_SPECIFIC_INTENTS = {"check_booking_status", "cancel_booking", "book_equipment"}


@router.post("/chat", response_model=ChatQueryResponse)
@limiter.limit(get_chatbot_limit, key_func=get_user_or_ip_key)
def chat_with_agribot(
    request: Request,
    payload: ChatQueryRequest,
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    """
    Process farmer query using the trained ML Intent Classifier
    and dialogue manager slot-filling engine.
    """
    message = payload.message

    if not message or not message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    # Anti-Tampering Check: Prevent specifying another user's ID in request body
    if current_user and payload.user_id and payload.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: You cannot act on behalf of another user."
        )

    # Authoritative identity: strictly derived from authenticated JWT if logged in
    effective_user_id = current_user.id if current_user else (payload.user_id or "anonymous_farmer")

    session = chatbot_engine.get_session(effective_user_id)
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

    # Gatekeep account-specific actions: require authentication
    if intent in ACCOUNT_SPECIFIC_INTENTS:
        if not current_user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required to manage or view bookings. Please log in.",
                headers={"WWW-Authenticate": "Bearer"},
            )

    # Dispatch to intent handlers
    try:
        if intent == "greeting":
            reply = chatbot_engine.handle_greeting()
        elif intent == "check_availability":
            reply = chatbot_engine.handle_check_availability(session)
        elif intent == "check_price":
            reply = chatbot_engine.handle_check_price(session)
        elif intent == "book_equipment":
            reply = chatbot_engine.handle_book_equipment(session, effective_user_id)
        elif intent == "check_booking_status":
            reply = chatbot_engine.handle_check_booking_status(effective_user_id, message=message)
        elif intent == "cancel_booking":
            reply = chatbot_engine.handle_cancel_booking(effective_user_id, message=message)
        else:
            # Consult Gemini AI as Kisan Sahayak for general farming / agronomy queries
            gemini_reply = ask_farming_expert(message)
            if gemini_reply:
                reply = gemini_reply
                intent = "agri_advisory"
                confidence = 0.95
            else:
                reply = chatbot_engine.handle_fallback()
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Chatbot query handling error: {e}", exc_info=True)
        reply = "Kripya thodi der baad dobara koshish karein. Hamare system mein asuvidha ke liye khed hai."

    return ChatQueryResponse(
        reply=reply,
        intent=intent,
        confidence=round(float(confidence), 2),
        slots=session["slots"]
    )


@router.post("/reset")
def reset_agribot_session(
    payload: ChatResetRequest,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    """
    Reset slot-filling session for a given user or guest.
    Prevents cross-user session tampering and unauthorized resets of registered user accounts.
    """
    if current_user:
        if payload.user_id and payload.user_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Forbidden: Cannot reset another user's session."
            )
        effective_user_id = current_user.id
    else:
        # If unauthenticated, caller cannot reset a registered user's session
        if payload.user_id:
            target_user = db.query(User.id).filter(User.id == payload.user_id).first()
            if target_user:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Authentication required: Cannot reset registered user session without valid credentials.",
                    headers={"WWW-Authenticate": "Bearer"},
                )
            effective_user_id = payload.user_id
        else:
            effective_user_id = "anonymous_farmer"

    chatbot_engine.reset_session(effective_user_id)
    return {"status": "ok", "message": f"Session for {effective_user_id} reset successfully"}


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
