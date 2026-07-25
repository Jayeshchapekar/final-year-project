"""
Auth routes:
  POST /auth/register      → create account
  POST /auth/send-otp      → send OTP to phone
  POST /auth/verify-otp    → verify OTP (returns JWT)
  POST /auth/login         → send OTP for login
  GET  /auth/me            → current user profile
"""
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import User, Role, UserRole
from app.schemas.auth import (
    RegisterRequest, SendOTPRequest, VerifyOTPRequest,
    LoginRequest, TokenResponse, UserProfileResponse,
)
from app.utils.auth import (
    hash_password, create_access_token, get_current_user, get_user_roles,
    generate_otp,
)
from app.utils.otp import store_otp, verify_otp, send_otp_sms

router = APIRouter(prefix="/auth", tags=["Authentication"])


# ── register ──────────────────────────────────────────────────────────────────

@router.post("/register", status_code=201)
async def register(data: RegisterRequest, db: Session = Depends(get_db)):
    # Check duplicates
    if db.query(User).filter(User.phone == data.phone).first():
        raise HTTPException(400, "Phone number already registered")
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(400, "Email already registered")

    # Validate role
    role = db.query(Role).filter(Role.role_code == data.role_code, Role.is_active == True).first()
    if not role:
        raise HTTPException(400, f"Invalid role: {data.role_code}. Valid roles: FARMER, EQUIPMENT_OWNER, PRODUCT_SELLER, DRIVER")

    # Create user
    user = User(
        id=str(uuid.uuid4()),
        first_name=data.first_name,
        last_name=data.last_name,
        email=data.email,
        phone=data.phone,
        password_hash=hash_password(data.password),
        gender=data.gender,
    )
    db.add(user)
    db.flush()   # get user.id before committing

    # Assign role
    user_role = UserRole(id=str(uuid.uuid4()), user_id=user.id, role_id=role.id)
    db.add(user_role)
    db.commit()

    # Send OTP for phone verification
    otp = generate_otp()
    store_otp(data.phone, otp)
    await send_otp_sms(data.phone, otp)

    return {
        "message": "Registration successful. OTP sent to your phone.",
        "user_id": user.id,
    }


# ── send OTP (for login or re-verification) ───────────────────────────────────

@router.post("/send-otp")
async def send_otp(data: SendOTPRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == data.phone, User.is_active == True).first()
    if not user:
        raise HTTPException(404, "No active account found with this phone number")

    otp = generate_otp()
    store_otp(data.phone, otp)
    sent = await send_otp_sms(data.phone, otp)

    if not sent:
        raise HTTPException(500, "Failed to send OTP. Please try again.")

    return {"message": "OTP sent successfully"}


# ── verify OTP (after registration) ──────────────────────────────────────────

@router.post("/verify-otp")
def verify_otp_endpoint(data: VerifyOTPRequest, db: Session = Depends(get_db)):
    if not verify_otp(data.phone, data.otp):
        raise HTTPException(400, "Invalid or expired OTP")

    user = db.query(User).filter(User.phone == data.phone).first()
    if not user:
        raise HTTPException(404, "User not found")

    user.is_verified = True
    user.verification_status = "verified"
    db.commit()

    return {"message": "Phone verified successfully. You can now log in."}


# ── login (phone + OTP) ───────────────────────────────────────────────────────

@router.post("/login", response_model=TokenResponse)
async def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == data.phone, User.is_active == True).first()
    if not user:
        raise HTTPException(404, "No active account found with this phone number")

    if not verify_otp(data.phone, data.otp):
        raise HTTPException(400, "Invalid or expired OTP")

    roles = get_user_roles(user, db)
    token = create_access_token({"sub": user.id, "roles": roles})

    return TokenResponse(
        access_token=token,
        user_id=user.id,
        first_name=user.first_name,
        last_name=user.last_name,
        roles=roles,
    )


# ── get current user profile ──────────────────────────────────────────────────

@router.get("/me", response_model=UserProfileResponse)
def get_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    roles = get_user_roles(current_user, db)
    return UserProfileResponse(
        id=current_user.id,
        first_name=current_user.first_name,
        last_name=current_user.last_name,
        email=current_user.email,
        phone=current_user.phone,
        profile_image_url=current_user.profile_image_url,
        gender=current_user.gender,
        is_verified=current_user.is_verified,
        verification_status=current_user.verification_status,
        village=current_user.village,
        district=current_user.district,
        state=current_user.state,
        roles=roles,
    )
