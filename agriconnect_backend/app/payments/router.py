"""
FastAPI router for the Payments & Razorpay Integration module.
Prefix in main.py: /api/v1 -> Full endpoints start with /api/v1/payments
"""
from typing import Optional
from fastapi import APIRouter, Depends, Header, Request, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import User
from app.utils.auth import get_current_user
from app.payments import schemas, service

router = APIRouter(prefix="/payments", tags=["Payments & Razorpay"])


@router.post("/order", response_model=schemas.RazorpayOrderResponse, status_code=status.HTTP_201_CREATED)
def create_payment_order(
    data: schemas.RazorpayOrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Step 1 of checkout: Create a Razorpay order (or mock order in development)
    and initialize PENDING Payment and Transaction records in the database.
    """
    return service.create_razorpay_order(db, data, current_user)


@router.post("/verify", response_model=schemas.PaymentResponse)
def verify_payment_signature(
    data: schemas.RazorpayVerifyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Step 2 of checkout: Verify Razorpay HMAC SHA256 payment signature after user completes payment.
    On success, marks Payment as SUCCESS and Transaction as COMPLETED.
    """
    return service.verify_razorpay_signature(db, data, current_user)


@router.get("/summary", response_model=schemas.PaymentSummaryResponse)
def get_payment_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get aggregated payment statistics for the current user (total paid, received, refunded, pending)."""
    return service.get_payment_summary(db, current_user)


@router.get("/my", response_model=schemas.PaymentListResponse)
def list_my_payments(
    status_filter: Optional[str] = Query(None, alias="status", description="Filter by payment status (PENDING, SUCCESS, FAILED)"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all payments where current user is either the payer or payee."""
    return service.get_my_payments(db, current_user, skip=skip, limit=limit, status_filter=status_filter)


@router.get("/transactions/my", response_model=schemas.TransactionListResponse)
def list_my_transactions(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all settlement transactions for the current user."""
    return service.get_my_transactions(db, current_user, skip=skip, limit=limit)


@router.get("/invoices/my", response_model=schemas.InvoiceListResponse)
def list_my_invoices(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all invoices where the current user is either the customer or the seller."""
    return service.get_my_invoices(db, current_user, skip=skip, limit=limit)


@router.post("/invoices", response_model=schemas.InvoiceResponse, status_code=status.HTTP_201_CREATED)
def generate_invoice(
    data: schemas.InvoiceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate a formal tax invoice with line items for a completed payment."""
    return service.generate_invoice(db, data, current_user)


@router.get("/invoices/{invoice_id}", response_model=schemas.InvoiceResponse)
def get_invoice(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Fetch details and line items of a specific invoice."""
    return service.get_invoice_by_id(db, invoice_id, current_user)


@router.post("/refunds", response_model=schemas.RefundResponse, status_code=status.HTTP_201_CREATED)
def request_refund(
    data: schemas.RefundCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Request a full or partial refund for a successful payment."""
    return service.request_refund(db, data, current_user)


@router.get("/refunds/my", response_model=schemas.RefundListResponse)
def list_my_refunds(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all refund requests associated with the current user."""
    return service.get_my_refunds(db, current_user, skip=skip, limit=limit)


@router.put("/refunds/{refund_id}/process", response_model=schemas.RefundResponse)
def process_refund(
    refund_id: int,
    data: schemas.RefundProcessRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Admin endpoint: Approve or reject a refund request. Triggers Razorpay refund on approval."""
    return service.process_refund(db, refund_id, data, current_user)


@router.get("/{payment_id}", response_model=schemas.PaymentResponse)
def get_payment(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get details of a specific payment by ID."""
    return service.get_payment_by_id(db, payment_id, current_user)


@router.post("/webhook", status_code=status.HTTP_200_OK)
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: Optional[str] = Header(None, alias="X-Razorpay-Signature"),
    db: Session = Depends(get_db),
):
    """
    Webhook endpoint for asynchronous Razorpay notifications (e.g. payment.captured, payment.failed).
    Verifies webhook signature before processing.
    """
    try:
        payload = await request.json()
    except Exception:
        payload = {}

    sig = x_razorpay_signature or ""
    return service.handle_razorpay_webhook(db, payload, sig)
