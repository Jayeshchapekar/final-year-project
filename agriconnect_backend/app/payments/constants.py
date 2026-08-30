"""
Constants and Enums for the Payments module.
Matches the database schema and enum definitions in models.py.
"""
from enum import Enum


class ReferenceType(str, Enum):
    EQUIPMENT_BOOKING = "EQUIPMENT_BOOKING"
    MARKETPLACE_ORDER = "MARKETPLACE_ORDER"
    CROP_TRANSACTION = "CROP_TRANSACTION"
    SERVICE_BOOKING = "SERVICE_BOOKING"


class PaymentPurpose(str, Enum):
    FULL_PAYMENT = "FULL_PAYMENT"
    ADVANCE_PAYMENT = "ADVANCE_PAYMENT"
    BALANCE_PAYMENT = "BALANCE_PAYMENT"
    SECURITY_DEPOSIT = "SECURITY_DEPOSIT"
    PLATFORM_COMMISSION = "PLATFORM_COMMISSION"
    REFUND = "REFUND"


class PaymentMethod(str, Enum):
    UPI = "UPI"
    CARD = "CARD"
    NET_BANKING = "NET_BANKING"
    BANK_TRANSFER = "BANK_TRANSFER"
    CASH = "CASH"
    WALLET = "WALLET"


class PaymentStatus(str, Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    SUCCESS = "SUCCESS"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"
    REFUNDED = "REFUNDED"


class TransactionStatus(str, Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    SETTLED = "SETTLED"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"


class InvoiceStatus(str, Enum):
    GENERATED = "GENERATED"
    SENT = "SENT"
    PAID = "PAID"
    CANCELLED = "CANCELLED"


class RefundType(str, Enum):
    FULL = "FULL"
    PARTIAL = "PARTIAL"


class RefundStatus(str, Enum):
    REQUESTED = "REQUESTED"
    APPROVED = "APPROVED"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    REJECTED = "REJECTED"
    FAILED = "FAILED"


DEFAULT_CURRENCY = "INR"
PLATFORM_COMMISSION_PERCENTAGE = 5.0  # Default 5% platform fee
