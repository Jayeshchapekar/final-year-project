"""
FastAPI router for Ratings, Reviews & In-App Notifications module.
Prefix in main.py: /api/v1 -> Full endpoints start with /api/v1/reviews & /api/v1/notifications
"""
from typing import Optional
from fastapi import APIRouter, Depends, Query, Path, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import User
from app.utils.auth import get_current_user
from app.reviews import schemas, service

router = APIRouter(tags=["Ratings, Reviews & Notifications"])


# ── Reviews Endpoints ─────────────────────────────────────────────────────────

@router.post("/reviews", response_model=schemas.ReviewResponse, status_code=status.HTTP_201_CREATED)
def submit_review(
    data: schemas.ReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit a rating (1 to 5 stars) and review for equipment, product, seller, or crop."""
    return service.create_review(db, current_user, data)


@router.get("/reviews/summary", response_model=schemas.RatingSummaryResponse)
def get_rating_summary(
    review_type: str = Query(..., description="PRODUCT, EQUIPMENT, SELLER, CROP"),
    reference_id: int = Query(..., description="ID of the item being rated"),
    db: Session = Depends(get_db),
):
    """Get aggregated rating score (avg out of 5.0) and star distribution breakdown."""
    return service.get_rating_summary(db, review_type, reference_id)


@router.get("/reviews", response_model=schemas.ReviewListResponse)
def list_reviews(
    review_type: str = Query(..., description="PRODUCT, EQUIPMENT, SELLER, CROP"),
    reference_id: int = Query(..., description="ID of the item being rated"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """List all active reviews for an equipment or product listing."""
    return service.get_reviews_for_reference(db, review_type, reference_id, skip=skip, limit=limit)


@router.post("/reviews/{review_id}/helpful", response_model=schemas.ReviewResponse)
def mark_review_helpful(
    review_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Upvote/Mark a review as helpful."""
    return service.vote_review_helpful(db, review_id, current_user)


@router.post("/reviews/{review_id}/reply", response_model=schemas.ReviewReplyResponse, status_code=status.HTTP_201_CREATED)
def post_review_reply(
    data: schemas.ReviewReplyCreate,
    review_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Seller/Owner official response to a review."""
    return service.create_review_reply(db, review_id, current_user, data)


# ── Notifications Endpoints ───────────────────────────────────────────────────

@router.get("/notifications", response_model=schemas.NotificationListResponse)
def get_my_notifications(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get in-app notifications feed for current user with unread counter."""
    return service.get_user_notifications(db, current_user, skip=skip, limit=limit)


@router.post("/notifications/{notification_id}/read", response_model=schemas.NotificationResponse)
def mark_notification_read(
    notification_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a single notification as read."""
    return service.mark_notification_read(db, notification_id, current_user)


@router.post("/notifications/read-all")
def mark_all_notifications_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Bulk mark all unread notifications as read for current user."""
    return service.mark_all_notifications_read(db, current_user)
