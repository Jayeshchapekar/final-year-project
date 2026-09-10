from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import User, Equipment
from app.utils.auth import get_current_user
from app.bookings import schemas, service

router = APIRouter(prefix="/api/v1/bookings", tags=["Bookings"])


@router.post("", response_model=schemas.BookingResponse, status_code=201)
def create_booking(
    data: schemas.BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new equipment rental booking."""
    return service.create_booking(db, data, user_id=current_user.id)


@router.get("/my", response_model=schemas.BookingListResponse)
def list_my_bookings(
    status: Optional[str] = Query(None, description="Filter by booking status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List bookings made by the logged-in user as a renter."""
    return service.list_renter_bookings(db, user_id=current_user.id, status_filter=status, skip=skip, limit=limit)


@router.get("/received", response_model=schemas.BookingListResponse)
def list_received_bookings(
    status: Optional[str] = Query(None, description="Filter by booking status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List bookings received for the logged-in owner's equipment listings."""
    return service.list_owner_bookings(db, owner_id=current_user.id, status_filter=status, skip=skip, limit=limit)


@router.get("/dashboard", response_model=schemas.BookingDashboardStats)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get aggregate booking and earnings statistics for the owner dashboard."""
    return service.get_booking_dashboard(db, owner_id=current_user.id)


@router.get("/{booking_id}", response_model=schemas.BookingDetailResponse)
def get_booking_details(
    booking_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get detailed booking information including full status transition history."""
    booking = service.get_booking(db, booking_id)

    # VULN-01 Fix: null-check equipment before accessing owner_id to prevent
    # AttributeError crash on soft-deleted equipment that bypasses auth check.
    equipment = db.query(Equipment).filter(Equipment.id == booking.equipment_id).first()
    if equipment is None:
        # Equipment was deleted; only the renter can still view their own booking.
        if booking.user_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized to view this booking")
    elif booking.user_id != current_user.id and equipment.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this booking")

    return booking


@router.put("/{booking_id}/status", response_model=schemas.BookingResponse)
def update_booking_status(
    booking_id: str,
    data: schemas.BookingStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Update booking status according to state machine rules:
    - Owner can: CONFIRM, ACCEPT, REJECT, mark IN_PROGRESS, COMPLETE, NO_SHOW
    - Renter can: CANCEL
    """
    booking = service.get_booking(db, booking_id)
    equipment = db.query(Equipment).filter(Equipment.id == booking.equipment_id).first()

    is_owner = equipment.owner_id == current_user.id
    is_renter = booking.user_id == current_user.id

    if not is_owner and not is_renter:
        raise HTTPException(status_code=403, detail="Not authorized to update this booking")

    return service.update_booking_status(db, booking_id, data, user_id=current_user.id, is_owner=is_owner)
