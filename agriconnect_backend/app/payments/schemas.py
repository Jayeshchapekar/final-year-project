from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from decimal import Decimal


# ── Razorpay Order Schemas ───────────────────────────────────────────────────

class RazorpayOrderCreate(BaseModel):
    payee_id: str = Field(..., description="ID of the seller or equipment owner receiving payment")
    reference_type: str = Field(..., description="EQUIPMENT_BOOKING, MARKETPLACE_ORDER, PRODUCT_ORDER, CROP_TRANSACTION")
    reference_id: int = Field(..., description="ID of the reference entity (booking_id, order_id, etc.)")
    amount: Decimal = Field(..., gt=0, description="Payment amount in INR")
    payment_purpose: str = Field("FULL_PAYMENT", description="FULL_PAYMENT, ADVANCE, REFUND")
    payment_method: str = Field("UPI", description="UPI, CARD, NET_BANKING, COD, WALLET")
    remarks: Optional[str] = None


class RazorpayOrderResponse(BaseModel):
    razorpay_order_id: str
    amount: Decimal
    currency: str
    payment_id: int
    key_id: str
    status: str


class RazorpayVerifyRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    payment_id: int


# ── Payment Schemas ──────────────────────────────────────────────────────────

class PaymentResponse(BaseModel):
    payment_id: int
    payer_id: str
    payee_id: str
    reference_type: str
    reference_id: int
    amount: Decimal
    currency: str
    payment_purpose: str
    payment_method: str
    payment_status: str
    gateway_name: Optional[str] = None
    gateway_order_id: Optional[str] = None
    gateway_transaction_id: Optional[str] = None
    payment_date: Optional[datetime] = None
    remarks: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PaymentListResponse(BaseModel):
    total: int
    items: List[PaymentResponse]


# ── Transaction Schemas ──────────────────────────────────────────────────────

class TransactionResponse(BaseModel):
    transaction_id: int
    payment_id: int
    payer_id: str
    receiver_id: str
    gross_amount: Decimal
    commission_percentage: Decimal
    platform_commission: Decimal
    net_amount: Decimal
    currency: str
    transaction_status: str
    settlement_date: Optional[datetime] = None
    remarks: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class TransactionListResponse(BaseModel):
    total: int
    items: List[TransactionResponse]


# ── Invoice Schemas ──────────────────────────────────────────────────────────

class InvoiceItemCreate(BaseModel):
    item_name: str
    item_description: Optional[str] = None
    quantity: Decimal = Field(..., gt=0)
    unit: Optional[str] = "piece"
    unit_price: Decimal = Field(..., ge=0)
    discount_amount: Decimal = Field(Decimal("0.00"), ge=0)
    tax_percentage: Decimal = Field(Decimal("0.00"), ge=0)


class InvoiceCreate(BaseModel):
    payment_id: int
    transaction_id: int
    # VULN-05 Fix: customer_id and seller_id are now IGNORED by the service layer.
    # They are derived directly from the payment record (payer_id / payee_id).
    # These fields are kept optional here only for backward API compatibility.
    customer_id: Optional[str] = None  # deprecated — ignored by service
    seller_id: Optional[str] = None    # deprecated — ignored by service
    billing_address: str
    seller_gst_number: Optional[str] = None
    due_date: Optional[datetime] = None
    notes: Optional[str] = None
    items: List[InvoiceItemCreate]


class InvoiceItemResponse(BaseModel):
    invoice_item_id: int
    invoice_id: int
    item_name: str
    item_description: Optional[str] = None
    quantity: Decimal
    unit: Optional[str] = None
    unit_price: Decimal
    discount_amount: Decimal
    tax_percentage: Decimal
    tax_amount: Decimal
    line_total: Decimal

    class Config:
        from_attributes = True


class InvoiceResponse(BaseModel):
    invoice_id: int
    invoice_number: str
    payment_id: int
    transaction_id: int
    customer_id: str
    seller_id: str
    billing_address: str
    seller_gst_number: Optional[str] = None
    subtotal: Decimal
    tax_amount: Decimal
    discount_amount: Decimal
    total_amount: Decimal
    currency: str
    payment_date: Optional[datetime] = None
    invoice_date: datetime
    due_date: Optional[datetime] = None
    invoice_status: str
    pdf_url: Optional[str] = None
    notes: Optional[str] = None
    items: List[InvoiceItemResponse] = []

    class Config:
        from_attributes = True


# ── Refund Schemas ───────────────────────────────────────────────────────────

class RefundCreate(BaseModel):
    payment_id: int
    refund_amount: Decimal = Field(..., gt=0)
    refund_type: str = Field("FULL", description="FULL, PARTIAL")
    refund_reason: str = Field(..., min_length=3)


class RefundResponse(BaseModel):
    refund_id: int
    payment_id: int
    transaction_id: int
    refund_amount: Decimal
    currency: str
    refund_type: str
    refund_reason: str
    refund_status: str
    gateway_refund_id: Optional[str] = None
    approved_by: Optional[str] = None
    requested_at: datetime
    refund_date: Optional[datetime] = None
    remarks: Optional[str] = None

    class Config:
        from_attributes = True


class RefundListResponse(BaseModel):
    total: int
    items: List[RefundResponse]


# ── Admin Refund Processing ──────────────────────────────────────────────────

class RefundProcessRequest(BaseModel):
    action: str = Field(..., description="APPROVE or REJECT")
    remarks: Optional[str] = Field(None, description="Admin remarks for the refund decision")


# ── Payment Summary ─────────────────────────────────────────────────────────

class PaymentSummaryResponse(BaseModel):
    total_paid: Decimal = Field(description="Total amount paid by the user (successful payments)")
    total_received: Decimal = Field(description="Total amount received by the user (as payee)")
    total_refunded: Decimal = Field(description="Total refund amount (completed refunds)")
    pending_amount: Decimal = Field(description="Total pending payment amount")
    net_received: Decimal = Field(description="Net amount received after platform commission")
    total_commission_deducted: Decimal = Field(description="Total platform commission deducted")
    paid_count: int = Field(description="Number of successful payments made")
    received_count: int = Field(description="Number of successful payments received")
    pending_count: int = Field(description="Number of pending payments")


# ── Invoice List ─────────────────────────────────────────────────────────────

class InvoiceListResponse(BaseModel):
    total: int
    items: List[InvoiceResponse]
