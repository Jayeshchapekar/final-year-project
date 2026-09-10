from typing import Optional
from sqlalchemy import and_
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models import models
from app.bookings import schemas
from app.bookings.constants import VALID_TRANSITIONS, BookingStatus
from app.reviews.service import create_notification
from app.utils.helpers import generate_code


def _check_date_overlap(db: Session, equipment_id: str, start, end) -> None:
    """Check if equipment is already booked or blocked during the requested period."""
    # Check overlapping active bookings
    active_statuses = [
        BookingStatus.PENDING.value,
        BookingStatus.CONFIRMED.value,
        BookingStatus.ACCEPTED.value,
        BookingStatus.IN_PROGRESS.value,
    ]
    overlap_booking = (
        db.query(models.Booking)
        .filter(
            models.Booking.equipment_id == equipment_id,
            models.Booking.booking_status.in_(active_statuses),
            and_(models.Booking.booking_start < end, models.Booking.booking_end > start),
        )
        .first()
    )
    if overlap_booking:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Equipment is already booked from {overlap_booking.booking_start} to {overlap_booking.booking_end}.",
        )

    # Check overlapping owner availability blocks
    overlap_block = (
        db.query(models.EquipmentAvailability)
        .filter(
            models.EquipmentAvailability.equipment_id == equipment_id,
            models.EquipmentAvailability.status.in_(["BLOCKED", "BOOKED"]),
            and_(
                models.EquipmentAvailability.available_from < end,
                models.EquipmentAvailability.available_to > start,
            ),
        )
        .first()
    )
    if overlap_block:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Equipment is blocked or unavailable for the selected dates.",
        )


def create_booking(db: Session, data: schemas.BookingCreate, user_id: str) -> models.Booking:
    equipment = db.query(models.Equipment).filter(models.Equipment.id == data.equipment_id).first()
    if not equipment:
        raise HTTPException(status_code=404, detail="Equipment not found")

    if not equipment.is_active or equipment.status == "INACTIVE":
        raise HTTPException(status_code=400, detail="Equipment is not available for booking")

    # Prevent owner from booking their own equipment
    if equipment.owner_id == user_id:
        raise HTTPException(status_code=400, detail="Cannot book your own equipment")

    pricing = (
        db.query(models.EquipmentPricing)
        .filter(
            models.EquipmentPricing.equipment_id == data.equipment_id,
            models.EquipmentPricing.service_id == data.service_id,
        )
        .first()
    )

    if not pricing:
        raise HTTPException(status_code=400, detail="Selected service not available for this equipment")

    service = db.query(models.Service).filter(models.Service.id == data.service_id).first()

    if data.booking_start >= data.booking_end:
        raise HTTPException(status_code=400, detail="booking_start must be before booking_end")

    # Prevent date conflicts
    _check_date_overlap(db, data.equipment_id, data.booking_start, data.booking_end)

    operator_charge = 0.0
    if data.operator_selected and equipment.operator_charge:
        operator_charge = float(equipment.operator_charge)

    booking_code = generate_code("BKG")

    # Use pricing_unit from service or default to PER_ACRE if not matching MySQL enum
    valid_sql_units = {"PER_ACRE", "PER_TRIP", "FIXED", "PER_HOUR", "PER_DAY"}
    pricing_unit = service.service_unit if service.service_unit in valid_sql_units else "PER_ACRE"

    booking = models.Booking(
        booking_code=booking_code,
        user_id=user_id,
        equipment_id=data.equipment_id,
        service_id=data.service_id,
        equipment_pricing_id=pricing.id,
        booking_start=data.booking_start,
        booking_end=data.booking_end,
        booked_price=pricing.price,
        pricing_unit=pricing_unit,
        booking_status="PENDING",
        operator_selected=data.operator_selected,
        operator_charge=operator_charge,
        booking_note=data.booking_note,
    )

    db.add(booking)
    db.commit()
    db.refresh(booking)

    # Log initial status in history
    _log_booking_status(db, booking.id, None, "PENDING", "USER", user_id, "Booking created", None)

    # Notify the equipment owner about the new booking request
    try:
        create_notification(
            db,
            user_id=equipment.owner_id,
            title="New Booking Request",
            message=f"A farmer has requested to book your equipment ({equipment.name}). Booking code: {booking_code}.",
            reference_type="BOOKING",
            reference_id=None,
            notification_type="INFO",
            priority="HIGH",
            action_url="/owner/bookings/received",
        )
    except Exception:
        pass  # Never block a booking due to notification failure

    return booking


def get_booking(db: Session, booking_id: str) -> models.Booking:
    booking = db.query(models.Booking).filter(models.Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking


def list_renter_bookings(
    db: Session, user_id: str, status_filter: Optional[str] = None, skip: int = 0, limit: int = 100
) -> schemas.BookingListResponse:
    query = db.query(models.Booking).filter(models.Booking.user_id == user_id)
    if status_filter:
        query = query.filter(models.Booking.booking_status == status_filter)

    total = query.count()
    bookings = query.order_by(models.Booking.created_at.desc()).offset(skip).limit(limit).all()

    return schemas.BookingListResponse(total=total, skip=skip, limit=limit, bookings=bookings)


def list_owner_bookings(
    db: Session, owner_id: str, status_filter: Optional[str] = None, skip: int = 0, limit: int = 100
) -> schemas.BookingListResponse:
    owner_equipment_ids = (
        db.query(models.Equipment.id).filter(models.Equipment.owner_id == owner_id).subquery()
    )
    query = db.query(models.Booking).filter(models.Booking.equipment_id.in_(owner_equipment_ids))
    if status_filter:
        query = query.filter(models.Booking.booking_status == status_filter)

    total = query.count()
    bookings = query.order_by(models.Booking.created_at.desc()).offset(skip).limit(limit).all()

    return schemas.BookingListResponse(total=total, skip=skip, limit=limit, bookings=bookings)


def update_booking_status(
    db: Session, booking_id: str, data: schemas.BookingStatusUpdate, user_id: str, is_owner: bool
) -> models.Booking:
    booking = db.query(models.Booking).filter(models.Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    current = booking.booking_status
    new_status = data.status

    # Validate transition
    if new_status not in VALID_TRANSITIONS.get(current, []):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot change status from '{current}' to '{new_status}'. "
            f"Allowed: {VALID_TRANSITIONS.get(current, [])}",
        )

    # VULN-02 Fix: Re-verify ownership inside the service (defense-in-depth).
    # The router passes is_owner=True, but we must not blindly trust it.
    if is_owner:
        equipment = db.query(models.Equipment).filter(
            models.Equipment.id == booking.equipment_id
        ).first()
        if not equipment or equipment.owner_id != user_id:
            raise HTTPException(
                status_code=403,
                detail="Not authorized to update this booking",
            )
        # VULN-02 Fix: Owners ARE allowed to cancel (e.g. equipment breakdown).
        # The old guard `if new_status == "CANCELLED" and booking.user_id != user_id`
        # was always True for the owner (owner_id != renter_id), incorrectly blocking them.
        changed_by_role = "OWNER"
    else:
        # Renter path: only cancellation of their own booking is permitted.
        if new_status != "CANCELLED":
            raise HTTPException(status_code=403, detail="You can only cancel your own booking")
        if booking.user_id != user_id:
            raise HTTPException(status_code=403, detail="This is not your booking")
        changed_by_role = "USER"

    previous_status = booking.booking_status
    booking.booking_status = new_status
    db.commit()
    db.refresh(booking)

    # Log status change
    _log_booking_status(
        db, booking.id, previous_status, new_status, changed_by_role, user_id, data.remarks, data.reason_code
    )

    # Dispatch real-time notification to the affected party
    _STATUS_NOTIFICATION = {
        "CONFIRMED":    ("Booking Confirmed! ✅", "Your equipment booking has been confirmed by the owner. Get ready!", "SUCCESS", "HIGH", "/my-bookings"),
        "ACCEPTED":     ("Booking Accepted ✅", "The owner has accepted your booking request.", "SUCCESS", "HIGH", "/my-bookings"),
        "REJECTED":     ("Booking Rejected", "Unfortunately, the owner could not accept your booking request.", "ERROR", "MEDIUM", "/my-bookings"),
        "CANCELLED":    ("Booking Cancelled", "A booking has been cancelled.", "WARNING", "MEDIUM", "/my-bookings"),
        "IN_PROGRESS":  ("Equipment Work Started 🚜", "Your booking is now in progress. Work has begun on your field!", "INFO", "MEDIUM", "/my-bookings"),
        "COMPLETED":    ("Booking Completed 🎉", "Your booking is now complete. Please rate your experience!", "SUCCESS", "MEDIUM", "/my-bookings"),
    }
    notif_info = _STATUS_NOTIFICATION.get(new_status)
    if notif_info:
        title, message, notif_type, priority, action_url = notif_info
        # Notify renter about status change
        try:
            create_notification(
                db,
                user_id=booking.user_id,
                title=title,
                message=message,
                reference_type="BOOKING",
                reference_id=None,
                notification_type=notif_type,
                priority=priority,
                action_url=action_url,
            )
        except Exception:
            pass

    return booking



def get_booking_dashboard(db: Session, owner_id: str) -> schemas.BookingDashboardStats:
    owner_equipment_ids = (
        db.query(models.Equipment.id).filter(models.Equipment.owner_id == owner_id).subquery()
    )
    all_bookings = db.query(models.Booking).filter(models.Booking.equipment_id.in_(owner_equipment_ids)).all()

    total = len(all_bookings)
    pending = sum(1 for b in all_bookings if b.booking_status == BookingStatus.PENDING.value)
    active = sum(
        1
        for b in all_bookings
        if b.booking_status
        in [BookingStatus.CONFIRMED.value, BookingStatus.ACCEPTED.value, BookingStatus.IN_PROGRESS.value]
    )
    completed = sum(1 for b in all_bookings if b.booking_status == BookingStatus.COMPLETED.value)

    earnings = sum(
        float(b.booked_price) + float(b.operator_charge)
        for b in all_bookings
        if b.booking_status == BookingStatus.COMPLETED.value
    )

    return schemas.BookingDashboardStats(
        total_bookings=total,
        pending_count=pending,
        active_count=active,
        completed_count=completed,
        total_earnings=earnings,
    )


def _log_booking_status(
    db: Session,
    booking_id: str,
    previous_status: Optional[str],
    current_status: str,
    changed_by_role: str,
    user_id: str,
    remarks: Optional[str] = None,
    reason_code: Optional[str] = None,
):
    history = models.BookingStatusHistory(
        booking_id=booking_id,
        previous_status=previous_status,
        current_status=current_status,
        changed_by_role=changed_by_role,
        changed_by_user_id=user_id,
        remarks=remarks,
        reason_code=reason_code,
    )
    db.add(history)
    db.commit()
