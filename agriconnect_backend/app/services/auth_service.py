"""
Auth service — business logic for authentication.
Keeps API routes thin and testable.
"""
import uuid
from datetime import date

from fastapi import HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.models.models import User, Role, UserRole
from app.utils.auth import (
    hash_password, verify_password,
    create_access_token, create_refresh_token,
    decode_token, blacklist_token,
    generate_otp, get_user_roles,
)
from app.utils.otp import store_otp, verify_otp, check_otp_rate_limit, send_otp_sms
from app.utils.cloudinary_helper import upload_image
from app.schemas.auth import (
    RegisterRequest, UpdateProfileRequest,
    ChangePasswordRequest, ResetPasswordRequest,
    TokenResponse,
)


# ── register ──────────────────────────────────────────────────────────────────

async def register_user(data: RegisterRequest, db: Session) -> dict:
    """Create a new user account and send OTP for verification."""
    # Check duplicates
    if db.query(User).filter(User.phone == data.phone).first():
        raise HTTPException(400, "Phone number already registered")
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(400, "Email already registered")

    # Validate role
    role = db.query(Role).filter(Role.role_code == data.role_code, Role.is_active == True).first()
    if not role:
        raise HTTPException(
            400,
            f"Invalid role: {data.role_code}. Valid roles: FARMER, EQUIPMENT_OWNER, PRODUCT_SELLER, DRIVER"
        )

    # Create user
    user = User(
        id=str(uuid.uuid4()),
        first_name=data.first_name.strip(),
        last_name=data.last_name.strip(),
        email=data.email.lower().strip(),
        phone=data.phone.strip(),
        password_hash=hash_password(data.password),
        gender=data.gender,
    )
    db.add(user)
    db.flush()

    # Assign role
    user_role = UserRole(id=str(uuid.uuid4()), user_id=user.id, role_id=role.id)
    db.add(user_role)
    db.commit()

    # Send OTP for phone verification
    if check_otp_rate_limit(data.phone, db):
        raise HTTPException(429, "Too many OTP requests. Please try again later.")

    otp = generate_otp()
    store_otp(data.phone, otp, "REGISTER", db)
    await send_otp_sms(data.phone, otp)

    return {
        "message": "Registration successful. OTP sent to your phone.",
        "user_id": user.id,
    }


# ── OTP login ─────────────────────────────────────────────────────────────────

def login_with_otp(phone: str, otp: str, db: Session) -> TokenResponse:
    """Authenticate user with phone + OTP, return tokens."""
    user = db.query(User).filter(User.phone == phone, User.is_active == True).first()
    if not user:
        raise HTTPException(404, "No active account found with this phone number")

    if not verify_otp(phone, otp, db):
        raise HTTPException(400, "Invalid or expired OTP")

    roles = get_user_roles(user, db)
    access_token = create_access_token({"sub": user.id, "roles": roles})
    refresh_token = create_refresh_token({"sub": user.id})

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user_id=user.id,
        first_name=user.first_name,
        last_name=user.last_name,
        roles=roles,
    )


# ── password login ────────────────────────────────────────────────────────────

def login_with_password(phone: str, password: str, db: Session) -> TokenResponse:
    """Authenticate user with phone + password, return tokens."""
    user = db.query(User).filter(User.phone == phone, User.is_active == True).first()
    if not user:
        raise HTTPException(404, "No active account found with this phone number")

    if not verify_password(password, user.password_hash):
        raise HTTPException(401, "Invalid password")

    if not user.is_verified:
        raise HTTPException(403, "Phone number not verified. Please verify your phone first.")

    roles = get_user_roles(user, db)
    access_token = create_access_token({"sub": user.id, "roles": roles})
    refresh_token = create_refresh_token({"sub": user.id})

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user_id=user.id,
        first_name=user.first_name,
        last_name=user.last_name,
        roles=roles,
    )


# ── refresh token ─────────────────────────────────────────────────────────────

def refresh_access_token(refresh_token_str: str, db: Session) -> dict:
    """Validate refresh token and issue a new access token."""
    payload = decode_token(refresh_token_str)

    if payload.get("type") != "refresh":
        raise HTTPException(400, "Invalid token type. Expected refresh token.")

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(401, "Invalid token payload")

    user = db.query(User).filter(User.id == user_id, User.is_active == True).first()
    if not user:
        raise HTTPException(401, "User not found or inactive")

    roles = get_user_roles(user, db)
    new_access_token = create_access_token({"sub": user.id, "roles": roles})

    return {"access_token": new_access_token, "token_type": "bearer"}


# ── logout ────────────────────────────────────────────────────────────────────

def logout_user(token: str, user_id: str, db: Session) -> None:
    """Blacklist the current access token."""
    blacklist_token(token, user_id, db)


# ── profile update ────────────────────────────────────────────────────────────

def update_user_profile(user: User, data: UpdateProfileRequest, db: Session) -> User:
    """Update user profile fields. Only updates fields that are provided."""
    update_data = data.model_dump(exclude_unset=True)

    # Check email uniqueness if email is being changed
    if "email" in update_data and update_data["email"] != user.email:
        existing = db.query(User).filter(User.email == update_data["email"]).first()
        if existing:
            raise HTTPException(400, "Email already in use by another account")

    # Handle date_of_birth conversion
    if "date_of_birth" in update_data and update_data["date_of_birth"]:
        try:
            update_data["date_of_birth"] = date.fromisoformat(update_data["date_of_birth"])
        except ValueError:
            raise HTTPException(400, "Invalid date format. Use YYYY-MM-DD")

    for field, value in update_data.items():
        setattr(user, field, value)

    db.commit()
    db.refresh(user)
    return user


async def update_profile_image(user: User, file: UploadFile, db: Session) -> str:
    """Upload and update user's profile image."""
    image_url = await upload_image(file, folder="agriconnect/profiles")
    user.profile_image_url = image_url
    db.commit()
    db.refresh(user)
    return image_url


# ── password management ───────────────────────────────────────────────────────

def change_user_password(user: User, data: ChangePasswordRequest, db: Session) -> None:
    """Change password — requires current password verification."""
    if not verify_password(data.current_password, user.password_hash):
        raise HTTPException(400, "Current password is incorrect")

    if data.current_password == data.new_password:
        raise HTTPException(400, "New password must be different from current password")

    user.password_hash = hash_password(data.new_password)
    db.commit()


async def forgot_password(phone: str, db: Session) -> str:
    """Send OTP for password reset. Returns OTP for DEBUG logging."""
    user = db.query(User).filter(User.phone == phone, User.is_active == True).first()
    if not user:
        raise HTTPException(404, "No active account found with this phone number")

    if check_otp_rate_limit(phone, db):
        raise HTTPException(429, "Too many OTP requests. Please try again later.")

    otp = generate_otp()
    store_otp(phone, otp, "RESET_PASSWORD", db)
    await send_otp_sms(phone, otp)
    return otp


def reset_password(data: ResetPasswordRequest, db: Session) -> None:
    """Reset password using OTP verification."""
    if not verify_otp(data.phone, data.otp, db):
        raise HTTPException(400, "Invalid or expired OTP")

    user = db.query(User).filter(User.phone == data.phone, User.is_active == True).first()
    if not user:
        raise HTTPException(404, "User not found")

    user.password_hash = hash_password(data.new_password)
    db.commit()
