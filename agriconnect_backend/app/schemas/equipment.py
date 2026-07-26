from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

# -- Categories --
class EquipmentCategoryBase(BaseModel):
    category_name: str = Field(..., max_length=100)
    category_code: str = Field(..., max_length=50)
    description: Optional[str] = None
    is_active: bool = True

class EquipmentCategoryCreate(EquipmentCategoryBase):
    pass

class EquipmentCategoryResponse(EquipmentCategoryBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True

# -- Services --
class ServiceBase(BaseModel):
    service_name: str = Field(..., max_length=100)
    service_code: str = Field(..., max_length=50)
    service_unit: str = Field(..., description="PER_ACRE, PER_HOUR, PER_DAY")
    description: Optional[str] = None
    is_active: bool = True

class ServiceCreate(ServiceBase):
    pass

class ServiceResponse(ServiceBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True

# -- Equipment Images --
class EquipmentImageResponse(BaseModel):
    id: str
    image_url: str
    display_order: int
    is_active: bool

    class Config:
        from_attributes = True

# -- Equipment Pricing --
class EquipmentPricingBase(BaseModel):
    service_id: str
    price: float

class EquipmentPricingCreate(EquipmentPricingBase):
    pass

class EquipmentPricingResponse(EquipmentPricingBase):
    id: str
    service: Optional[ServiceResponse] = None

    class Config:
        from_attributes = True

# -- Equipment Availability --
class EquipmentAvailabilityBase(BaseModel):
    available_from: datetime
    available_to: datetime
    status: str = Field(default="AVAILABLE", description="AVAILABLE, BLOCKED, BOOKED")
    reason: Optional[str] = None

class EquipmentAvailabilityCreate(EquipmentAvailabilityBase):
    pass

class EquipmentAvailabilityResponse(EquipmentAvailabilityBase):
    id: str
    equipment_id: str
    created_at: datetime

    class Config:
        from_attributes = True

# -- Equipment --
class EquipmentBase(BaseModel):
    category_id: str
    equipment_name: str = Field(..., max_length=150)
    brand_name: str = Field(..., max_length=100)
    description: Optional[str] = None
    operator_requirement: str = Field(..., description="WITH_OPERATOR_ONLY, WITHOUT_OPERATOR_ONLY, BOTH")
    operator_charge: Optional[float] = None
    operator_charge_unit: Optional[str] = None

class EquipmentCreate(EquipmentBase):
    pricing: List[EquipmentPricingCreate]

class EquipmentUpdate(BaseModel):
    equipment_name: Optional[str] = Field(None, max_length=150)
    brand_name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    operator_requirement: Optional[str] = None
    operator_charge: Optional[float] = None
    operator_charge_unit: Optional[str] = None
    status: Optional[str] = Field(None, description="AVAILABLE, BOOKED, MAINTENANCE, INACTIVE")

class EquipmentResponse(EquipmentBase):
    id: str
    equipment_code: str
    owner_id: str
    status: str
    is_active: bool
    created_at: datetime
    category: Optional[EquipmentCategoryResponse] = None
    images: List[EquipmentImageResponse] = []
    pricing: List[EquipmentPricingResponse] = []
    availability: List[EquipmentAvailabilityResponse] = []

    class Config:
        from_attributes = True

# -- Bookings --
class BookingBase(BaseModel):
    equipment_id: str
    service_id: str
    booking_start: datetime
    booking_end: datetime
    operator_selected: bool = False
    booking_note: Optional[str] = None

class BookingCreate(BookingBase):
    pass

class BookingStatusUpdate(BaseModel):
    status: str = Field(..., description="CONFIRMED, REJECTED, IN_PROGRESS, COMPLETED, CANCELLED")
    remarks: Optional[str] = None

class BookingStatusHistoryResponse(BaseModel):
    id: str
    previous_status: Optional[str]
    current_status: str
    changed_by_role: str
    remarks: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True

class BookingResponse(BookingBase):
    id: str
    booking_code: str
    user_id: str
    equipment_pricing_id: str
    booked_price: float
    pricing_unit: str
    booking_status: str
    operator_charge: float
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class BookingDetailResponse(BookingResponse):
    status_history: List[BookingStatusHistoryResponse] = []

    class Config:
        from_attributes = True
