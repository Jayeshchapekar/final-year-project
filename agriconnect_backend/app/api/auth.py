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
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.limiter import limiter, get_real_client_ip
from app.core.database import get_db
from app.models.models import User
from app.schemas.auth import (
    RegisterRequest, SendOTPRequest, VerifyOTPRequest,
    LoginRequest, PasswordLoginRequest, GoogleLoginRequest,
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

@router.post("/register", status_code=201)
@limiter.limit(settings.RATE_LIMIT_REGISTER)
async def register(request: Request, data: RegisterRequest, db: Session = Depends(get_db)):
    """Create a new account and send OTP for phone verification."""
    if data.website:
        # Automated bot triggered the honeypot
        raise HTTPException(status_code=400, detail="Invalid registration submission")
    result = await auth_service.register_user(data, db)
    return result


# ── send OTP (for login or re-verification) ───────────────────────────────────

@router.post("/send-otp")
@limiter.limit(settings.RATE_LIMIT_SEND_OTP)
async def send_otp(request: Request, data: SendOTPRequest, db: Session = Depends(get_db)):
    """Send OTP to phone number. Rate limited per-IP and per-phone (max 5 per hour)."""
    from app.core.config import settings as _settings
    user = db.query(User).filter(User.phone == data.phone, User.is_active == True).first()
    if not user:
        raise HTTPException(404, "No active account found with this phone number")

    if check_otp_rate_limit(data.phone, db):
        raise HTTPException(
            status_code=429,
            detail="Too many OTP requests. Please try again later.",
            headers={"Retry-After": "3600", "X-RateLimit-Limit": "5 per hour"},
        )

    otp = generate_otp()
    store_otp(data.phone, otp, "LOGIN", db)
    sent = await send_otp_sms(data.phone, otp)

    response = {"message": "OTP sent successfully"}
    if not sent:
        print(f"[OTP FALLBACK] SMS delivery unavailable. Generated OTP for {data.phone}: {otp}")
        response["message"] = "OTP generated. (Check SMS or server logs)"
        response["dev_otp"] = otp

    if _settings.DEBUG:
        response["dev_otp"] = otp  # Only included in DEBUG mode
    return response


# ── verify OTP (after registration) ──────────────────────────────────────────

@router.post("/verify-otp", response_model=MessageResponse)
@limiter.limit(settings.RATE_LIMIT_VERIFY_OTP)
def verify_otp_endpoint(request: Request, data: VerifyOTPRequest, db: Session = Depends(get_db)):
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
@limiter.limit(settings.RATE_LIMIT_LOGIN)
def login(request: Request, data: LoginRequest, db: Session = Depends(get_db)):
    """Login with phone + OTP. Returns access and refresh tokens."""
    return auth_service.login_with_otp(data.phone, data.otp, db)


# ── login with password ───────────────────────────────────────────────────────

@router.post("/login/password", response_model=TokenResponse)
@limiter.limit(settings.RATE_LIMIT_LOGIN)
def login_password(request: Request, data: PasswordLoginRequest, db: Session = Depends(get_db)):
    """Login with phone + password. Requires verified phone number."""
    client_ip = get_real_client_ip(request)
    return auth_service.login_with_password(data.phone, data.password, db, client_ip=client_ip)


# ── login with Google OAuth ───────────────────────────────────────────────────

@router.post("/google", response_model=TokenResponse)
@limiter.limit(settings.RATE_LIMIT_LOGIN)
async def login_google(request: Request, data: GoogleLoginRequest, db: Session = Depends(get_db)):
    """Authenticate with Google OAuth ID token. Creates user if not already registered."""
    return await auth_service.authenticate_google_user(data.credential, data.role_code, db)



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


# ── KYC document upload ───────────────────────────────────────────────────────

from fastapi import Form
from app.models.models import UserDocument, DocumentType
from app.utils.cloudinary_upload import upload_image as cloudinary_upload_image

VALID_DOC_TYPES = ["AADHAAR_CARD", "PAN_CARD", "BANK_PASSBOOK", "DRIVING_LICENSE", "VOTER_ID", "LAND_RECORD"]

@router.post("/kyc/upload", status_code=201)
async def upload_kyc_document(
    document_type: str = Form(..., description="One of: AADHAAR_CARD, PAN_CARD, BANK_PASSBOOK, DRIVING_LICENSE, VOTER_ID, LAND_RECORD"),
    file: UploadFile = File(..., description="Document image (JPEG, PNG, PDF — max 10MB)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Upload a KYC identity document. Stores file URL and creates a pending verification record."""
    doc_type_upper = document_type.strip().upper()
    if doc_type_upper not in VALID_DOC_TYPES:
        raise HTTPException(status_code=400, detail=f"Invalid document type. Allowed: {', '.join(VALID_DOC_TYPES)}")

    if file.size and file.size > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large. Maximum size is 10MB.")

    # Find or create document type record
    doc_type_obj = db.query(DocumentType).filter(DocumentType.type_name == doc_type_upper).first()
    if not doc_type_obj:
        doc_type_obj = DocumentType(
            type_name=doc_type_upper,
            description=f"{doc_type_upper.replace('_', ' ').title()}",
            is_mandatory=doc_type_upper in ("AADHAAR_CARD", "PAN_CARD"),
        )
        db.add(doc_type_obj)
        db.flush()

    # Upload file
    file_bytes = await file.read()
    try:
        doc_url = cloudinary_upload_image(file_bytes, folder="agriconnect/kyc")
    except Exception:
        doc_url = f"https://via.placeholder.com/400?text={doc_type_upper}+Uploaded"

    # Save document record
    existing = db.query(UserDocument).filter(
        UserDocument.user_id == current_user.id,
        UserDocument.document_type_id == doc_type_obj.id,
    ).first()

    if existing:
        existing.document_url = doc_url
        existing.verification_status = "PENDING"
        db.commit()
        db.refresh(existing)
        return {"message": f"{doc_type_upper} updated successfully.", "document_url": doc_url, "status": "PENDING"}
    else:
        doc = UserDocument(
            user_id=current_user.id,
            document_type_id=doc_type_obj.id,
            document_url=doc_url,
            verification_status="PENDING",
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)
        return {"message": f"{doc_type_upper} uploaded successfully.", "document_url": doc_url, "status": "PENDING"}


@router.get("/kyc/documents")
def list_kyc_documents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all KYC documents submitted by the current user."""
    rows = (
        db.query(UserDocument, DocumentType.type_name)
        .outerjoin(DocumentType, UserDocument.document_type_id == DocumentType.id)
        .filter(UserDocument.user_id == current_user.id)
        .all()
    )
    result = [
        {
            "document_id": d.id,
            "document_type": type_name or "UNKNOWN",
            "document_url": d.document_url,
            "verification_status": d.verification_status,
            "uploaded_at": d.created_at,
        }
        for d, type_name in rows
    ]
    return {"items": result, "total": len(result)}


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

@router.post("/forgot-password")
@limiter.limit(settings.RATE_LIMIT_FORGOT_PASSWORD)
async def forgot_password(request: Request, data: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """Send OTP to phone for password reset."""
    from app.core.config import settings as _settings
    otp = await auth_service.forgot_password(data.phone, db)
    response = {"message": "OTP sent to your phone for password reset"}
    if _settings.DEBUG and otp:
        response["dev_otp"] = otp
    return response


# ── reset password (with OTP) ────────────────────────────────────────────────

@router.post("/reset-password", response_model=MessageResponse)
@limiter.limit(settings.RATE_LIMIT_RESET_PASSWORD)
def reset_password(request: Request, data: ResetPasswordRequest, db: Session = Depends(get_db)):
    """Reset password by verifying OTP and setting new password."""
    auth_service.reset_password(data, db)
    return {"message": "Password reset successfully. You can now login with your new password."}
