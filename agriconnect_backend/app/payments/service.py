"""
Business logic and Razorpay service integration for the Payments module.
Handles payment creation, signature verification, invoice generation, refunds, and webhooks.
"""
import hmac
import hashlib
import json
import uuid
import random
import string
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from typing import Optional, List, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, desc, func
from fastapi import HTTPException, status

from app.core.config import settings
from app.models import models
from app.payments import schemas, constants
from app.payments.constants import (
    ReferenceType,
    PaymentStatus,
    TransactionStatus,
    InvoiceStatus,
    RefundStatus,
    DEFAULT_CURRENCY,
    PLATFORM_COMMISSION_PERCENTAGE,
)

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

    # Security: Validate amount and ownership against reference entity if it exists
    if data.reference_type == ReferenceType.EQUIPMENT_BOOKING.value:
        booking = db.query(models.Booking).filter(models.Booking.id == str(data.reference_id)).first()
        if booking:
            if booking.equipment and booking.equipment.owner_id != data.payee_id:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payee does not match equipment owner.")
            if Decimal(str(booking.booked_price + (booking.operator_charge or 0))) != data.amount:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payment amount does not match booking total price.")
        elif not settings.DEBUG:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reference booking entity not found.")
    elif data.reference_type in (ReferenceType.MARKETPLACE_ORDER.value, "PRODUCT_ORDER"):
        order = db.query(models.Order).filter(models.Order.order_id == data.reference_id).first()
        if order:
            if order.seller_id != data.payee_id:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payee does not match order seller.")
            if Decimal(str(order.total_amount)) != data.amount:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payment amount does not match order total amount.")
        elif not settings.DEBUG:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reference order entity not found.")
    elif data.reference_type == ReferenceType.CROP_TRANSACTION.value:
        crop_tx = db.query(models.CropTransaction).filter(models.CropTransaction.transaction_id == data.reference_id).first()
        if crop_tx:
            if crop_tx.listing and crop_tx.listing.seller_id != data.payee_id:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payee does not match listing seller.")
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
                    "reference_type": data.reference_type,
                    "reference_id": str(data.reference_id),
                }
            })
            rzp_order_id = rzp_order["id"]
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Razorpay gateway error: {str(e)}",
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
        reference_type=data.reference_type,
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
        query = query.filter(models.Payment.payment_status == status_filter.upper())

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

    invoice = models.Invoice(
        invoice_number=inv_number,
        payment_id=data.payment_id,
        transaction_id=data.transaction_id,
        customer_id=data.customer_id,
        seller_id=data.seller_id,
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
