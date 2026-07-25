"""
Auth routes — complete authentication module.

  POST /auth/register          → create account + send OTP
  POST /auth/send-otp          → send OTP to phone
  POST /auth/verify-otp        → verify OTP (marks phone as verified)
  POST /auth/login             → login with phone + OTP → get JWT
  POST /auth/login/password    → login with phone + password → get JWT
  POST /auth/refresh           → refresh access token
  POST /auth/logout            → blacklist current token
  GET  /auth/me                → current user profile
  PUT  /auth/profile           → update profile info
  POST /auth/profile/image     → upload profile image
  PUT  /auth/change-password   → change password (requires current)
  POST /auth/forgot-password   → send OTP for password reset
  POST /auth/reset-password    → reset password with OTP
"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import User
from app.schemas.auth import (
    RegisterRequest, SendOTPRequest, VerifyOTPRequest,
    LoginRequest, PasswordLoginRequest,
    TokenResponse, RefreshTokenRequest, RefreshTokenResponse,
    UserProfileResponse, UpdateProfileRequest,
    ChangePasswordRequest, ForgotPasswordRequest, ResetPasswordRequest,
    MessageResponse,
)
from app.utils.auth import (
    get_current_user, get_user_roles, generate_otp,
)
from app.utils.otp import store_otp, verify_otp, check_otp_rate_limit, send_otp_sms
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Authentication"])
bearer_scheme = HTTPBearer()


# ── register ──────────────────────────────────────────────────────────────────

@router.post("/register", status_code=201, response_model=MessageResponse)
async def register(data: RegisterRequest, db: Session = Depends(get_db)):
    """Create a new account and send OTP for phone verification."""
    result = await auth_service.register_user(data, db)
    return result


# ── send OTP (for login or re-verification) ───────────────────────────────────

@router.post("/send-otp", response_model=MessageResponse)
async def send_otp(data: SendOTPRequest, db: Session = Depends(get_db)):
    """Send OTP to phone number. Rate limited to 5 per hour."""
    user = db.query(User).filter(User.phone == data.phone, User.is_active == True).first()
    if not user:
        raise HTTPException(404, "No active account found with this phone number")

    if check_otp_rate_limit(data.phone, db):
        raise HTTPException(429, "Too many OTP requests. Please try again later.")

    otp = generate_otp()
    store_otp(data.phone, otp, "LOGIN", db)
    sent = await send_otp_sms(data.phone, otp)

    if not sent:
        raise HTTPException(500, "Failed to send OTP. Please try again.")

    return {"message": "OTP sent successfully"}


# ── verify OTP (after registration) ──────────────────────────────────────────

@router.post("/verify-otp", response_model=MessageResponse)
def verify_otp_endpoint(data: VerifyOTPRequest, db: Session = Depends(get_db)):
    """Verify OTP to confirm phone number ownership."""
    if not verify_otp(data.phone, data.otp, db):
        raise HTTPException(400, "Invalid or expired OTP")

    user = db.query(User).filter(User.phone == data.phone).first()
    if not user:
        raise HTTPException(404, "User not found")

    user.is_verified = True
    user.verification_status = "verified"
    db.commit()

    return {"message": "Phone verified successfully. You can now log in."}


# ── login with OTP ────────────────────────────────────────────────────────────

@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    """Login with phone + OTP. Returns access and refresh tokens."""
    return auth_service.login_with_otp(data.phone, data.otp, db)


# ── login with password ───────────────────────────────────────────────────────

@router.post("/login/password", response_model=TokenResponse)
def login_password(data: PasswordLoginRequest, db: Session = Depends(get_db)):
    """Login with phone + password. Requires verified phone number."""
    return auth_service.login_with_password(data.phone, data.password, db)


# ── refresh token ─────────────────────────────────────────────────────────────

@router.post("/refresh", response_model=RefreshTokenResponse)
def refresh_token(data: RefreshTokenRequest, db: Session = Depends(get_db)):
    """Get a new access token using a refresh token."""
    return auth_service.refresh_access_token(data.refresh_token, db)


# ── logout ────────────────────────────────────────────────────────────────────

@router.post("/logout", response_model=MessageResponse)
def logout(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Logout by blacklisting the current access token."""
    auth_service.logout_user(credentials.credentials, current_user.id, db)
    return {"message": "Logged out successfully"}


# ── get current user profile ──────────────────────────────────────────────────

@router.get("/me", response_model=UserProfileResponse)
def get_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get the profile of the currently authenticated user."""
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
        date_of_birth=str(current_user.date_of_birth) if current_user.date_of_birth else None,
        preferred_language=current_user.preferred_language,
        village=current_user.village,
        taluka=current_user.taluka,
        district=current_user.district,
        state=current_user.state,
        pincode=current_user.pincode,
        roles=roles,
    )


# ── update profile ────────────────────────────────────────────────────────────

@router.put("/profile", response_model=UserProfileResponse)
def update_profile(
    data: UpdateProfileRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update profile info (name, email, address, language, etc.)."""
    updated_user = auth_service.update_user_profile(current_user, data, db)
    roles = get_user_roles(updated_user, db)
    return UserProfileResponse(
        id=updated_user.id,
        first_name=updated_user.first_name,
        last_name=updated_user.last_name,
        email=updated_user.email,
        phone=updated_user.phone,
        profile_image_url=updated_user.profile_image_url,
        gender=updated_user.gender,
        is_verified=updated_user.is_verified,
        verification_status=updated_user.verification_status,
        date_of_birth=str(updated_user.date_of_birth) if updated_user.date_of_birth else None,
        preferred_language=updated_user.preferred_language,
        village=updated_user.village,
        taluka=updated_user.taluka,
        district=updated_user.district,
        state=updated_user.state,
        pincode=updated_user.pincode,
        roles=roles,
    )


# ── upload profile image ─────────────────────────────────────────────────────

@router.post("/profile/image", response_model=MessageResponse)
async def upload_profile_image(
    file: UploadFile = File(..., description="Profile image (JPEG, PNG, WebP, max 5MB)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Upload or update profile image via Cloudinary."""
    image_url = await auth_service.update_profile_image(current_user, file, db)
    return {"message": f"Profile image updated successfully. URL: {image_url}"}


# ── change password ───────────────────────────────────────────────────────────

@router.put("/change-password", response_model=MessageResponse)
def change_password(
    data: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Change password. Requires current password for verification."""
    auth_service.change_user_password(current_user, data, db)
    return {"message": "Password changed successfully"}


# ── forgot password (send OTP) ───────────────────────────────────────────────

@router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(data: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """Send OTP to phone for password reset."""
    await auth_service.forgot_password(data.phone, db)
    return {"message": "OTP sent to your phone for password reset"}


# ── reset password (with OTP) ────────────────────────────────────────────────

@router.post("/reset-password", response_model=MessageResponse)
def reset_password(data: ResetPasswordRequest, db: Session = Depends(get_db)):
    """Reset password by verifying OTP and setting new password."""
    auth_service.reset_password(data, db)
    return {"message": "Password reset successfully. You can now login with your new password."}
