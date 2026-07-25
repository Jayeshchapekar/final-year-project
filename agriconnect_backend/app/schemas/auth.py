from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional
import re


class RegisterRequest(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: str
    password: str
    gender: str                    # MALE | FEMALE | OTHER
    role_code: str                 # FARMER | EQUIPMENT_OWNER | PRODUCT_SELLER | DRIVER

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v):
        if not re.match(r"^\+?[0-9]{10,15}$", v):
            raise ValueError("Enter a valid phone number (10-15 digits)")
        return v

    @field_validator("password")
    @classmethod
    def validate_password(cls, v):
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v

    @field_validator("gender")
    @classmethod
    def validate_gender(cls, v):
        if v not in ("MALE", "FEMALE", "OTHER"):
            raise ValueError("Gender must be MALE, FEMALE, or OTHER")
        return v


class SendOTPRequest(BaseModel):
    phone: str


class VerifyOTPRequest(BaseModel):
    phone: str
    otp: str


class LoginRequest(BaseModel):
    phone: str
    otp: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    first_name: str
    last_name: str
    roles: list[str]


class UserProfileResponse(BaseModel):
    id: str
    first_name: str
    last_name: str
    email: str
    phone: str
    profile_image_url: Optional[str]
    gender: str
    is_verified: bool
    verification_status: str
    village: Optional[str]
    district: Optional[str]
    state: Optional[str]
    roles: list[str]

    class Config:
        from_attributes = True
