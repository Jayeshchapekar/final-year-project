"""
Equipment Rental API — complete module.

  Categories & Services (setup data):
    POST /categories, GET /categories
    POST /services,   GET /services

  Equipment CRUD:
    POST   /                        → create listing (auth)
    GET    /                        → list all equipment
    GET    /my                      → list my equipment (auth)
    GET    /{id}                    → get details
    PUT    /{id}                    → update (owner only)
    DELETE /{id}                    → soft-delete (owner only)
    POST   /{id}/image             → upload image (owner only)

  Availability:
    POST   /{id}/availability      → add slot (owner only)
    GET    /{id}/availability      → list slots
    DELETE /availability/{slot_id} → remove slot (owner only)

  Bookings:
    POST   /{id}/book              → book equipment (auth)
    GET    /bookings/my            → my bookings (as renter)
    GET    /bookings/received      → bookings on my equipment (as owner)
    GET    /bookings/{id}          → booking details + history
    PUT    /bookings/{id}/status   → update booking status (owner/renter)
"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.schemas import equipment as schemas
from app.services import equipment as services
from app.utils.auth import get_current_user
from app.models.models import User, Equipment

router = APIRouter(prefix="/api/v1/equipment", tags=["Equipment"])


# ── Categories ────────────────────────────────────────────────────────────────

@router.post("/categories", response_model=schemas.EquipmentCategoryResponse)
def create_category(
    data: schemas.EquipmentCategoryCreate,
    db: Session = Depends(get_db)
):
    return services.create_category(db, data)

@router.get("/categories", response_model=List[schemas.EquipmentCategoryResponse])
def get_categories(
    skip: int = 0, limit: int = 100,
    db: Session = Depends(get_db)
):
    return services.get_categories(db, skip=skip, limit=limit)


# ── Services ──────────────────────────────────────────────────────────────────

@router.post("/services", response_model=schemas.ServiceResponse)
def create_service(
    data: schemas.ServiceCreate,
    db: Session = Depends(get_db)
):
    return services.create_service(db, data)

@router.get("/services", response_model=List[schemas.ServiceResponse])
def get_services(
    skip: int = 0, limit: int = 100,
    db: Session = Depends(get_db)
):
    return services.get_services(db, skip=skip, limit=limit)


# ── Equipment CRUD ────────────────────────────────────────────────────────────

@router.post("", response_model=schemas.EquipmentResponse)
def create_equipment(
    data: schemas.EquipmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.create_equipment(db, data, owner_id=current_user.id)

@router.get("", response_model=List[schemas.EquipmentResponse])
def list_equipment(
    category_id: Optional[str] = None,
    status: Optional[str] = None,
    skip: int = 0, limit: int = 100,
    db: Session = Depends(get_db)
):
    return services.list_equipment(
        db, category_id=category_id, status_filter=status,
        skip=skip, limit=limit
    )

@router.get("/my", response_model=List[schemas.EquipmentResponse])
def list_my_equipment(
    skip: int = 0, limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.list_my_equipment(db, owner_id=current_user.id, skip=skip, limit=limit)

@router.get("/{equipment_id}", response_model=schemas.EquipmentResponse)
def get_equipment(
    equipment_id: str,
    db: Session = Depends(get_db)
):
    return services.get_equipment(db, equipment_id)

@router.put("/{equipment_id}", response_model=schemas.EquipmentResponse)
def update_equipment(
    equipment_id: str,
    data: schemas.EquipmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.update_equipment(db, equipment_id, data, owner_id=current_user.id)

@router.delete("/{equipment_id}")
def delete_equipment(
    equipment_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    services.delete_equipment(db, equipment_id, owner_id=current_user.id)
    return {"message": "Equipment deactivated successfully"}

@router.post("/{equipment_id}/image", response_model=schemas.EquipmentImageResponse)
def upload_equipment_image(
    equipment_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.upload_equipment_image(
        db, equipment_id, file.file, owner_id=current_user.id
    )


# ── Equipment Availability ────────────────────────────────────────────────────

@router.post("/{equipment_id}/availability", response_model=schemas.EquipmentAvailabilityResponse)
def add_availability(
    equipment_id: str,
    data: schemas.EquipmentAvailabilityCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.add_availability(db, equipment_id, data, owner_id=current_user.id)

@router.get("/{equipment_id}/availability", response_model=List[schemas.EquipmentAvailabilityResponse])
def get_availability(
    equipment_id: str,
    db: Session = Depends(get_db)
):
    return services.get_availability(db, equipment_id)

@router.delete("/availability/{availability_id}")
def delete_availability(
    availability_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    services.delete_availability(db, availability_id, owner_id=current_user.id)
    return {"message": "Availability slot removed"}


# ── Bookings ──────────────────────────────────────────────────────────────────

@router.post("/{equipment_id}/book", response_model=schemas.BookingResponse)
def book_equipment(
    equipment_id: str,
    data: schemas.BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if equipment_id != data.equipment_id:
        raise HTTPException(status_code=400, detail="Equipment ID mismatch")
    return services.book_equipment(db, data, user_id=current_user.id)

@router.get("/bookings/my", response_model=List[schemas.BookingResponse])
def list_my_bookings(
    skip: int = 0, limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Bookings I have made as a renter."""
    return services.list_my_bookings(db, user_id=current_user.id, skip=skip, limit=limit)

@router.get("/bookings/received", response_model=List[schemas.BookingResponse])
def list_owner_bookings(
    skip: int = 0, limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Bookings received for my equipment (as an owner)."""
    return services.list_owner_bookings(db, owner_id=current_user.id, skip=skip, limit=limit)

@router.get("/bookings/{booking_id}", response_model=schemas.BookingDetailResponse)
def get_booking(
    booking_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get booking details including full status history."""
    booking = services.get_booking(db, booking_id)

    # Only the renter or the equipment owner can view booking details
    equipment = db.query(Equipment).filter(Equipment.id == booking.equipment_id).first()
    if booking.user_id != current_user.id and equipment.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this booking")

    return booking

@router.put("/bookings/{booking_id}/status", response_model=schemas.BookingResponse)
def update_booking_status(
    booking_id: str,
    data: schemas.BookingStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Update booking status.
    - Owner can: CONFIRM, REJECT, mark IN_PROGRESS, COMPLETE
    - Renter can: CANCEL
    """
    booking = services.get_booking(db, booking_id)
    equipment = db.query(Equipment).filter(Equipment.id == booking.equipment_id).first()

    is_owner = (equipment.owner_id == current_user.id)
    is_renter = (booking.user_id == current_user.id)

    if not is_owner and not is_renter:
        raise HTTPException(status_code=403, detail="Not authorized to update this booking")

    return services.update_booking_status(
        db, booking_id, data, user_id=current_user.id, is_owner=is_owner
    )
