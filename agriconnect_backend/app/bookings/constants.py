"""
Constants and State Machine rules for the Bookings module.
Matches the database schema and enum definitions.
"""
from enum import Enum


class BookingStatus(str, Enum):
    PENDING = "PENDING"
    CONFIRMED = "CONFIRMED"
    ACCEPTED = "ACCEPTED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"
    REJECTED = "REJECTED"
    NO_SHOW = "NO_SHOW"


class ChangedByRole(str, Enum):
    USER = "USER"
    OWNER = "OWNER"
    ADMIN = "ADMIN"
    SYSTEM = "SYSTEM"


class ReasonCode(str, Enum):
    OWNER_UNAVAILABLE = "OWNER_UNAVAILABLE"
    USER_CANCELLED = "USER_CANCELLED"
    ADMIN_ACTION = "ADMIN_ACTION"
    COMPLETED = "COMPLETED"
    WEATHER = "WEATHER"
    EQUIPMENT_BREAKDOWN = "EQUIPMENT_BREAKDOWN"
    PAYMENT_FAILED = "PAYMENT_FAILED"
    OTHER = "OTHER"


# State machine: mapping of current status to allowed target statuses
VALID_TRANSITIONS = {
    BookingStatus.PENDING.value: [
        BookingStatus.CONFIRMED.value,
        BookingStatus.ACCEPTED.value,
        BookingStatus.REJECTED.value,
        BookingStatus.CANCELLED.value,
    ],
    BookingStatus.CONFIRMED.value: [
        BookingStatus.IN_PROGRESS.value,
        BookingStatus.CANCELLED.value,
        BookingStatus.NO_SHOW.value,
    ],
    BookingStatus.ACCEPTED.value: [
        BookingStatus.IN_PROGRESS.value,
        BookingStatus.CANCELLED.value,
        BookingStatus.NO_SHOW.value,
    ],
    BookingStatus.IN_PROGRESS.value: [
        BookingStatus.COMPLETED.value,
        BookingStatus.CANCELLED.value,
    ],
    BookingStatus.COMPLETED.value: [],
    BookingStatus.CANCELLED.value: [],
    BookingStatus.REJECTED.value: [],
    BookingStatus.NO_SHOW.value: [],
}
