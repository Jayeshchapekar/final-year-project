"""
FastAPI router for Admin Control Panel, User Management & Dispute Resolution module.
Prefix in main.py: /api/v1 -> Full endpoints start with /api/v1/admin
"""
from typing import Optional
from fastapi import APIRouter, Depends, Query, Path, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.models.models import User
from app.utils.auth import get_current_user, require_admin
from app.admin import schemas, service

router = APIRouter(prefix="/admin", tags=["Admin Panel & Dispute Resolution"])


# ── System Version Endpoint (Authenticated Admin Only) ───────────────────────

@router.get("/system/version")
def get_system_version(
    current_user: User = Depends(require_admin),
):
    """Get platform application name and version (Admin only)."""
    return {"app": settings.APP_NAME, "version": "1.0.0"}


# ── Analytics Endpoints ───────────────────────────────────────────────────────

@router.get("/analytics", response_model=schemas.PlatformAnalyticsResponse)
def get_platform_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get platform-wide metrics (users breakdown, revenue, commission, equipment, bookings, orders, disputes)."""
    return service.get_platform_analytics(db, current_user)



# ── User Management Endpoints ─────────────────────────────────────────────────

@router.get("/users", response_model=schemas.AdminUserListResponse)
def list_platform_users(
    search: Optional[str] = Query(None, description="Search by name, email, or phone"),
    role_code: Optional[str] = Query(None, description="Filter by role (FARMER, EQUIPMENT_OWNER, PRODUCT_SELLER, DRIVER, ADMIN)"),
    is_verified: Optional[bool] = Query(None, description="Filter by verification status"),
    is_active: Optional[bool] = Query(None, description="Filter by active/banned status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List & search platform users with role and verification filters (Admin only)."""
    return service.list_platform_users(
        db, current_user, search=search, role_code=role_code,
        is_verified=is_verified, is_active=is_active, skip=skip, limit=limit
    )


@router.post("/users/{user_id}/verify", response_model=schemas.AdminUserSummary)
def update_user_verification_status(
    user_id: str = Path(..., description="Target User UUID"),
    data: schemas.UserVerificationUpdate = ...,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Approve or Reject KYC verification status for a user (Admin only)."""
    return service.update_user_verification_status(db, user_id, data, current_user)


@router.post("/users/{user_id}/toggle-active", response_model=schemas.AdminUserSummary)
def toggle_user_active_status(
    user_id: str = Path(..., description="Target User UUID"),
    data: schemas.UserStatusUpdate = ...,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Activate, Deactivate, or Ban a user account (Admin only)."""
    return service.toggle_user_active_status(db, user_id, data, current_user)


# ── Dispute Resolution Endpoints ─────────────────────────────────────────────

@router.post("/disputes", response_model=schemas.DisputeResponse, status_code=status.HTTP_201_CREATED)
def raise_dispute(
    data: schemas.DisputeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Raise a formal dispute against another user for a Booking, Order, Payment, or Crop transaction."""
    return service.create_dispute(db, current_user, data)


@router.get("/disputes", response_model=schemas.DisputeListResponse)
def list_disputes(
    dispute_status: Optional[str] = Query(None, description="OPEN, IN_REVIEW, RESOLVED, CLOSED"),
    priority: Optional[str] = Query(None, description="LOW, MEDIUM, HIGH"),
    dispute_type: Optional[str] = Query(None, description="BOOKING, ORDER, PAYMENT, CROP"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List disputes. Admins see all platform disputes; Regular users see disputes involving them."""
    return service.get_disputes(
        db, current_user, dispute_status=dispute_status,
        priority=priority, dispute_type=dispute_type, skip=skip, limit=limit
    )


@router.get("/disputes/{dispute_id}", response_model=schemas.DisputeResponse)
def get_dispute_detail(
    dispute_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get single dispute detail."""
    return service.get_dispute_by_id(db, dispute_id, current_user)


@router.post("/disputes/{dispute_id}/assign", response_model=schemas.DisputeResponse)
def assign_dispute(
    data: schemas.DisputeAssign,
    dispute_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Assign dispute to admin handler and update status to IN_REVIEW (Admin only)."""
    return service.assign_dispute_to_admin(db, dispute_id, data, current_user)


@router.post("/disputes/{dispute_id}/resolve", response_model=schemas.DisputeResponse)
def resolve_dispute(
    data: schemas.DisputeResolve,
    dispute_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Resolve a dispute with resolution type (REFUND, NO_ACTION, WARNING, BAN) and resolution notes (Admin only)."""
    return service.resolve_dispute(db, dispute_id, data, current_user)
