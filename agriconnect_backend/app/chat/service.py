"""
Business logic and database persistence for the Real-Time WebSocket Chat module.
Handles conversation creation, message history, read receipts, and HTML sanitization.
"""
import re
import html
from datetime import datetime, timezone
from typing import Optional, List, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, desc, func
from fastapi import HTTPException, status

from app.models import models
from app.chat import schemas, constants
from app.chat.constants import ConversationType, MessageType, ParticipantRole


def sanitize_text(text: Optional[str]) -> Optional[str]:
    """Sanitize message text to prevent XSS attacks while preserving clean text."""
    if not text:
        return text
    # Strip HTML tags
    clean = re.sub(r'<[^>]*>', '', text)
    # Escape HTML special chars
    clean = html.escape(clean.strip())
    return clean


def is_participant(db: Session, conversation_id: int, user_id: str) -> bool:
    """Verify if user is an active participant in the conversation."""
    part = db.query(models.ConversationParticipant).filter(
        models.ConversationParticipant.conversation_id == conversation_id,
        models.ConversationParticipant.user_id == user_id,
        models.ConversationParticipant.left_at == None,
    ).first()
    return part is not None


def get_or_create_direct_conversation(
    db: Session,
    current_user: models.User,
    data: schemas.DirectConversationCreate,
) -> models.Conversation:
    """
    Open an existing 1-on-1 direct conversation between current_user and target_user,
    or create a new one if it doesn't exist yet.
    """
    if current_user.id == data.target_user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot start a direct conversation with yourself.",
        )

    target_user = db.query(models.User).filter(
        models.User.id == data.target_user_id,
        models.User.is_active == True,
    ).first()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Target user not found or inactive.",
        )

    # Find existing direct conversation shared by both users
    existing_conv_id = (
        db.query(models.ConversationParticipant.conversation_id)
        .join(models.Conversation, models.Conversation.conversation_id == models.ConversationParticipant.conversation_id)
        .filter(
            models.Conversation.conversation_type == ConversationType.DIRECT.value,
            models.Conversation.is_active == True,
            models.ConversationParticipant.user_id.in_([current_user.id, data.target_user_id]),
        )
        .group_by(models.ConversationParticipant.conversation_id)
        .having(func.count(models.ConversationParticipant.user_id) == 2)
        .first()
    )

    now = datetime.now(timezone.utc)

    if existing_conv_id:
        conv = db.query(models.Conversation).filter(
            models.Conversation.conversation_id == existing_conv_id[0]
        ).first()
    else:
        # Create new DIRECT conversation
        conv = models.Conversation(
            conversation_type=ConversationType.DIRECT.value,
            title=f"Chat: {current_user.first_name} & {target_user.first_name}",
            created_by=current_user.id,
            last_message_at=now,
            is_active=True,
        )
        db.add(conv)
        db.flush()

        # Add participants
        p1 = models.ConversationParticipant(
            conversation_id=conv.conversation_id,
            user_id=current_user.id,
            participant_role=ParticipantRole.MEMBER.value,
            joined_at=now,
        )
        p2 = models.ConversationParticipant(
            conversation_id=conv.conversation_id,
            user_id=data.target_user_id,
            participant_role=ParticipantRole.MEMBER.value,
            joined_at=now,
        )
        db.add_all([p1, p2])
        db.commit()
        db.refresh(conv)

    # Optionally send initial message if provided
    if data.initial_message:
        save_message(
            db=db,
            conversation_id=conv.conversation_id,
            sender_id=current_user.id,
            message_text=data.initial_message,
        )
        db.refresh(conv)

    return conv


def get_user_conversations(
    db: Session,
    current_user: models.User,
    skip: int = 0,
    limit: int = 100,
) -> schemas.ConversationListResponse:
    """List all active conversations for current user with unread counts and last message."""
    query = (
        db.query(models.Conversation)
        .join(models.ConversationParticipant, models.Conversation.conversation_id == models.ConversationParticipant.conversation_id)
        .filter(
            models.ConversationParticipant.user_id == current_user.id,
            models.ConversationParticipant.left_at == None,
            models.Conversation.is_active == True,
        )
    )

    total = query.count()
    convs = query.order_by(desc(models.Conversation.last_message_at)).offset(skip).limit(limit).all()

    items = []
    for c in convs:
        part = next((p for p in c.participants if p.user_id == current_user.id), None)
        last_read_id = part.last_read_message_id if part else 0

        # Count unread messages sent by others
        unread_q = db.query(models.Message).filter(
            models.Message.conversation_id == c.conversation_id,
            models.Message.sender_id != current_user.id,
            models.Message.is_deleted == False,
        )
        if last_read_id:
            unread_q = unread_q.filter(models.Message.message_id > last_read_id)
        unread_count = unread_q.count()

        # Get last message
        last_msg = (
            db.query(models.Message)
            .filter(
                models.Message.conversation_id == c.conversation_id,
                models.Message.is_deleted == False,
            )
            .order_by(desc(models.Message.sent_at))
            .first()
        )

        conv_dict = schemas.ConversationResponse.model_validate(c)
        conv_dict.unread_count = unread_count
        if last_msg:
            conv_dict.last_message = schemas.MessageResponse.model_validate(last_msg)

        items.append(conv_dict)

    return schemas.ConversationListResponse(total=total, items=items)


def get_conversation_messages(
    db: Session,
    conversation_id: int,
    current_user: models.User,
    skip: int = 0,
    limit: int = 100,
) -> schemas.MessageListResponse:
    """Fetch message history for a conversation after verifying participant status."""
    if not is_participant(db, conversation_id, current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a participant in this conversation.",
        )

    query = db.query(models.Message).filter(
        models.Message.conversation_id == conversation_id,
        models.Message.is_deleted == False,
    )

    total = query.count()
    messages = query.order_by(desc(models.Message.sent_at)).offset(skip).limit(limit).all()
    # Reverse to return chronological order (oldest to newest)
    messages.reverse()

    return schemas.MessageListResponse(total=total, items=messages)


def save_message(
    db: Session,
    conversation_id: int,
    sender_id: str,
    message_text: str,
    message_type: str = "TEXT",
    reply_to_message_id: Optional[int] = None,
) -> models.Message:
    """Persist a new chat message to database and update conversation metadata."""
    if not is_participant(db, conversation_id, sender_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is not authorized to post messages to this conversation.",
        )

    clean_text = sanitize_text(message_text)
    if not clean_text and message_type == "TEXT":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message text cannot be empty or contain only HTML tags.",
        )

    now = datetime.now(timezone.utc)

    msg = models.Message(
        conversation_id=conversation_id,
        sender_id=sender_id,
        message_type=message_type,
        message_text=clean_text,
        reply_to_message_id=reply_to_message_id,
        sent_at=now,
    )
    db.add(msg)
    db.flush()  # Get msg.message_id

    # Update conversation metadata
    conv = db.query(models.Conversation).filter(
        models.Conversation.conversation_id == conversation_id
    ).first()
    if conv:
        conv.last_message_at = now
        conv.last_message_id = msg.message_id

    # Auto-mark message as read for the sender
    part = db.query(models.ConversationParticipant).filter(
        models.ConversationParticipant.conversation_id == conversation_id,
        models.ConversationParticipant.user_id == sender_id,
    ).first()
    if part:
        part.last_read_message_id = msg.message_id

    db.commit()
    db.refresh(msg)
    return msg


def mark_conversation_read(
    db: Session,
    conversation_id: int,
    current_user: models.User,
    last_read_message_id: Optional[int] = None,
) -> dict:
    """Mark all unread messages in conversation as read for current user."""
    if not is_participant(db, conversation_id, current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a participant in this conversation.",
        )

    now = datetime.now(timezone.utc)

    # Get latest message ID if not specified
    if not last_read_message_id:
        latest = (
            db.query(models.Message.message_id)
            .filter(models.Message.conversation_id == conversation_id)
            .order_by(desc(models.Message.message_id))
            .first()
        )
        last_read_message_id = latest[0] if latest else 0

    # Update participant last_read_message_id
    part = db.query(models.ConversationParticipant).filter(
        models.ConversationParticipant.conversation_id == conversation_id,
        models.ConversationParticipant.user_id == current_user.id,
    ).first()
    if part and last_read_message_id:
        part.last_read_message_id = max(part.last_read_message_id or 0, last_read_message_id)

    # Update read_at on messages sent by others
    db.query(models.Message).filter(
        models.Message.conversation_id == conversation_id,
        models.Message.sender_id != current_user.id,
        models.Message.read_at == None,
    ).update({"read_at": now, "delivered_at": now}, synchronize_session=False)

    db.commit()
    return {"status": "ok", "last_read_message_id": last_read_message_id}
