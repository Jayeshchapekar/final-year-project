"""
FastAPI router for the Real-Time WebSocket Chat module.
Provides REST endpoints for conversations & history, and WebSocket endpoint for real-time messaging.
"""
import logging
import json
from typing import Optional
from fastapi import (
    APIRouter, Depends, Query, Path, status,
    WebSocket, WebSocketDisconnect
)
from sqlalchemy.orm import Session

from app.core.database import get_db, SessionLocal
from app.models.models import User
from app.utils.auth import get_current_user, decode_token, is_token_blacklisted
from app.chat import schemas, service
from app.chat.manager import manager

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Real-Time Chat & Messaging"])


# ── REST API Endpoints ────────────────────────────────────────────────────────

@router.post("/chat/direct", response_model=schemas.ConversationResponse, status_code=status.HTTP_201_CREATED)
def start_direct_conversation(
    data: schemas.DirectConversationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Start or retrieve an existing 1-on-1 direct conversation with a target user."""
    return service.get_or_create_direct_conversation(db, current_user, data)


@router.get("/chat/conversations", response_model=schemas.ConversationListResponse)
def list_my_conversations(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all active conversations for the current user with unread counts."""
    return service.get_user_conversations(db, current_user, skip=skip, limit=limit)


@router.get("/chat/conversations/{conversation_id}/messages", response_model=schemas.MessageListResponse)
def get_conversation_messages(
    conversation_id: int = Path(..., ge=1),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get paginated message history for a conversation."""
    return service.get_conversation_messages(db, conversation_id, current_user, skip=skip, limit=limit)


@router.post("/chat/conversations/{conversation_id}/messages", response_model=schemas.MessageResponse, status_code=status.HTTP_201_CREATED)
def send_message_rest(
    data: schemas.MessageSendRequest,
    conversation_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """REST endpoint alternative for sending a message to a conversation."""
    return service.save_message(
        db=db,
        conversation_id=conversation_id,
        sender_id=current_user.id,
        message_text=data.message_text,
        message_type=data.message_type,
        reply_to_message_id=data.reply_to_message_id,
    )


@router.post("/chat/conversations/{conversation_id}/read")
def mark_conversation_read(
    conversation_id: int = Path(..., ge=1),
    last_read_message_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark all unread messages in conversation as read."""
    return service.mark_conversation_read(db, conversation_id, current_user, last_read_message_id=last_read_message_id)


# ── WebSocket Endpoint ────────────────────────────────────────────────────────

@router.websocket("/ws/chat/{conversation_id}")
async def websocket_chat_endpoint(
    websocket: WebSocket,
    conversation_id: int,
    token: Optional[str] = Query(None),
):
    """
    WebSocket endpoint for real-time bidirectional messaging in a conversation room.
    URL: /ws/chat/{conversation_id}?token=<jwt_access_token>
    
    Security Checks:
    1. Validates JWT access token (rejects expired/blacklisted tokens).
    2. Validates participant membership (closes with code 4003 if user is not in room).
    """
    if not token:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Missing token parameter.")
        return

    db: Session = SessionLocal()
    try:
        # 1. Authenticate Token
        try:
            payload = decode_token(token)
            if payload.get("type") != "access":
                await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Invalid token type.")
                return

            jti = payload.get("jti")
            if jti and is_token_blacklisted(jti, db):
                await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Token revoked.")
                return

            user_id = payload.get("sub")
            if not user_id:
                await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Invalid payload.")
                return

            user = db.query(User).filter(User.id == user_id, User.is_active == True).first()
            if not user:
                await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="User not found.")
                return

        except Exception as auth_err:
            logger.warning(f"WebSocket Auth failed: {auth_err}")
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Authentication failed.")
            return

        # 2. Authorize Participant Access (Prevent Eavesdropping / IDOR)
        if not service.is_participant(db, conversation_id, user_id):
            logger.warning(f"User {user_id} attempted unauthorized access to WS chat room {conversation_id}")
            await websocket.close(code=4003, reason="Forbidden: Not a participant in this conversation.")
            return

        # 3. Accept Connection & Add to Room
        await manager.connect(conversation_id, user_id, websocket)

        # 4. Message Loop
        try:
            while True:
                data_text = await websocket.receive_text()
                try:
                    raw_data = json.loads(data_text)
                    payload = schemas.WebSocketIncomingPayload(**raw_data)
                except Exception as parse_err:
                    logger.debug("Failed to parse websocket payload: %s", parse_err)
                    await manager.send_personal_message(
                        conversation_id, user_id,
                        {"type": "error", "detail": "Invalid message payload format."}
                    )
                    continue

                # Handle payload type
                if payload.type == "chat_message":
                    if not payload.message_text or not payload.message_text.strip():
                        continue

                    msg = service.save_message(
                        db=db,
                        conversation_id=conversation_id,
                        sender_id=user_id,
                        message_text=payload.message_text,
                        reply_to_message_id=payload.reply_to_message_id,
                    )
                    msg_resp = schemas.MessageResponse.model_validate(msg).model_dump(mode="json")

                    out = {
                        "type": "chat_message",
                        "conversation_id": conversation_id,
                        "sender_id": user_id,
                        "message": msg_resp,
                    }
                    await manager.broadcast_to_conversation(conversation_id, out)

                elif payload.type == "typing":
                    out = {
                        "type": "user_typing",
                        "conversation_id": conversation_id,
                        "sender_id": user_id,
                        "is_typing": bool(payload.is_typing),
                    }
                    # Broadcast typing status to OTHER participants in room
                    await manager.broadcast_to_conversation(conversation_id, out, exclude_user_id=user_id)

                elif payload.type == "read_ack":
                    res = service.mark_conversation_read(
                        db=db,
                        conversation_id=conversation_id,
                        current_user=user,
                        last_read_message_id=payload.last_read_message_id,
                    )
                    out = {
                        "type": "message_read",
                        "conversation_id": conversation_id,
                        "sender_id": user_id,
                        "last_read_message_id": res["last_read_message_id"],
                    }
                    await manager.broadcast_to_conversation(conversation_id, out)

                elif payload.type == "ping":
                    await manager.send_personal_message(
                        conversation_id, user_id,
                        {"type": "pong", "conversation_id": conversation_id}
                    )

        except WebSocketDisconnect:
            manager.disconnect(conversation_id, user_id)
        except Exception as loop_err:
            logger.error(f"WebSocket loop error for user {user_id}: {loop_err}")
            manager.disconnect(conversation_id, user_id)

    finally:
        db.close()
