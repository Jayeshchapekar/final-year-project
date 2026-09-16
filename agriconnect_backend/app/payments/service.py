"""
Business logic and Razorpay service integration for the Payments module.
Handles payment creation, signature verification, invoice generation, refunds, and webhooks.
"""
import hmac
import hashlib
import json
import logging
import random
import string
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc, func
from fastapi import HTTPException, status

logger = logging.getLogger(__name__)

from app.core.config import settings
from app.models import models
from app.payments import schemas
from app.payments.constants import (
    ReferenceType,
    PaymentStatus,
    TransactionStatus,
    InvoiceStatus,
    RefundStatus,
    DEFAULT_CURRENCY,
    PLATFORM_COMMISSION_PERCENTAGE,
)
from app.reviews.service import create_notification

try:
    import razorpay
except ImportError:
    razorpay = None


def _get_razorpay_client():
    if not razorpay or not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
        return None
    try:
        return razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
    except Exception:
        return None


def generate_invoice_number(db: Session) -> str:
    """Generate a unique invoice number like INV-YYYYMMDD-XXXX."""
    date_str = datetime.now(timezone.utc).strftime("%Y%m%d")
    while True:
        random_suffix = ''.join(random.choices(string.digits, k=4))
        inv_num = f"INV-{date_str}-{random_suffix}"
        exists = db.query(models.Invoice).filter(models.Invoice.invoice_number == inv_num).first()
        if not exists:
            return inv_num


def create_razorpay_order(
    db: Session,
    data: schemas.RazorpayOrderCreate,
    current_user: models.User,
) -> schemas.RazorpayOrderResponse:
    """
    Create a Razorpay order (or mock order in dev/test mode) and record
    initial PENDING Payment and Transaction entries in the database.
    """
    if data.payee_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payer and payee cannot be the same user.",
        )

    payee = db.query(models.User).filter(models.User.id == data.payee_id).first()
    if not payee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payee user not found.",
        )

    # Normalize reference_type alias to valid DB enum
    ref_type = ReferenceType.MARKETPLACE_ORDER.value if data.reference_type == "PRODUCT_ORDER" else data.reference_type

    # Security: Validate amount and ownership against reference entity if it exists
    if ref_type == ReferenceType.EQUIPMENT_BOOKING.value:
        # Booking.id is a UUID string; reference_id is an int, so we try both forms
        booking = (
            db.query(models.Booking)
            .filter(models.Booking.id == str(data.reference_id))
            .first()
        )
        if booking:
            # Fetch equipment owner via explicit query (safe even without relationship)
            equip = db.query(models.Equipment).filter(
                models.Equipment.id == booking.equipment_id
            ).first()
            if equip and equip.owner_id != data.payee_id:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payee does not match equipment owner.")
            expected = Decimal(str(booking.booked_price)) + Decimal(str(booking.operator_charge or 0))
            if expected != data.amount:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payment amount does not match booking total price.")
        elif not settings.DEBUG:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reference booking entity not found.")
    elif ref_type in (ReferenceType.MARKETPLACE_ORDER.value, "PRODUCT_ORDER"):
        order = db.query(models.Order).filter(models.Order.order_id == data.reference_id).first()
        if order:
            if order.seller_id != data.payee_id:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payee does not match order seller.")
            if Decimal(str(order.total_amount)) != data.amount:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payment amount does not match order total amount.")
        elif not settings.DEBUG:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reference order entity not found.")
    elif ref_type == ReferenceType.CROP_TRANSACTION.value:
        crop_tx = db.query(models.CropTransaction).filter(models.CropTransaction.transaction_id == data.reference_id).first()
        if crop_tx:
            # CropTransaction has farmer_id (the seller/farmer receiving payment)
            if crop_tx.farmer_id != data.payee_id:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payee does not match crop transaction farmer.")
            if Decimal(str(crop_tx.total_amount)) != data.amount:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payment amount does not match transaction total amount.")
        elif not settings.DEBUG:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reference crop transaction entity not found.")

    amount_in_paise = int(data.amount * 100)
    client = _get_razorpay_client()

    if client and not settings.DEBUG:
        try:
            rzp_order = client.order.create({
                "amount": amount_in_paise,
                "currency": DEFAULT_CURRENCY,
                "receipt": f"rcpt_{current_user.id[:8]}_{data.reference_id}",
                "notes": {
                    "payer_id": current_user.id,
                    "payee_id": data.payee_id,
                    "reference_type": ref_type,
                    "reference_id": str(data.reference_id),
                }
            })
            rzp_order_id = rzp_order["id"]
        except Exception as e:
            logger.error("Razorpay order creation failed: %s", e)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Payment gateway communication error. Please try again.",
            )
    else:
        # Mock mode for dev/testing
        rand_str = ''.join(random.choices(string.ascii_lowercase + string.digits, k=10))
        rzp_order_id = f"rzp_test_order_{rand_str}"
        if settings.DEBUG:
            print(f"[DEV] Mock Razorpay Order created: {rzp_order_id} for INR {data.amount}")

    # Create PENDING payment
    payment = models.Payment(
        payer_id=current_user.id,
        payee_id=data.payee_id,
        reference_type=ref_type,
        reference_id=data.reference_id,
        amount=data.amount,
        currency=DEFAULT_CURRENCY,
        payment_purpose=data.payment_purpose,
        payment_method=data.payment_method,
        payment_status=PaymentStatus.PENDING.value,
        gateway_name="RAZORPAY",
        gateway_order_id=rzp_order_id,
        remarks=data.remarks,
    )
    db.add(payment)
    db.flush()  # Get payment_id

    # Calculate platform commission and create PENDING transaction
    gross_amount = data.amount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    comm_pct = Decimal(str(PLATFORM_COMMISSION_PERCENTAGE))
    platform_comm = ((gross_amount * comm_pct) / Decimal("100.00")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    net_amt = (gross_amount - platform_comm).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    transaction = models.Transaction(
        payment_id=payment.payment_id,
        payer_id=current_user.id,
        receiver_id=data.payee_id,
        gross_amount=gross_amount,
        commission_percentage=comm_pct,
        platform_commission=platform_comm,
        net_amount=net_amt,
        currency=DEFAULT_CURRENCY,
        transaction_status=TransactionStatus.PENDING.value,
        remarks=f"Transaction initialized for payment #{payment.payment_id}",
    )
    db.add(transaction)
    db.commit()

    return schemas.RazorpayOrderResponse(
        razorpay_order_id=rzp_order_id,
        amount=data.amount,
        currency=DEFAULT_CURRENCY,
        payment_id=payment.payment_id,
        key_id=settings.RAZORPAY_KEY_ID or "mock_key_id",
        status="created",
    )


def _mark_payment_successful(
    db: Session,
    payment: models.Payment,
    gateway_tx_id: str,
    payment_time: datetime,
) -> None:
    """Helper to transition Payment and associated Transaction/Order state upon capture."""
    if payment.payment_status == PaymentStatus.SUCCESS.value:
        return
    payment.payment_status = PaymentStatus.SUCCESS.value
    payment.gateway_transaction_id = gateway_tx_id
    payment.payment_date = payment_time

    # Update associated transaction
    transaction = db.query(models.Transaction).filter(
        models.Transaction.payment_id == payment.payment_id
    ).first()
    if transaction:
        transaction.transaction_status = TransactionStatus.SETTLED.value
        transaction.settlement_date = payment_time

    # Update reference entity payment status if applicable
    if payment.reference_type in (ReferenceType.MARKETPLACE_ORDER.value, "PRODUCT_ORDER"):
        order = db.query(models.Order).filter(
            models.Order.order_id == payment.reference_id
        ).first()
        if order:
            order.payment_status = "PAID"
            order.order_status = "CONFIRMED"
    elif payment.reference_type == ReferenceType.CROP_TRANSACTION.value:
        crop_tx = db.query(models.CropTransaction).filter(
            models.CropTransaction.transaction_id == payment.reference_id
        ).first()
        if crop_tx:
            crop_tx.payment_status = "PAID"
            crop_tx.transaction_status = "COMPLETED"


def verify_razorpay_signature(
    db: Session,
    data: schemas.RazorpayVerifyRequest,
    current_user: models.User,
) -> schemas.PaymentResponse:
    """
    Verify payment signature after frontend checkout completes.
    Updates Payment and Transaction status to SUCCESS/COMPLETED.
    """
    payment = db.query(models.Payment).filter(
        models.Payment.payment_id == data.payment_id
    ).first()

    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment record not found.",
        )

    if payment.payer_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to verify this payment.",
        )

    if payment.payment_status == PaymentStatus.SUCCESS.value:
        return payment

    # Verify signature
    client = _get_razorpay_client()
    is_valid = False

    if client and not settings.DEBUG and not data.razorpay_signature.startswith("mock_"):
        try:
            client.utility.verify_payment_signature({
                "razorpay_order_id": data.razorpay_order_id,
                "razorpay_payment_id": data.razorpay_payment_id,
                "razorpay_signature": data.razorpay_signature,
            })
            is_valid = True
        except Exception:
            is_valid = False
    else:
        # Security: Mock verification strictly gated behind settings.DEBUG
        if settings.DEBUG and (not settings.RAZORPAY_KEY_SECRET or data.razorpay_signature.startswith("mock_")):
            is_valid = True
        elif settings.RAZORPAY_KEY_SECRET:
            msg = f"{data.razorpay_order_id}|{data.razorpay_payment_id}"
            expected_sig = hmac.new(
                settings.RAZORPAY_KEY_SECRET.encode(),
                msg.encode(),
                hashlib.sha256
            ).hexdigest()
            # Security: Use constant-time comparison to prevent timing attacks
            is_valid = hmac.compare_digest(expected_sig, data.razorpay_signature)
        else:
            is_valid = False

    if not is_valid:
        payment.payment_status = PaymentStatus.FAILED.value
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid Razorpay payment signature.",
        )

    now = datetime.now(timezone.utc)
    _mark_payment_successful(db, payment, data.razorpay_payment_id, now)

    db.commit()
    db.refresh(payment)

    # Notify user that payment went through
    try:
        amount_inr = float(payment.amount) / 100 if float(payment.amount) > 1000 else float(payment.amount)
        create_notification(
            db,
            user_id=current_user.id,
            title="Payment Successful ✅",
            message=f"Your payment of ₹{amount_inr:.2f} was successful. Check your invoices for details.",
            reference_type="PAYMENT",
            reference_id=payment.payment_id,
            notification_type="SUCCESS",
            priority="HIGH",
            action_url="/payments",
        )
    except Exception:
        pass

    return payment


def get_my_payments(
    db: Session,
    current_user: models.User,
    skip: int = 0,
    limit: int = 100,
    status_filter: Optional[str] = None,
) -> schemas.PaymentListResponse:
    """List all payments where current user is either payer or payee."""
    query = db.query(models.Payment).filter(
        or_(
            models.Payment.payer_id == current_user.id,
            models.Payment.payee_id == current_user.id,
        )
    )

    if status_filter:
        valid_statuses = [s.value for s in PaymentStatus]
        upper_filter = status_filter.upper()
        if upper_filter not in valid_statuses:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status filter '{status_filter}'. Valid values: {', '.join(valid_statuses)}",
            )
        query = query.filter(models.Payment.payment_status == upper_filter)

    total = query.count()
    items = query.order_by(desc(models.Payment.created_at)).offset(skip).limit(limit).all()

    return schemas.PaymentListResponse(total=total, items=items)


def get_payment_by_id(
    db: Session,
    payment_id: int,
    current_user: models.User,
) -> schemas.PaymentResponse:
    """Get details of a specific payment."""
    payment = db.query(models.Payment).filter(
        models.Payment.payment_id == payment_id
    ).first()

    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found.",
        )

    # Allow access if user is payer, payee, or admin
    is_admin = any(role.role.role_code == "ADMIN" for role in current_user.roles if role.role)
    if payment.payer_id != current_user.id and payment.payee_id != current_user.id and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to view this payment.",
        )

    return payment


def get_my_transactions(
    db: Session,
    current_user: models.User,
    skip: int = 0,
    limit: int = 100,
) -> schemas.TransactionListResponse:
    """List all settlement transactions where user is payer or receiver."""
    query = db.query(models.Transaction).filter(
        or_(
            models.Transaction.payer_id == current_user.id,
            models.Transaction.receiver_id == current_user.id,
        )
    )
    total = query.count()
    items = query.order_by(desc(models.Transaction.created_at)).offset(skip).limit(limit).all()

    return schemas.TransactionListResponse(total=total, items=items)


def generate_invoice(
    db: Session,
    data: schemas.InvoiceCreate,
    current_user: models.User,
) -> schemas.InvoiceResponse:
    """Generate a tax invoice for a completed payment."""
    payment = db.query(models.Payment).filter(
        models.Payment.payment_id == data.payment_id
    ).first()

    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found.")

    if payment.payment_status != PaymentStatus.SUCCESS.value:
        raise HTTPException(
            status_code=400,
            detail="Cannot generate invoice for an incomplete or failed payment.",
        )

    # Verify authorization
    if payment.payer_id != current_user.id and payment.payee_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this payment.")

    # Security: Prevent duplicate tax invoice generation for a single completed payment
    existing_inv = db.query(models.Invoice).filter(
        models.Invoice.payment_id == data.payment_id,
        models.Invoice.invoice_status != InvoiceStatus.CANCELLED.value
    ).first()
    if existing_inv:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="An active invoice already exists for this payment.")

    subtotal = Decimal("0.00")
    total_tax = Decimal("0.00")
    total_discount = Decimal("0.00")

    for item in data.items:
        line_base = (item.quantity * item.unit_price).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        line_after_disc = max(Decimal("0.00"), line_base - item.discount_amount)
        item_tax = ((line_after_disc * item.tax_percentage) / Decimal("100.00")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        
        subtotal += line_base
        total_discount += item.discount_amount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        total_tax += item_tax

    total_amt = (subtotal - total_discount) + total_tax
    inv_number = generate_invoice_number(db)
    now = datetime.now(timezone.utc)

    # VULN-05 Fix: Always derive customer_id and seller_id from the authoritative
    # Payment record — never trust client-supplied values, which could attribute
    # the invoice to arbitrary users (tax fraud / false billing).
    invoice = models.Invoice(
        invoice_number=inv_number,
        payment_id=data.payment_id,
        transaction_id=data.transaction_id,
        customer_id=payment.payer_id,   # derived from payment, not request body
        seller_id=payment.payee_id,     # derived from payment, not request body
        billing_address=data.billing_address,
        seller_gst_number=data.seller_gst_number,
        subtotal=subtotal,
        tax_amount=total_tax,
        discount_amount=total_discount,
        total_amount=total_amt,
        currency=DEFAULT_CURRENCY,
        payment_date=payment.payment_date or now,
        invoice_date=now,
        due_date=data.due_date,
        invoice_status=InvoiceStatus.GENERATED.value,
        notes=data.notes,
    )
    db.add(invoice)
    db.flush()

    for item in data.items:
        line_base = (item.quantity * item.unit_price).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        line_after_disc = max(Decimal("0.00"), line_base - item.discount_amount)
        item_tax = ((line_after_disc * item.tax_percentage) / Decimal("100.00")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        line_total = line_after_disc + item_tax

        inv_item = models.InvoiceItem(
            invoice_id=invoice.invoice_id,
            item_name=item.item_name,
            item_description=item.item_description,
            quantity=item.quantity,
            unit=item.unit,
            unit_price=item.unit_price,
            discount_amount=item.discount_amount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP),
            tax_percentage=item.tax_percentage,
            tax_amount=item_tax,
            line_total=line_total,
        )
        db.add(inv_item)

    db.commit()
    db.refresh(invoice)
    return invoice


def get_invoice_by_id(
    db: Session,
    invoice_id: int,
    current_user: models.User,
) -> schemas.InvoiceResponse:
    """Get invoice details including line items."""
    invoice = db.query(models.Invoice).filter(
        models.Invoice.invoice_id == invoice_id
    ).first()

    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found.")

    is_admin = any(role.role.role_code == "ADMIN" for role in current_user.roles if role.role)
    if invoice.customer_id != current_user.id and invoice.seller_id != current_user.id and not is_admin:
        raise HTTPException(status_code=403, detail="Not authorized to view this invoice.")

    return invoice


def request_refund(
    db: Session,
    data: schemas.RefundCreate,
    current_user: models.User,
) -> schemas.RefundResponse:
    """Request a refund for a successful payment."""
    payment = db.query(models.Payment).filter(
        models.Payment.payment_id == data.payment_id
    ).first()

    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found.")

    if payment.payment_status != PaymentStatus.SUCCESS.value:
        raise HTTPException(
            status_code=400,
            detail="Refunds can only be requested for successful payments.",
        )

    if payment.payer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the payer can request a refund for this payment.")

    # Security: Prevent cumulative refund exploitation (over-refunding via multiple requests)
    existing_refunds_total = db.query(func.sum(models.Refund.refund_amount)).filter(
        models.Refund.payment_id == payment.payment_id,
        models.Refund.refund_status.in_([RefundStatus.REQUESTED.value, RefundStatus.PROCESSING.value, RefundStatus.COMPLETED.value])
    ).scalar() or Decimal("0.00")

    if existing_refunds_total + data.refund_amount > payment.amount:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cumulative refund amount ({existing_refunds_total + data.refund_amount}) exceeds original payment amount ({payment.amount}).",
        )

    transaction = db.query(models.Transaction).filter(
        models.Transaction.payment_id == payment.payment_id
    ).first()

    if not transaction:
        raise HTTPException(status_code=400, detail="Associated transaction record missing.")

    now = datetime.now(timezone.utc)
    refund = models.Refund(
        payment_id=payment.payment_id,
        transaction_id=transaction.transaction_id,
        refund_amount=data.refund_amount,
        currency=DEFAULT_CURRENCY,
        refund_type=data.refund_type,
        refund_reason=data.refund_reason,
        refund_status=RefundStatus.REQUESTED.value,
        requested_at=now,
        remarks=f"Refund requested by user {current_user.id}",
    )
    db.add(refund)
    db.commit()
    db.refresh(refund)
    return refund


def get_my_refunds(
    db: Session,
    current_user: models.User,
    skip: int = 0,
    limit: int = 100,
) -> schemas.RefundListResponse:
    """List all refunds associated with payments involving the current user."""
    query = db.query(models.Refund).join(
        models.Payment, models.Refund.payment_id == models.Payment.payment_id
    ).filter(
        or_(
            models.Payment.payer_id == current_user.id,
            models.Payment.payee_id == current_user.id,
        )
    )

    total = query.count()
    items = query.order_by(desc(models.Refund.requested_at)).offset(skip).limit(limit).all()

    return schemas.RefundListResponse(total=total, items=items)


def handle_razorpay_webhook(
    db: Session,
    payload: dict,
    signature: str,
) -> dict:
    """
    Process incoming Razorpay webhook events.
    Verifies X-Razorpay-Signature header using constant-time HMAC SHA-256 comparison.
    """
    secret = settings.RAZORPAY_KEY_SECRET or "mock_secret"
    if settings.DEBUG and (not settings.RAZORPAY_KEY_SECRET or signature.startswith("mock_")):
        pass  # Allow mock webhook in debug mode
    elif settings.RAZORPAY_KEY_SECRET:
        if not signature:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing X-Razorpay-Signature header.")
        payload_body = json.dumps(payload, separators=(',', ':'))
        expected_sig = hmac.new(
            secret.encode(),
            payload_body.encode(),
            hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(expected_sig, signature):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid webhook signature.")
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Webhook signature verification failed.")

    event = payload.get("event")
    payload_data = payload.get("payload", {})

    if event == "payment.captured":
        pay_entity = payload_data.get("payment", {}).get("entity", {})
        rzp_order_id = pay_entity.get("order_id")
        rzp_pay_id = pay_entity.get("id")

        if rzp_order_id:
            payment = db.query(models.Payment).filter(
                models.Payment.gateway_order_id == rzp_order_id
            ).first()
            if payment and payment.payment_status != PaymentStatus.SUCCESS.value:
                _mark_payment_successful(db, payment, rzp_pay_id or "webhook_capture", datetime.now(timezone.utc))
                db.commit()

    elif event == "payment.failed":
        pay_entity = payload_data.get("payment", {}).get("entity", {})
        rzp_order_id = pay_entity.get("order_id")
        if rzp_order_id:
            payment = db.query(models.Payment).filter(
                models.Payment.gateway_order_id == rzp_order_id
            ).first()
            if payment and payment.payment_status == PaymentStatus.PENDING.value:
                payment.payment_status = PaymentStatus.FAILED.value
                db.commit()

    return {"status": "ok", "event": event}


def process_refund(
    db: Session,
    refund_id: int,
    data: schemas.RefundProcessRequest,
    current_user: models.User,
) -> schemas.RefundResponse:
    """
    Admin endpoint to approve or reject a refund request.
    On approval, optionally triggers Razorpay refund via API (or mock in dev mode).
    """
    # Only admins can process refunds
    is_admin = any(role.role.role_code == "ADMIN" for role in current_user.roles if role.role)
    if not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators can process refund requests.",
        )

    refund = db.query(models.Refund).filter(models.Refund.refund_id == refund_id).first()
    if not refund:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Refund not found.")

    if refund.refund_status not in (RefundStatus.REQUESTED.value, RefundStatus.APPROVED.value):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot process refund in status '{refund.refund_status}'. Only REQUESTED or APPROVED refunds can be processed.",
        )

    now = datetime.now(timezone.utc)

    if data.action == "REJECT":
        refund.refund_status = RefundStatus.REJECTED.value
        refund.approved_by = current_user.id
        refund.remarks = data.remarks or f"Rejected by admin {current_user.id}"
        db.commit()
        db.refresh(refund)
        return refund

    # Action is APPROVE — mark as approved, then attempt gateway refund
    refund.refund_status = RefundStatus.APPROVED.value
    refund.approved_by = current_user.id

    # Attempt Razorpay gateway refund
    payment = db.query(models.Payment).filter(
        models.Payment.payment_id == refund.payment_id
    ).first()

    client = _get_razorpay_client()
    if client and not settings.DEBUG and payment and payment.gateway_transaction_id:
        try:
            refund_amount_paise = int(refund.refund_amount * 100)
            rzp_refund = client.payment.refund(payment.gateway_transaction_id, {
                "amount": refund_amount_paise,
                "notes": {
                    "refund_id": str(refund.refund_id),
                    "reason": refund.refund_reason,
                },
            })
            refund.gateway_refund_id = rzp_refund.get("id")
            refund.refund_status = RefundStatus.COMPLETED.value
            refund.refund_date = now
        except Exception as e:
            logger.error("Razorpay refund failed: %s", e)
            refund.refund_status = RefundStatus.FAILED.value
            refund.remarks = "Gateway refund failed"
            db.commit()
            db.refresh(refund)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Payment gateway refund error. Please contact support.",
            )
    else:
        # Mock/dev mode: auto-complete the refund
        refund.refund_status = RefundStatus.COMPLETED.value
        refund.refund_date = now
        refund.gateway_refund_id = f"rfnd_mock_{refund.refund_id}"
        if settings.DEBUG:
            print(f"[DEV] Mock refund completed: refund_id={refund.refund_id}, amount={refund.refund_amount}")

    refund.remarks = data.remarks or f"Approved and processed by admin {current_user.id}"

    # If total refunded equals payment amount, mark payment as REFUNDED
    if payment:
        total_completed = db.query(func.sum(models.Refund.refund_amount)).filter(
            models.Refund.payment_id == payment.payment_id,
            models.Refund.refund_status == RefundStatus.COMPLETED.value,
        ).scalar() or Decimal("0.00")

        # Include current refund amount since we just set it to COMPLETED
        if total_completed >= payment.amount:
            payment.payment_status = PaymentStatus.REFUNDED.value

    db.commit()
    db.refresh(refund)
    return refund


def get_payment_summary(
    db: Session,
    current_user: models.User,
) -> schemas.PaymentSummaryResponse:
    """Get aggregated payment statistics for the current user."""
    # Payments made by the user (as payer)
    paid_query = db.query(models.Payment).filter(
        models.Payment.payer_id == current_user.id,
        models.Payment.payment_status == PaymentStatus.SUCCESS.value,
    )
    total_paid = paid_query.with_entities(func.sum(models.Payment.amount)).scalar() or Decimal("0.00")
    paid_count = paid_query.count()

    # Payments received by the user (as payee)
    received_query = db.query(models.Payment).filter(
        models.Payment.payee_id == current_user.id,
        models.Payment.payment_status == PaymentStatus.SUCCESS.value,
    )
    total_received = received_query.with_entities(func.sum(models.Payment.amount)).scalar() or Decimal("0.00")
    received_count = received_query.count()

    # Pending payments (as payer)
    pending_count = db.query(models.Payment).filter(
        models.Payment.payer_id == current_user.id,
        models.Payment.payment_status == PaymentStatus.PENDING.value,
    ).count()
    pending_amount = db.query(func.sum(models.Payment.amount)).filter(
        models.Payment.payer_id == current_user.id,
        models.Payment.payment_status == PaymentStatus.PENDING.value,
    ).scalar() or Decimal("0.00")

    # Total refunded (refunds completed for payments where user is payer)
    total_refunded = db.query(func.sum(models.Refund.refund_amount)).join(
        models.Payment, models.Refund.payment_id == models.Payment.payment_id
    ).filter(
        models.Payment.payer_id == current_user.id,
        models.Refund.refund_status == RefundStatus.COMPLETED.value,
    ).scalar() or Decimal("0.00")

    # Platform commission earned (for payees — from transactions)
    total_commission = db.query(func.sum(models.Transaction.platform_commission)).filter(
        models.Transaction.receiver_id == current_user.id,
        models.Transaction.transaction_status == TransactionStatus.SETTLED.value,
    ).scalar() or Decimal("0.00")

    net_received = db.query(func.sum(models.Transaction.net_amount)).filter(
        models.Transaction.receiver_id == current_user.id,
        models.Transaction.transaction_status == TransactionStatus.SETTLED.value,
    ).scalar() or Decimal("0.00")

    return schemas.PaymentSummaryResponse(
        total_paid=total_paid,
        total_received=total_received,
        total_refunded=total_refunded,
        pending_amount=pending_amount,
        net_received=net_received,
        total_commission_deducted=total_commission,
        paid_count=paid_count,
        received_count=received_count,
        pending_count=pending_count,
    )


def get_my_invoices(
    db: Session,
    current_user: models.User,
    skip: int = 0,
    limit: int = 100,
) -> schemas.InvoiceListResponse:
    """List all invoices where the current user is either the customer or the seller."""
    query = db.query(models.Invoice).filter(
        or_(
            models.Invoice.customer_id == current_user.id,
            models.Invoice.seller_id == current_user.id,
        )
    )

    total = query.count()
    items = query.order_by(desc(models.Invoice.invoice_date)).offset(skip).limit(limit).all()

    return schemas.InvoiceListResponse(total=total, items=items)
