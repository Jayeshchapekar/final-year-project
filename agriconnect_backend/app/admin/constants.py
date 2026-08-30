"""
Constants and Enums for the Admin Control Panel & Dispute Resolution module.
Matches database schema definitions in models.py.
"""
from enum import Enum


class DisputeStatus(str, Enum):
    OPEN = "OPEN"
    IN_REVIEW = "IN_REVIEW"
    RESOLVED = "RESOLVED"
    CLOSED = "CLOSED"


class DisputeType(str, Enum):
    BOOKING = "BOOKING"
    ORDER = "ORDER"
    PAYMENT = "PAYMENT"
    CROP = "CROP"


class DisputePriority(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


class ResolutionType(str, Enum):
    REFUND = "REFUND"
    NO_ACTION = "NO_ACTION"
    WARNING = "WARNING"
    BAN = "BAN"


class UserVerificationStatus(str, Enum):
    PENDING = "pending"
    VERIFIED = "verified"
    REJECTED = "rejected"
