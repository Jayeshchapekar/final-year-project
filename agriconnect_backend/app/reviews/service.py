"""
Business logic for Ratings, Reviews & In-App Notifications module.
Includes verified purchase/booking checks, rating aggregation, and notification dispatch.
"""
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, case
from fastapi import HTTPException, status

from app.models import models
from app.reviews import schemas
from app.reviews.constants import ReviewType, ReviewStatus, ReplyStatus, NotificationType
from app.utils.sanitizer import sanitize_text


# ── Reviews Service Functions ────────────────────────────────────────────────

def create_review(
    db: Session,
    current_user: models.User,
    data: schemas.ReviewCreate,
) -> models.Review:
    """Submit a rating and review for an equipment, product, seller, or crop."""
    if data.rating < 1 or data.rating > 5:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Rating must be between 1 and 5 stars.",
        )

    # 1. Determine target reviewed_user_id (owner/seller)
    reviewed_user_id = None
    is_verified = False

    if data.review_type == ReviewType.EQUIPMENT.value:
        equip = db.query(models.Equipment).filter(models.Equipment.id == str(data.reference_id)).first()
        if not equip:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Equipment not found.")
        reviewed_user_id = equip.owner_id

        # Auto-verify if user has a COMPLETED booking for this equipment
        booking = db.query(models.Booking).filter(
            models.Booking.user_id == current_user.id,
            models.Booking.equipment_id == str(data.reference_id),
            models.Booking.booking_status == "COMPLETED",
        ).first()
        if booking:
            is_verified = True

    elif data.review_type == ReviewType.PRODUCT.value:
        product = db.query(models.Product).filter(models.Product.product_id == data.reference_id).first()
        if not product:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
        reviewed_user_id = product.seller_id

        # Auto-verify if user has a DELIVERED order containing this product
        order_item = db.query(models.OrderItem).join(
            models.Order, models.OrderItem.order_id == models.Order.order_id
        ).filter(
            models.Order.buyer_id == current_user.id,
            models.OrderItem.product_id == data.reference_id,
            models.Order.order_status.in_(["DELIVERED", "COMPLETED"]),
        ).first()
        if order_item:
            is_verified = True

    elif data.review_type == ReviewType.SELLER.value:
        seller = db.query(models.User).filter(models.User.id == str(data.reference_id)).first()
        if not seller:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Seller user not found.")
        reviewed_user_id = seller.id
    else:
        reviewed_user_id = current_user.id

    # 2. Security: Block Self-Reviews
    if reviewed_user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot review your own equipment, products, or profile.",
        )

    # 3. Security: Block Duplicate Reviews
    existing = db.query(models.Review).filter(
        models.Review.reviewer_id == current_user.id,
        models.Review.review_type == data.review_type,
        models.Review.reference_id == data.reference_id,
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You have already submitted a review for this item.",
        )

    clean_title = sanitize_text(data.review_title)
    clean_text = sanitize_text(data.review_text)

    review = models.Review(
        reviewer_id=current_user.id,
        reviewed_user_id=reviewed_user_id,
        review_type=data.review_type,
        reference_id=data.reference_id,
        rating=data.rating,
        review_title=clean_title,
        review_text=clean_text,
        is_verified=is_verified,
        is_anonymous=data.is_anonymous,
        review_status=ReviewStatus.ACTIVE.value,
    )
    db.add(review)
    db.commit()
    db.refresh(review)

    # Send notification to owner/seller
    create_notification(
        db=db,
        user_id=reviewed_user_id,
        title=f"New {data.rating}-Star Review Received!",
        message=f"{'An anonymous user' if data.is_anonymous else current_user.first_name} left a review on your {data.review_type.lower()}.",
        reference_type="SYSTEM",
        reference_id=review.review_id,
        notification_type=NotificationType.INFO.value,
    )

    return review


def get_reviews_for_reference(
    db: Session,
    review_type: str,
    reference_id: int,
    skip: int = 0,
    limit: int = 100,
) -> schemas.ReviewListResponse:
    """Fetch all active reviews for a specific reference item."""
    query = db.query(models.Review).filter(
        models.Review.review_type == review_type.upper(),
        models.Review.reference_id == reference_id,
        models.Review.review_status == ReviewStatus.ACTIVE.value,
    )

    total = query.count()
    items = query.order_by(desc(models.Review.created_at)).offset(skip).limit(limit).all()

    formatted_items = []
    for r in items:
        resp = schemas.ReviewResponse.model_validate(r)
        if r.is_anonymous:
            resp.reviewer_id = "ANONYMOUS"
            resp.reviewer = None
        formatted_items.append(resp)

    return schemas.ReviewListResponse(total=total, items=formatted_items)


def get_rating_summary(
    db: Session,
    review_type: str,
    reference_id: int,
) -> schemas.RatingSummaryResponse:
    """Calculate rating statistics, average score, and 1-to-5 star counts in a single aggregation query."""
    stats = (
        db.query(
            func.count(models.Review.review_id).label("total"),
            func.avg(models.Review.rating).label("avg_rating"),
            func.sum(case((models.Review.is_verified == True, 1), else_=0)).label("verified_count"),
            func.sum(case((models.Review.rating == 5, 1), else_=0)).label("star_5"),
            func.sum(case((models.Review.rating == 4, 1), else_=0)).label("star_4"),
            func.sum(case((models.Review.rating == 3, 1), else_=0)).label("star_3"),
            func.sum(case((models.Review.rating == 2, 1), else_=0)).label("star_2"),
            func.sum(case((models.Review.rating == 1, 1), else_=0)).label("star_1"),
        )
        .filter(
            models.Review.review_type == review_type.upper(),
            models.Review.reference_id == reference_id,
            models.Review.review_status == ReviewStatus.ACTIVE.value,
        )
        .one()
    )

    total_reviews = int(stats.total or 0)
    if total_reviews == 0:
        return schemas.RatingSummaryResponse(
            average_rating=0.0,
            total_reviews=0,
            verified_reviews_count=0,
            star_distribution={"5_star": 0, "4_star": 0, "3_star": 0, "2_star": 0, "1_star": 0},
        )

    return schemas.RatingSummaryResponse(
        average_rating=round(float(stats.avg_rating or 0.0), 1),
        total_reviews=total_reviews,
        verified_reviews_count=int(stats.verified_count or 0),
        star_distribution={
            "5_star": int(stats.star_5 or 0),
            "4_star": int(stats.star_4 or 0),
            "3_star": int(stats.star_3 or 0),
            "2_star": int(stats.star_2 or 0),
            "1_star": int(stats.star_1 or 0),
        },
    )


def vote_review_helpful(
    db: Session,
    review_id: int,
    current_user: models.User,
) -> models.Review:
    """Increment helpful counter for a review. Each user may only vote once (VULN-07 fix)."""
    review = db.query(models.Review).filter(models.Review.review_id == review_id).first()
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found.")

    # VULN-07 Fix: Prevent vote-bombing by enforcing one vote per user per review.
    existing_vote = db.query(models.ReviewHelpfulVote).filter(
        models.ReviewHelpfulVote.review_id == review_id,
        models.ReviewHelpfulVote.user_id == current_user.id,
    ).first()
    if existing_vote:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already marked this review as helpful.",
        )

    # Record the vote and increment the counter atomically
    vote = models.ReviewHelpfulVote(review_id=review_id, user_id=current_user.id)
    db.add(vote)
    review.helpful_count += 1
    db.commit()
    db.refresh(review)

    resp = schemas.ReviewResponse.model_validate(review)
    if review.is_anonymous:
        resp.reviewer_id = "ANONYMOUS"
        resp.reviewer = None
    return resp


def create_review_reply(
    db: Session,
    review_id: int,
    current_user: models.User,
    data: schemas.ReviewReplyCreate,
) -> models.ReviewReply:
    """Owner or Seller posts an official response to a review."""
    review = db.query(models.Review).filter(models.Review.review_id == review_id).first()
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found.")

    # Only the reviewed owner/seller or admin can reply
    is_admin = any(role.role and role.role.role_code == "ADMIN" for role in current_user.roles)
    if review.reviewed_user_id != current_user.id and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the seller/owner of this item can reply to reviews.",
        )

    clean_reply = sanitize_text(data.reply_text)

    reply = models.ReviewReply(
        review_id=review_id,
        replied_by=current_user.id,
        reply_text=clean_reply,
        reply_status=ReplyStatus.ACTIVE.value,
    )
    db.add(reply)
    db.commit()
    db.refresh(reply)

    # Notify original reviewer
    create_notification(
        db=db,
        user_id=review.reviewer_id,
        title="Seller Replied to Your Review",
        message=f"The seller responded: '{clean_reply[:50]}...'",
        reference_type="SYSTEM",
        reference_id=review.review_id,
        notification_type=NotificationType.INFO.value,
    )

    return reply


# ── Notifications Service Functions ─────────────────────────────────────────

def create_notification(
    db: Session,
    user_id: str,
    title: str,
    message: str,
    reference_type: str = "SYSTEM",
    reference_id: Optional[int] = None,
    notification_type: str = "INFO",
    priority: str = "LOW",
    action_url: Optional[str] = None,
) -> models.Notification:
    """Utility function to dispatch in-app notifications."""
    notif = models.Notification(
        user_id=user_id,
        title=title,
        message=message,
        reference_type=reference_type,
        reference_id=reference_id,
        notification_type=notification_type,
        priority=priority,
        action_url=action_url,
        is_read=False,
    )
    db.add(notif)
    db.commit()
    db.refresh(notif)
    return notif


def get_user_notifications(
    db: Session,
    current_user: models.User,
    skip: int = 0,
    limit: int = 100,
) -> schemas.NotificationListResponse:
    """Fetch notifications feed for logged-in user."""
    query = db.query(models.Notification).filter(models.Notification.user_id == current_user.id)
    total = query.count()
    unread_count = query.filter(models.Notification.is_read == False).count()
    items = query.order_by(desc(models.Notification.created_at)).offset(skip).limit(limit).all()

    return schemas.NotificationListResponse(total=total, unread_count=unread_count, items=items)


def mark_notification_read(
    db: Session,
    notification_id: int,
    current_user: models.User,
) -> models.Notification:
    """Mark a specific notification as read."""
    notif = db.query(models.Notification).filter(
        models.Notification.notification_id == notification_id,
        models.Notification.user_id == current_user.id,
    ).first()
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")

    notif.is_read = True
    notif.read_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(notif)
    return notif


def mark_all_notifications_read(
    db: Session,
    current_user: models.User,
) -> dict:
    """Mark all unread notifications as read for current user."""
    now = datetime.now(timezone.utc)
    updated = db.query(models.Notification).filter(
        models.Notification.user_id == current_user.id,
        models.Notification.is_read == False,
    ).update({"is_read": True, "read_at": now}, synchronize_session=False)

    db.commit()
    return {"status": "ok", "marked_read_count": updated}
