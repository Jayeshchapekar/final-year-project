"""
Constants and Enums for the Real-Time WebSocket Chat module.
Matches database schema definitions in models.py.
"""
from enum import Enum


class ConversationType(str, Enum):
    DIRECT = "DIRECT"
    GROUP = "GROUP"


class MessageType(str, Enum):
    TEXT = "TEXT"
    IMAGE = "IMAGE"
    DOCUMENT = "DOCUMENT"
    SYSTEM = "SYSTEM"


class ParticipantRole(str, Enum):
    MEMBER = "MEMBER"
    ADMIN = "ADMIN"


class AttachmentType(str, Enum):
    IMAGE = "IMAGE"
    DOCUMENT = "DOCUMENT"
    VIDEO = "VIDEO"


class AttachmentStatus(str, Enum):
    UPLOADING = "UPLOADING"
    READY = "READY"
    FAILED = "FAILED"
