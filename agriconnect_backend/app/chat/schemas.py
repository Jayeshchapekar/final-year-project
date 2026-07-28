"""
Pydantic schemas for the Real-Time WebSocket Chat module.
Includes REST API models and WebSocket JSON message payloads.
"""
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


# ── REST Request / Response Schemas ─────────────────────────────────────────

class DirectConversationCreate(BaseModel):
    target_user_id: str = Field(..., description="ID of the user to chat with")
    initial_message: Optional[str] = Field(None, max_length=2000, description="Optional initial message to send")


class ParticipantUserSummary(BaseModel):
    id: str
    first_name: str
    last_name: str
    profile_image_url: Optional[str] = None
    role_code: Optional[str] = None

    class Config:
        from_attributes = True


class ParticipantResponse(BaseModel):
    participant_id: int
    conversation_id: int
    user_id: str
    participant_role: str
    joined_at: datetime
    is_muted: bool = False
    is_archived: bool = False
    user: Optional[ParticipantUserSummary] = None

    class Config:
        from_attributes = True


class AttachmentResponse(BaseModel):
    attachment_id: int
    message_id: int
    original_file_name: str
    file_url: str
    file_type: str
    mime_type: str
    file_size_bytes: int

    class Config:
        from_attributes = True


class MessageResponse(BaseModel):
    message_id: int
    conversation_id: int
    sender_id: str
    message_type: str
    message_text: Optional[str] = None
    reply_to_message_id: Optional[int] = None
    is_edited: bool = False
    is_deleted: bool = False
    sent_at: datetime
    delivered_at: Optional[datetime] = None
    read_at: Optional[datetime] = None
    sender: Optional[ParticipantUserSummary] = None
    attachments: List[AttachmentResponse] = []

    class Config:
        from_attributes = True


class MessageSendRequest(BaseModel):
    message_text: str = Field(..., min_length=1, max_length=2000)
    message_type: str = Field("TEXT", description="TEXT, IMAGE, DOCUMENT")
    reply_to_message_id: Optional[int] = None


class ConversationResponse(BaseModel):
    conversation_id: int
    conversation_type: str
    title: Optional[str] = None
    created_by: str
    last_message_at: Optional[datetime] = None
    is_active: bool = True
    unread_count: int = 0
    last_message: Optional[MessageResponse] = None
    participants: List[ParticipantResponse] = []

    class Config:
        from_attributes = True


class ConversationListResponse(BaseModel):
    total: int
    items: List[ConversationResponse]


class MessageListResponse(BaseModel):
    total: int
    items: List[MessageResponse]


# ── WebSocket Payloads ───────────────────────────────────────────────────────

class WebSocketIncomingPayload(BaseModel):
    type: str = Field(..., description="chat_message, typing, read_ack, ping")
    message_text: Optional[str] = Field(None, max_length=2000)
    reply_to_message_id: Optional[int] = None
    is_typing: Optional[bool] = None
    last_read_message_id: Optional[int] = None


class WebSocketOutgoingPayload(BaseModel):
    type: str = Field(..., description="chat_message, user_typing, message_read, system_notification, pong, error")
    conversation_id: int
    sender_id: Optional[str] = None
    message: Optional[MessageResponse] = None
    is_typing: Optional[bool] = None
    last_read_message_id: Optional[int] = None
    detail: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)
