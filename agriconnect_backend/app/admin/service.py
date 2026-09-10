"""
Business logic and security guards for Admin Control Panel & Dispute Resolution module.
Includes RBAC authorization, platform analytics aggregation, user KYC verification,
user account banning, and dispute resolution.
"""
import logging
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, or_
from fastapi import HTTPException, status

from app.models import models
from app.admin import schemas
from app.admin.constants import DisputeStatus, ResolutionType
from app.reviews.service import create_notification
from app.utils.sanitizer import sanitize_text
# VULN-03: Explicit model aliases used for dispute ownership validation
_Booking = models.Booking
_Equipment = models.Equipment
_Order = models.Order
_Payment = models.Payment

logger = logging.getLogger(__name__)


def verify_admin_role(user: models.User) -> None:
    """RBAC Guard: Enforce that current user possesses ADMIN role."""
    is_admin = any(
        role.role and role.role.role_code == "ADMIN"
        for role in user.roles
    )
    if not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin authorization required to perform this action.",
        )


def _mask_phone(phone: Optional[str]) -> Optional[str]:
    if not phone:
        return None
    clean = str(phone).strip()
    if len(clean) >= 6:
        return f"{clean[:2]}*****{clean[-3:]}"
    return "*****"


def _mask_email(email: Optional[str]) -> str:
    if not email:
        return ""
    parts = email.split("@", 1)
    if len(parts) == 2 and len(parts[0]) > 0:
        return f"{parts[0][0]}***@{parts[1]}"
    return "***@***"


def _format_user_summary(user: Optional[models.User], is_admin: bool = False) -> Optional[schemas.AdminUserSummary]:
    """Helper to convert user DB model to AdminUserSummary with PII masking for non-admin viewers."""
    if not user:
        return None
    role_codes = []
    if hasattr(user, "roles") and user.roles:
        for ur in user.roles:
            if hasattr(ur, "role") and ur.role and hasattr(ur.role, "role_code"):
                role_codes.append(ur.role.role_code)

    phone_val = user.phone if is_admin else _mask_phone(user.phone)
    email_val = user.email if is_admin else _mask_email(user.email)

    return schemas.AdminUserSummary(
        id=user.id,
        first_name=user.first_name,
        last_name=user.last_name,
        email=email_val,
        phone=phone_val,
        gender=user.gender,
        is_active=user.is_active,
        is_verified=user.is_verified,
        verification_status=user.verification_status,
        roles=role_codes,
        created_at=user.created_at,
    )



# ── Analytics Service ─────────────────────────────────────────────────────────

def get_platform_analytics(db: Session, current_user: models.User) -> schemas.PlatformAnalyticsResponse:
    """Aggregate overall platform metrics, user breakdown, order volume, revenue, and disputes."""
    verify_admin_role(current_user)

    total_users = db.query(models.User).count()

    # Breakdown of users by role
    user_roles = db.query(models.Role.role_code, func.count(models.UserRole.id))\
        .join(models.UserRole, models.Role.id == models.UserRole.role_id)\
        .group_by(models.Role.role_code).all()
    roles_map = {rc: count for rc, count in user_roles}

    # KYC Verification Status breakdown
    verif_counts = db.query(models.User.verification_status, func.count(models.User.id))\
        .group_by(models.User.verification_status).all()
    verif_map = {st: count for st, count in verif_counts}

    total_equip = db.query(models.Equipment).filter(models.Equipment.is_active == True).count()
    total_bookings = db.query(models.Booking).count()
    total_products = db.query(models.Product).count()
    total_orders = db.query(models.Order).count()

    # Revenue metrics from Transactions & Payments
    gross_rev = db.query(func.sum(models.Transaction.gross_amount)).scalar() or 0.0
    net_comm = db.query(func.sum(models.Transaction.platform_commission)).scalar() or 0.0
    total_refunds = db.query(func.sum(models.Refund.refund_amount))\
        .filter(models.Refund.refund_status.in_(["APPROVED", "COMPLETED"])).scalar() or 0.0

    # Disputes breakdown
    dispute_counts = db.query(models.Dispute.dispute_status, func.count(models.Dispute.dispute_id))\
        .group_by(models.Dispute.dispute_status).all()
    disputes_map = {st: count for st, count in dispute_counts}

    return schemas.PlatformAnalyticsResponse(
        total_users=total_users,
        users_by_role=roles_map,
        verification_breakdown=verif_map,
        total_equipment_listings=total_equip,
        total_bookings=total_bookings,
        total_products=total_products,
        total_orders=total_orders,
        gross_revenue_inr=round(float(gross_rev), 2),
        net_platform_commission_inr=round(float(net_comm), 2),
        total_refunds_inr=round(float(total_refunds), 2),
        disputes_breakdown=disputes_map,
    )


# ── User Management & KYC Service ───────────────────────────────────────────

def list_platform_users(
    db: Session,
    current_user: models.User,
    search: Optional[str] = None,
    role_code: Optional[str] = None,
    is_verified: Optional[bool] = None,
    is_active: Optional[bool] = None,
    skip: int = 0,
    limit: int = 100,
) -> schemas.AdminUserListResponse:
    """Fetch all registered users with optional filters (Admin only)."""
    verify_admin_role(current_user)

    query = db.query(models.User)

    if search:
        s = f"%{search.strip()}%"
        query = query.filter(
            or_(
                models.User.first_name.ilike(s),
                models.User.last_name.ilike(s),
                models.User.email.ilike(s),
                models.User.phone.ilike(s),
            )
        )

    if role_code:
        query = query.join(models.UserRole).join(models.Role).filter(models.Role.role_code == role_code.upper())

    if is_verified is not None:
        query = query.filter(models.User.is_verified == is_verified)

    if is_active is not None:
        query = query.filter(models.User.is_active == is_active)

    total = query.count()
    users = query.order_by(desc(models.User.created_at)).offset(skip).limit(limit).all()

    items = [_format_user_summary(u, is_admin=True) for u in users]
    return schemas.AdminUserListResponse(total=total, items=items)


def update_user_verification_status(
    db: Session,
    user_id: str,
    data: schemas.UserVerificationUpdate,
    current_user: models.User,
) -> schemas.AdminUserSummary:
    """Approve or Reject KYC verification status for a user."""
    verify_admin_role(current_user)

    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    status_val = data.verification_status.lower()
    if status_val not in ["verified", "rejected", "pending"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid verification status.")

    user.verification_status = status_val
    user.is_verified = (status_val == "verified")
    db.commit()
    db.refresh(user)

    # Dispatch notification to user
    create_notification(
        db=db,
        user_id=user.id,
        title="Account KYC Verification Update",
        message=f"Your account KYC verification status has been set to '{status_val.upper()}'.",
        reference_type="SYSTEM",
        notification_type="SUCCESS" if status_val == "verified" else "WARNING",
    )

    return _format_user_summary(user, is_admin=True)


def toggle_user_active_status(
    db: Session,
    user_id: str,
    data: schemas.UserStatusUpdate,
    current_user: models.User,
) -> schemas.AdminUserSummary:
    """Activate, Deactivate, or Ban a user account."""
    verify_admin_role(current_user)

    if user_id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot ban or deactivate your own admin account.")

    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    user.is_active = data.is_active
    db.commit()
    db.refresh(user)

    # Dispatch notification to user
    status_text = "ACTIVATED" if data.is_active else "BANNED/DEACTIVATED"
    create_notification(
        db=db,
        user_id=user.id,
        title=f"Account Status Changed: {status_text}",
        message=f"Your AgriConnect account has been {status_text.lower()} by platform administration.",
        reference_type="SYSTEM",
        notification_type="INFO" if data.is_active else "ERROR",
        priority="HIGH",
    )

    return _format_user_summary(user, is_admin=True)


# ── Dispute Resolution Service ───────────────────────────────────────────────

def _format_dispute_response(dispute: models.Dispute, is_admin: bool = False) -> schemas.DisputeResponse:
    """Helper to convert dispute DB model to DisputeResponse with formatted user summaries."""
    complainant_summary = _format_user_summary(dispute.complainant, is_admin=is_admin) if dispute.complainant else None
    defendant_summary = _format_user_summary(dispute.defendant, is_admin=is_admin) if dispute.defendant else None

    dispute_type_str = dispute.dispute_type.value if hasattr(dispute.dispute_type, "value") else str(dispute.dispute_type)
    dispute_status_str = dispute.dispute_status.value if hasattr(dispute.dispute_status, "value") else str(dispute.dispute_status)
    priority_str = dispute.priority.value if hasattr(dispute.priority, "value") else str(dispute.priority)
    res_type_str = None
    if dispute.resolution_type:
        res_type_str = dispute.resolution_type.value if hasattr(dispute.resolution_type, "value") else str(dispute.resolution_type)

    return schemas.DisputeResponse(
        dispute_id=dispute.dispute_id,
        raised_by=dispute.raised_by,
        against_user_id=dispute.against_user_id,
        dispute_type=dispute_type_str,
        reference_id=dispute.reference_id,
        dispute_title=dispute.dispute_title,
        dispute_description=dispute.dispute_description,
        evidence_url=dispute.evidence_url,
        dispute_status=dispute_status_str,
        priority=priority_str,
        assigned_admin=dispute.assigned_admin,
        resolution_type=res_type_str,
        resolution=dispute.resolution,
        resolved_at=dispute.resolved_at,
        created_at=dispute.created_at,
        complainant=complainant_summary,
        defendant=defendant_summary,
    )


def create_dispute(
    db: Session,
    current_user: models.User,
    data: schemas.DisputeCreate,
) -> schemas.DisputeResponse:
    """Raise a formal dispute against another user for a Booking, Order, Payment, or Crop transaction."""
    if data.against_user_id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot file a dispute against yourself.")

    against_user = db.query(models.User).filter(models.User.id == data.against_user_id).first()
    if not against_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target user to dispute not found.")

    # VULN-03 Fix: Verify the caller is actually a party to the referenced entity.
    # Prevents any authenticated user from filing a dispute over arbitrary transaction IDs.
    dispute_type_upper = data.dispute_type.upper()
    reference_id = data.reference_id

    if dispute_type_upper == "BOOKING":
        booking = db.query(models.Booking).filter(
            models.Booking.id == str(reference_id)
        ).first()
        if not booking:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Referenced booking not found.")
        equip = db.query(models.Equipment).filter(
            models.Equipment.id == booking.equipment_id
        ).first()
        is_party = (
            booking.user_id == current_user.id
            or (equip is not None and equip.owner_id == current_user.id)
        )
        if not is_party:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a party to this booking and cannot file a dispute for it.",
            )

    elif dispute_type_upper == "ORDER":
        order = db.query(models.Order).filter(
            models.Order.order_id == reference_id
        ).first()
        if not order:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Referenced order not found.")
        if order.buyer_id != current_user.id and order.seller_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a party to this order and cannot file a dispute for it.",
            )

    elif dispute_type_upper == "PAYMENT":
        payment = db.query(models.Payment).filter(
            models.Payment.payment_id == reference_id
        ).first()
        if not payment:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Referenced payment not found.")
        if payment.payer_id != current_user.id and payment.payee_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a party to this payment and cannot file a dispute for it.",
            )

    clean_title = sanitize_text(data.dispute_title)
    clean_desc = sanitize_text(data.dispute_description)

    dispute = models.Dispute(
        raised_by=current_user.id,
        against_user_id=data.against_user_id,
        dispute_type=data.dispute_type.upper(),
        reference_id=data.reference_id,
        dispute_title=clean_title,
        dispute_description=clean_desc,
        evidence_url=data.evidence_url,
        dispute_status=DisputeStatus.OPEN.value,
        priority=data.priority.upper(),
    )
    db.add(dispute)
    db.commit()
    db.refresh(dispute)

    # Notify defendant
    create_notification(
        db=db,
        user_id=against_user.id,
        title="Dispute Filed Regarding Transaction",
        message=f"A dispute has been raised regarding {data.dispute_type.lower()} #{data.reference_id}: '{clean_title[:50]}'.",
        reference_type="SYSTEM",
        reference_id=dispute.dispute_id,
        notification_type="WARNING",
        priority="HIGH",
    )

    return _format_dispute_response(dispute, is_admin=False)



def get_disputes(
    db: Session,
    current_user: models.User,
    dispute_status: Optional[str] = None,
    priority: Optional[str] = None,
    dispute_type: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
) -> schemas.DisputeListResponse:
    """
    Fetch disputes list.
    Admins see all platform disputes matching filters.
    Regular users see disputes where they are complainant or defendant.
    """
    is_admin = any(r.role and r.role.role_code == "ADMIN" for r in current_user.roles)

    query = db.query(models.Dispute)

    if not is_admin:
        query = query.filter(
            or_(
                models.Dispute.raised_by == current_user.id,
                models.Dispute.against_user_id == current_user.id,
            )
        )

    if dispute_status:
        query = query.filter(models.Dispute.dispute_status == dispute_status.upper())

    if priority:
        query = query.filter(models.Dispute.priority == priority.upper())

    if dispute_type:
        query = query.filter(models.Dispute.dispute_type == dispute_type.upper())

    total = query.count()
    items = query.order_by(desc(models.Dispute.created_at)).offset(skip).limit(limit).all()

    formatted_items = [_format_dispute_response(d, is_admin=is_admin) for d in items]
    return schemas.DisputeListResponse(total=total, items=formatted_items)


def get_dispute_by_id(db: Session, dispute_id: int, current_user: models.User) -> schemas.DisputeResponse:
    """Fetch single dispute detail with authorization check."""
    dispute = db.query(models.Dispute).filter(models.Dispute.dispute_id == dispute_id).first()
    if not dispute:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dispute not found.")

    is_admin = any(r.role and r.role.role_code == "ADMIN" for r in current_user.roles)
    if not is_admin and dispute.raised_by != current_user.id and dispute.against_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have access to view this dispute.")

    return _format_dispute_response(dispute, is_admin=is_admin)


def assign_dispute_to_admin(
    db: Session,
    dispute_id: int,
    data: schemas.DisputeAssign,
    current_user: models.User,
) -> schemas.DisputeResponse:
    """Assign dispute to admin handler and update status to IN_REVIEW."""
    verify_admin_role(current_user)

    dispute = db.query(models.Dispute).filter(models.Dispute.dispute_id == dispute_id).first()
    if not dispute:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dispute not found.")

    assigned_id = data.assigned_admin_id or current_user.id
    admin_user = db.query(models.User).filter(models.User.id == assigned_id).first()
    if not admin_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assigned admin user not found.")

    # VULN-08 Fix: Verify the target user actually holds the ADMIN role.
    # Previously any user UUID could be assigned, sending misleading notifications to farmers/sellers.
    is_target_admin = any(
        r.role and r.role.role_code == "ADMIN"
        for r in admin_user.roles
        if hasattr(r, "role") and r.role
    )
    if not is_target_admin:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Target user does not hold an ADMIN role. Disputes can only be assigned to platform admins.",
        )

    try:
        dispute.assigned_admin = assigned_id
        dispute.dispute_status = DisputeStatus.IN_REVIEW.value
        db.commit()
        db.refresh(dispute)

        create_notification(
            db=db,
            user_id=assigned_id,
            title=f"Dispute #{dispute_id} Assigned",
            message=f"You have been assigned to handle Dispute #{dispute_id}: '{dispute.dispute_title[:50]}'.",
            reference_type="SYSTEM",
            reference_id=dispute_id,
            notification_type="INFO",
            priority="MEDIUM",
        )

        return _format_dispute_response(dispute, is_admin=True)
    except Exception as e:
        db.rollback()
        logger.error(f"Error in assign_dispute_to_admin: {e}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to assign dispute due to an internal server error.")



def resolve_dispute(
    db: Session,
    dispute_id: int,
    data: schemas.DisputeResolve,
    current_user: models.User,
) -> schemas.DisputeResponse:
    """Resolve a dispute with resolution type (REFUND, NO_ACTION, WARNING, BAN) and resolution notes."""
    verify_admin_role(current_user)

    dispute = db.query(models.Dispute).filter(models.Dispute.dispute_id == dispute_id).first()
    if not dispute:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dispute not found.")

    res_type = data.resolution_type.upper()
    if res_type not in [r.value for r in ResolutionType]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid resolution type.")

    clean_notes = sanitize_text(data.resolution)
    now = datetime.utcnow()

    dispute.dispute_status = DisputeStatus.RESOLVED.value
    dispute.resolution_type = res_type
    dispute.resolution = clean_notes
    dispute.resolved_at = now
    if not dispute.assigned_admin:
        dispute.assigned_admin = current_user.id

    # If resolution type is BAN, ban defendant account
    if res_type == ResolutionType.BAN.value:
        defendant = db.query(models.User).filter(models.User.id == dispute.against_user_id).first()
        if defendant and defendant.id != current_user.id:
            defendant.is_active = False

    db.commit()
    db.refresh(dispute)

    # Dispatch notifications to both parties
    create_notification(
        db=db,
        user_id=dispute.raised_by,
        title=f"Dispute #{dispute_id} Resolved",
        message=f"Admin Resolution ({res_type}): {clean_notes[:100]}",
        reference_type="SYSTEM",
        reference_id=dispute_id,
        notification_type="SUCCESS",
    )

    create_notification(
        db=db,
        user_id=dispute.against_user_id,
        title=f"Dispute #{dispute_id} Resolved",
        message=f"Admin Decision ({res_type}): {clean_notes[:100]}",
        reference_type="SYSTEM",
        reference_id=dispute_id,
        notification_type="WARNING" if res_type in ["WARNING", "BAN"] else "INFO",
    )

    return _format_dispute_response(dispute, is_admin=True)

