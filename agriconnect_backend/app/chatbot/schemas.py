from pydantic import BaseModel, Field
from typing import Optional, Dict, Any

class ChatQueryRequest(BaseModel):
    message: str = Field(..., description="User message to AgriBot")
    user_id: Optional[str] = Field(None, description="User ID or session ID")

class ChatResetRequest(BaseModel):
    user_id: Optional[str] = Field(None, description="User ID or session ID to reset")

class ChatQueryResponse(BaseModel):
    reply: str
    intent: str
    confidence: float
    slots: Dict[str, Optional[str]]
