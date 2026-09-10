"""
Pydantic schemas for the Admin Control Panel & Dispute Resolution module.
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict
from datetime import datetime


# ── Platform Analytics Schemas ───────────────────────────────────────────────

class PlatformAnalyticsResponse(BaseModel):
    total_users: int = Field(..., description="Total registered users count")
    users_by_role: Dict[str, int] = Field(..., description="Count of users per role (FARMER, EQUIPMENT_OWNER, etc.)")
    verification_breakdown: Dict[str, int] = Field(..., description="KYC status breakdown (pending, verified, rejected)")
    total_equipment_listings: int = Field(..., description="Total active equipment listings")
    total_bookings: int = Field(..., description="Total rental bookings")
    total_products: int = Field(..., description="Total marketplace product listings")
    total_orders: int = Field(..., description="Total marketplace orders")
    gross_revenue_inr: float = Field(..., description="Total platform gross payment volume in INR")
    net_platform_commission_inr: float = Field(..., description="Total 5% platform commission earned in INR")
    total_refunds_inr: float = Field(..., description="Total refunded amount in INR")
    disputes_breakdown: Dict[str, int] = Field(..., description="Count of disputes per status (OPEN, IN_REVIEW, RESOLVED, CLOSED)")


# ── User Management Schemas ─────────────────────────────────────────────────

class AdminUserSummary(BaseModel):
    id: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    gender: str
    is_active: bool
    is_verified: bool
    verification_status: str
    roles: List[str] = []
    created_at: datetime

    class Config:
        from_attributes = True


class AdminUserListResponse(BaseModel):
    total: int
    items: List[AdminUserSummary]


class UserVerificationUpdate(BaseModel):
    verification_status: str = Field(..., description="verified or rejected")


class UserStatusUpdate(BaseModel):
    is_active: bool = Field(..., description="True to activate, False to ban/deactivate")


# ── Dispute Resolution Schemas ───────────────────────────────────────────────

class DisputeCreate(BaseModel):
    against_user_id: str = Field(..., description="ID of the user being complained against")
    dispute_type: str = Field(..., description="BOOKING, ORDER, PAYMENT, CROP")
    reference_id: int = Field(..., description="ID of the booking, order, or transaction")
    dispute_title: str = Field(..., min_length=3, max_length=255)
    dispute_description: str = Field(..., min_length=10, max_length=3000)
    evidence_url: Optional[str] = Field(None, max_length=500)
    priority: str = Field("LOW", description="LOW, MEDIUM, HIGH")


class DisputeResponse(BaseModel):
    dispute_id: int
    raised_by: str
    against_user_id: str
    dispute_type: str
    reference_id: int
    dispute_title: str
    dispute_description: str
    evidence_url: Optional[str] = None
    dispute_status: str
    priority: str
    assigned_admin: Optional[str] = None
    resolution_type: Optional[str] = None
    resolution: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    complainant: Optional[AdminUserSummary] = None
    defendant: Optional[AdminUserSummary] = None

    class Config:
        from_attributes = True


class DisputeListResponse(BaseModel):
    total: int
    items: List[DisputeResponse]


class DisputeAssign(BaseModel):
    assigned_admin_id: Optional[str] = Field(None, description="Admin user ID to assign (defaults to current admin)")


class DisputeResolve(BaseModel):
    resolution_type: str = Field(..., description="REFUND, NO_ACTION, WARNING, BAN")
    resolution: str = Field(..., min_length=5, max_length=2000, description="Official admin resolution notes")
