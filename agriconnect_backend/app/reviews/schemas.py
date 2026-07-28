"""
Pydantic schemas for Ratings, Reviews & Notifications module.
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict
from datetime import datetime


# ── Review Schemas ───────────────────────────────────────────────────────────

class ReviewCreate(BaseModel):
    review_type: str = Field(..., description="PRODUCT, EQUIPMENT, SELLER, CROP")
    reference_id: int = Field(..., description="ID of the product, equipment, seller, or crop")
    rating: int = Field(..., ge=1, le=5, description="Star rating from 1 to 5")
    review_title: Optional[str] = Field(None, max_length=255)
    review_text: Optional[str] = Field(None, max_length=3000)
    is_anonymous: bool = False


class ReviewUserSummary(BaseModel):
    id: str
    first_name: str
    last_name: str
    profile_image_url: Optional[str] = None

    class Config:
        from_attributes = True


class ReviewReplyResponse(BaseModel):
    reply_id: int
    review_id: int
    replied_by: str
    reply_text: str
    likes_count: int = 0
    is_edited: bool = False
    created_at: datetime
    replier: Optional[ReviewUserSummary] = None

    class Config:
        from_attributes = True


class ReviewResponse(BaseModel):
    review_id: int
    reviewer_id: str
    reviewed_user_id: str
    review_type: str
    reference_id: int
    rating: int
    review_title: Optional[str] = None
    review_text: Optional[str] = None
    helpful_count: int = 0
    is_verified: bool = False
    is_anonymous: bool = False
    review_status: str = "ACTIVE"
    created_at: datetime
    reviewer: Optional[ReviewUserSummary] = None
    replies: List[ReviewReplyResponse] = []

    class Config:
        from_attributes = True


class ReviewListResponse(BaseModel):
    total: int
    items: List[ReviewResponse]


class RatingSummaryResponse(BaseModel):
    average_rating: float = Field(..., description="Average rating out of 5.0")
    total_reviews: int = Field(..., description="Total review count")
    verified_reviews_count: int = Field(..., description="Count of verified buyer/renter reviews")
    star_distribution: Dict[str, int] = Field(..., description="Map of 5_star, 4_star, 3_star, 2_star, 1_star counts")


class ReviewReplyCreate(BaseModel):
    reply_text: str = Field(..., min_length=1, max_length=2000)


# ── Notification Schemas ─────────────────────────────────────────────────────

class NotificationResponse(BaseModel):
    notification_id: int
    user_id: str
    created_by: Optional[str] = None
    reference_type: str
    reference_id: Optional[int] = None
    notification_type: str
    priority: str
    title: str
    message: str
    action_url: Optional[str] = None
    is_read: bool = False
    read_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class NotificationListResponse(BaseModel):
    total: int
    unread_count: int
    items: List[NotificationResponse]
