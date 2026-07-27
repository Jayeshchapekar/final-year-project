from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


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
    status: str = Field(..., description="PENDING, CONFIRMED, ACCEPTED, IN_PROGRESS, COMPLETED, CANCELLED, REJECTED, NO_SHOW")
    remarks: Optional[str] = None
    reason_code: Optional[str] = None


class BookingStatusHistoryResponse(BaseModel):
    id: str
    previous_status: Optional[str] = None
    current_status: str
    changed_by_role: str
    changed_by_user_id: Optional[str] = None
    remarks: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class BookingResponse(BaseModel):
    id: str
    booking_code: str
    user_id: str
    equipment_id: str
    service_id: str
    equipment_pricing_id: str
    booking_start: datetime
    booking_end: datetime
    booked_price: float
    pricing_unit: str
    booking_status: str
    operator_selected: bool
    operator_charge: float
    booking_note: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class BookingDetailResponse(BookingResponse):
    status_history: List[BookingStatusHistoryResponse] = []

    class Config:
        from_attributes = True


class BookingListResponse(BaseModel):
    total: int
    skip: int
    limit: int
    bookings: List[BookingResponse]


class BookingDashboardStats(BaseModel):
    total_bookings: int
    pending_count: int
    active_count: int
    completed_count: int
    total_earnings: float
