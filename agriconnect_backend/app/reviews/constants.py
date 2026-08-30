"""
Constants and Enums for the Ratings, Reviews & Notifications module.
Matches database schema definitions in models.py.
"""
from enum import Enum


class ReviewType(str, Enum):
    PRODUCT = "PRODUCT"
    EQUIPMENT = "EQUIPMENT"
    SELLER = "SELLER"
    CROP = "CROP"


class ReviewStatus(str, Enum):
    ACTIVE = "ACTIVE"
    HIDDEN = "HIDDEN"
    REPORTED = "REPORTED"


class ReplyStatus(str, Enum):
    ACTIVE = "ACTIVE"
    HIDDEN = "HIDDEN"
    DELETED = "DELETED"


class NotificationType(str, Enum):
    INFO = "INFO"
    WARNING = "WARNING"
    SUCCESS = "SUCCESS"
    ERROR = "ERROR"


class NotificationPriority(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


class NotificationReferenceType(str, Enum):
    BOOKING = "BOOKING"
    ORDER = "ORDER"
    PAYMENT = "PAYMENT"
    CROP = "CROP"
    CHAT = "CHAT"
    SYSTEM = "SYSTEM"
