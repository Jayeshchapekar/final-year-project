from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional
import re


def _clean_phone(v: str) -> str:
    cleaned = v.strip().replace(" ", "").replace("-", "")
    if not re.match(r"^\+?[0-9]{10,15}$", cleaned):
        raise ValueError("Enter a valid phone number (10-15 digits)")
    return cleaned


def _check_password(v: str) -> str:
    if len(v) < 6:
        raise ValueError("Password must be at least 6 characters")
    return v


# ── registration ──────────────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: str
    password: str
    gender: str                    # MALE | FEMALE | OTHER
    role_code: str                 # FARMER | EQUIPMENT_OWNER | PRODUCT_SELLER | DRIVER
    website: Optional[str] = None  # Honeypot field for bot/spam protection

    @field_validator("first_name", "last_name")
    @classmethod
    def validate_names(cls, v: str):
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Name cannot be blank")
        if len(cleaned) > 60:
            raise ValueError("Name must not exceed 60 characters")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str):
        return _clean_phone(v)

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str):
        return _check_password(v)

    @field_validator("gender")
    @classmethod
    def validate_gender(cls, v: str):
        if v not in ("MALE", "FEMALE", "OTHER"):
            raise ValueError("Gender must be MALE, FEMALE, or OTHER")
        return v


# ── Google OAuth ──────────────────────────────────────────────────────────────

class GoogleLoginRequest(BaseModel):
    credential: str
    role_code: Optional[str] = "FARMER"


# ── OTP ───────────────────────────────────────────────────────────────────────

class SendOTPRequest(BaseModel):
    phone: str

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str):
        return _clean_phone(v)


class VerifyOTPRequest(BaseModel):
    phone: str
    otp: str

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str):
        return _clean_phone(v)


# ── login ─────────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    """OTP-based login."""
    phone: str
    otp: str

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str):
        return _clean_phone(v)


class PasswordLoginRequest(BaseModel):
    """Password-based login."""
    phone: str
    password: str

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str):
        return _clean_phone(v)


# ── tokens ────────────────────────────────────────────────────────────────────

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user_id: str
    first_name: str
    last_name: str
    roles: list[str]


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class RefreshTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ── profile ───────────────────────────────────────────────────────────────────

class UserProfileResponse(BaseModel):
    id: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    profile_image_url: Optional[str]
    google_id: Optional[str] = None
    gender: str
    is_verified: bool
    verification_status: str
    date_of_birth: Optional[str]
    preferred_language: Optional[str]
    village: Optional[str]
    taluka: Optional[str]
    district: Optional[str]
    state: Optional[str]
    pincode: Optional[str]
    roles: list[str]

    class Config:
        from_attributes = True


class UpdateProfileRequest(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    date_of_birth: Optional[str] = None
    preferred_language: Optional[str] = None
    village: Optional[str] = None
    taluka: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None

    @field_validator("preferred_language")
    @classmethod
    def validate_language(cls, v):
        if v is not None and v not in ("en", "hi", "mr"):
            raise ValueError("Language must be en, hi, or mr")
        return v

    @field_validator("pincode")
    @classmethod
    def validate_pincode(cls, v):
        if v is not None and not re.match(r"^[0-9]{6}$", v):
            raise ValueError("Pincode must be 6 digits")
        return v


# ── password management ───────────────────────────────────────────────────────

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def validate_password(cls, v: str):
        return _check_password(v)


class ForgotPasswordRequest(BaseModel):
    phone: str

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str):
        return _clean_phone(v)


class ResetPasswordRequest(BaseModel):
    phone: str
    otp: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def validate_password(cls, v: str):
        return _check_password(v)


# ── generic responses ─────────────────────────────────────────────────────────

class MessageResponse(BaseModel):
    message: str
