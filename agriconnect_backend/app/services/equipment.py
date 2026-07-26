import random
import string
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List, Optional
from datetime import datetime

from app.models import models
from app.schemas import equipment as schemas
from app.utils.cloudinary_upload import upload_image

def generate_code(prefix: str, length: int = 6) -> str:
    chars = string.ascii_uppercase + string.digits
    random_str = ''.join(random.choices(chars, k=length))
    return f"{prefix}-{random_str}"


# ── Categories ────────────────────────────────────────────────────────────────

def create_category(db: Session, data: schemas.EquipmentCategoryCreate) -> models.EquipmentCategory:
    existing = db.query(models.EquipmentCategory).filter(
        models.EquipmentCategory.category_code == data.category_code
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Category code already exists")

    category = models.EquipmentCategory(**data.model_dump())
    db.add(category)
    db.commit()
    db.refresh(category)
    return category

def get_categories(db: Session, skip: int = 0, limit: int = 100) -> List[models.EquipmentCategory]:
    return db.query(models.EquipmentCategory).offset(skip).limit(limit).all()


# ── Services ──────────────────────────────────────────────────────────────────

def create_service(db: Session, data: schemas.ServiceCreate) -> models.Service:
    existing = db.query(models.Service).filter(
        models.Service.service_code == data.service_code
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Service code already exists")

    service = models.Service(**data.model_dump())
    db.add(service)
    db.commit()
    db.refresh(service)
    return service

def get_services(db: Session, skip: int = 0, limit: int = 100) -> List[models.Service]:
    return db.query(models.Service).offset(skip).limit(limit).all()


# ── Equipment ─────────────────────────────────────────────────────────────────

def create_equipment(db: Session, data: schemas.EquipmentCreate, owner_id: str) -> models.Equipment:
    # Validate category
    category = db.query(models.EquipmentCategory).filter(
        models.EquipmentCategory.id == data.category_id
    ).first()
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

    # Validate all service_ids in pricing
    for pricing_data in data.pricing:
        svc = db.query(models.Service).filter(models.Service.id == pricing_data.service_id).first()
        if not svc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Service '{pricing_data.service_id}' not found"
            )

    equipment_code = generate_code("EQP")

    equipment = models.Equipment(
        equipment_code=equipment_code,
        owner_id=owner_id,
        category_id=data.category_id,
        equipment_name=data.equipment_name,
        brand_name=data.brand_name,
        description=data.description,
        operator_requirement=data.operator_requirement,
        operator_charge=data.operator_charge,
        operator_charge_unit=data.operator_charge_unit,
        status="AVAILABLE"
    )
    db.add(equipment)
    db.commit()
    db.refresh(equipment)

    # Create pricing entries
    for pricing_data in data.pricing:
        pricing = models.EquipmentPricing(
            equipment_id=equipment.id,
            service_id=pricing_data.service_id,
            price=pricing_data.price
        )
        db.add(pricing)

    db.commit()
    db.refresh(equipment)
    return equipment


def update_equipment(
    db: Session, equipment_id: str, data: schemas.EquipmentUpdate, owner_id: str
) -> models.Equipment:
    equipment = db.query(models.Equipment).filter(models.Equipment.id == equipment_id).first()
    if not equipment:
        raise HTTPException(status_code=404, detail="Equipment not found")

    if equipment.owner_id != owner_id:
        raise HTTPException(status_code=403, detail="Not the owner of this equipment")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(equipment, key, value)

    db.commit()
    db.refresh(equipment)
    return equipment


def delete_equipment(db: Session, equipment_id: str, owner_id: str) -> None:
    equipment = db.query(models.Equipment).filter(models.Equipment.id == equipment_id).first()
    if not equipment:
        raise HTTPException(status_code=404, detail="Equipment not found")

    if equipment.owner_id != owner_id:
        raise HTTPException(status_code=403, detail="Not the owner of this equipment")

    # Soft delete — mark inactive
    equipment.is_active = False
    equipment.status = "INACTIVE"
    db.commit()


def upload_equipment_image(
    db: Session, equipment_id: str, file_data, owner_id: str
) -> models.EquipmentImage:
    equipment = db.query(models.Equipment).filter(models.Equipment.id == equipment_id).first()
    if not equipment:
        raise HTTPException(status_code=404, detail="Equipment not found")

    if equipment.owner_id != owner_id:
        raise HTTPException(status_code=403, detail="Not the owner of this equipment")

    # Get current max display_order
    max_order = db.query(models.EquipmentImage).filter(
        models.EquipmentImage.equipment_id == equipment_id
    ).count()

    url = upload_image(file_data)

    image = models.EquipmentImage(
        equipment_id=equipment_id,
        image_url=url,
        display_order=max_order + 1
    )
    db.add(image)
    db.commit()
    db.refresh(image)
    return image


def get_equipment(db: Session, equipment_id: str) -> models.Equipment:
    equipment = db.query(models.Equipment).filter(models.Equipment.id == equipment_id).first()
    if not equipment:
        raise HTTPException(status_code=404, detail="Equipment not found")
    return equipment


def list_equipment(
    db: Session, category_id: Optional[str] = None,
    status_filter: Optional[str] = None,
    skip: int = 0, limit: int = 100
) -> List[models.Equipment]:
    query = db.query(models.Equipment).filter(models.Equipment.is_active == True)
    if category_id:
        query = query.filter(models.Equipment.category_id == category_id)
    if status_filter:
        query = query.filter(models.Equipment.status == status_filter)
    return query.offset(skip).limit(limit).all()


def list_my_equipment(db: Session, owner_id: str, skip: int = 0, limit: int = 100) -> List[models.Equipment]:
    return (
        db.query(models.Equipment)
        .filter(models.Equipment.owner_id == owner_id)
        .offset(skip).limit(limit).all()
    )


# ── Equipment Availability ────────────────────────────────────────────────────

def add_availability(
    db: Session, equipment_id: str, data: schemas.EquipmentAvailabilityCreate, owner_id: str
) -> models.EquipmentAvailability:
    equipment = db.query(models.Equipment).filter(models.Equipment.id == equipment_id).first()
    if not equipment:
        raise HTTPException(status_code=404, detail="Equipment not found")

    if equipment.owner_id != owner_id:
        raise HTTPException(status_code=403, detail="Not the owner of this equipment")

    if data.available_from >= data.available_to:
        raise HTTPException(status_code=400, detail="available_from must be before available_to")

    availability = models.EquipmentAvailability(
        equipment_id=equipment_id,
        available_from=data.available_from,
        available_to=data.available_to,
        status=data.status,
        reason=data.reason
    )
    db.add(availability)
    db.commit()
    db.refresh(availability)
    return availability


def get_availability(
    db: Session, equipment_id: str
) -> List[models.EquipmentAvailability]:
    return (
        db.query(models.EquipmentAvailability)
        .filter(models.EquipmentAvailability.equipment_id == equipment_id)
        .all()
    )


def delete_availability(db: Session, availability_id: str, owner_id: str) -> None:
    availability = db.query(models.EquipmentAvailability).filter(
        models.EquipmentAvailability.id == availability_id
    ).first()
    if not availability:
        raise HTTPException(status_code=404, detail="Availability slot not found")

    equipment = db.query(models.Equipment).filter(
        models.Equipment.id == availability.equipment_id
    ).first()
    if equipment.owner_id != owner_id:
        raise HTTPException(status_code=403, detail="Not the owner of this equipment")

    db.delete(availability)
    db.commit()


# ── Bookings ──────────────────────────────────────────────────────────────────

def book_equipment(db: Session, data: schemas.BookingCreate, user_id: str) -> models.Booking:
    equipment = db.query(models.Equipment).filter(models.Equipment.id == data.equipment_id).first()
    if not equipment:
        raise HTTPException(status_code=404, detail="Equipment not found")

    if not equipment.is_active or equipment.status == "INACTIVE":
        raise HTTPException(status_code=400, detail="Equipment is not available for booking")

    # Prevent owner from booking their own equipment
    if equipment.owner_id == user_id:
        raise HTTPException(status_code=400, detail="Cannot book your own equipment")

    pricing = db.query(models.EquipmentPricing).filter(
        models.EquipmentPricing.equipment_id == data.equipment_id,
        models.EquipmentPricing.service_id == data.service_id
    ).first()

    if not pricing:
        raise HTTPException(status_code=400, detail="Selected service not available for this equipment")

    service = db.query(models.Service).filter(models.Service.id == data.service_id).first()

    if data.booking_start >= data.booking_end:
        raise HTTPException(status_code=400, detail="booking_start must be before booking_end")

    operator_charge = 0.0
    if data.operator_selected and equipment.operator_charge:
        operator_charge = float(equipment.operator_charge)

    booking_code = generate_code("BKG")

    booking = models.Booking(
        booking_code=booking_code,
        user_id=user_id,
        equipment_id=data.equipment_id,
        service_id=data.service_id,
        equipment_pricing_id=pricing.id,
        booking_start=data.booking_start,
        booking_end=data.booking_end,
        booked_price=pricing.price,
        pricing_unit=service.service_unit,
        booking_status="PENDING",
        operator_selected=data.operator_selected,
        operator_charge=operator_charge,
        booking_note=data.booking_note
    )

    db.add(booking)
    db.commit()
    db.refresh(booking)

    # Log initial status in history
    _log_booking_status(db, booking.id, None, "PENDING", "USER", user_id, "Booking created")

    return booking


def get_booking(db: Session, booking_id: str) -> models.Booking:
    booking = db.query(models.Booking).filter(models.Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking


def list_my_bookings(db: Session, user_id: str, skip: int = 0, limit: int = 100) -> List[models.Booking]:
    """Bookings made by this user (as a farmer/renter)."""
    return (
        db.query(models.Booking)
        .filter(models.Booking.user_id == user_id)
        .order_by(models.Booking.created_at.desc())
        .offset(skip).limit(limit).all()
    )


def list_owner_bookings(db: Session, owner_id: str, skip: int = 0, limit: int = 100) -> List[models.Booking]:
    """Bookings received by this owner for their equipment."""
    owner_equipment_ids = (
        db.query(models.Equipment.id)
        .filter(models.Equipment.owner_id == owner_id)
        .subquery()
    )
    return (
        db.query(models.Booking)
        .filter(models.Booking.equipment_id.in_(owner_equipment_ids))
        .order_by(models.Booking.created_at.desc())
        .offset(skip).limit(limit).all()
    )


# Valid status transitions
VALID_TRANSITIONS = {
    "PENDING":     ["CONFIRMED", "REJECTED", "CANCELLED"],
    "CONFIRMED":   ["IN_PROGRESS", "CANCELLED"],
    "IN_PROGRESS": ["COMPLETED", "CANCELLED"],
    "COMPLETED":   [],
    "CANCELLED":   [],
    "REJECTED":    [],
}


def update_booking_status(
    db: Session, booking_id: str, data: schemas.BookingStatusUpdate,
    user_id: str, is_owner: bool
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
                   f"Allowed: {VALID_TRANSITIONS.get(current, [])}"
        )

    # Permission checks
    if is_owner:
        # Owner can: CONFIRM, REJECT, mark IN_PROGRESS, COMPLETE
        if new_status == "CANCELLED" and booking.user_id != user_id:
            raise HTTPException(status_code=403, detail="Only the renter can cancel a booking")
        changed_by_role = "OWNER"
    else:
        # Renter can only: CANCEL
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
    _log_booking_status(db, booking.id, previous_status, new_status, changed_by_role, user_id, data.remarks)

    return booking


def _log_booking_status(
    db: Session, booking_id: str,
    previous_status: Optional[str], current_status: str,
    changed_by_role: str, user_id: str, remarks: Optional[str] = None
):
    history = models.BookingStatusHistory(
        booking_id=booking_id,
        previous_status=previous_status,
        current_status=current_status,
        changed_by_role=changed_by_role,
        changed_by_user_id=user_id,
        remarks=remarks
    )
    db.add(history)
    db.commit()
