"""
OTP service — stores OTPs in the otp_verifications table.
Uses Fast2SMS free API for sending SMS in India.
Includes rate limiting: max 5 OTP requests per phone per hour.
"""
import hmac
import hashlib
import httpx
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from sqlalchemy import func as sa_func

from app.core.config import settings
from app.models.models import OTPVerification

OTP_EXPIRY_MINUTES = 10
MAX_OTP_PER_HOUR = 5
MAX_OTP_VERIFICATION_ATTEMPTS = 5


def hash_otp(phone: str, otp: str) -> str:
    """Compute HMAC-SHA256 digest of phone and OTP to prevent plaintext storage."""
    key = settings.SECRET_KEY.encode("utf-8")
    message = f"{phone}:{otp}".encode("utf-8")
    return hmac.new(key, message, hashlib.sha256).hexdigest()


def store_otp(phone: str, otp: str, purpose: str, db: Session) -> None:
    """Store HMAC-SHA256 hashed OTP in the database. Invalidates any previous unused OTPs for the same phone."""
    # Mark all previous unused OTPs for this phone as used
    db.query(OTPVerification).filter(
        OTPVerification.phone == phone,
        OTPVerification.is_used == False,
    ).update({"is_used": True})

    # Create new OTP record with hashed value
    otp_record = OTPVerification(
        phone=phone,
        otp=hash_otp(phone, otp),
        purpose=purpose,
        attempts=0,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=OTP_EXPIRY_MINUTES),
    )
    db.add(otp_record)
    db.commit()


def verify_otp(phone: str, otp: str, db: Session) -> bool:
    """Verify OTP against HMAC-SHA256 digest.
    Increments failed attempts on every check and permanently locks the OTP after 5 failures.
    """
    record = db.query(OTPVerification).filter(
        OTPVerification.phone == phone,
        OTPVerification.is_used == False,
    ).order_by(OTPVerification.created_at.desc()).first()

    if not record:
        return False

    now_utc = datetime.now(timezone.utc)
    rec_exp = record.expires_at.replace(tzinfo=timezone.utc) if record.expires_at.tzinfo is None else record.expires_at
    if now_utc > rec_exp:
        record.is_used = True
        db.commit()
        return False

    # Check if already locked due to max attempts
    if record.attempts >= MAX_OTP_VERIFICATION_ATTEMPTS:
        record.is_used = True
        db.commit()
        return False

    # Increment verification attempt count
    record.attempts += 1

    expected_hash = hash_otp(phone, otp)
    is_valid = hmac.compare_digest(record.otp, expected_hash)
    # Backward compatibility: support pre-migration plaintext OTPs if any
    if not is_valid and len(record.otp) <= 10:
        is_valid = hmac.compare_digest(record.otp, otp)

    if not is_valid:
        if record.attempts >= MAX_OTP_VERIFICATION_ATTEMPTS:
            record.is_used = True
        db.commit()
        return False

    # Mark as used on successful verification
    record.is_used = True
    db.commit()
    return True


def check_otp_rate_limit(phone: str, db: Session) -> bool:
    """Check if a phone number has exceeded OTP rate limit.
    Returns True if rate limit is exceeded (too many requests).
    """
    one_hour_ago = datetime.now(timezone.utc) - timedelta(hours=1)
    count = db.query(sa_func.count(OTPVerification.id)).filter(
        OTPVerification.phone == phone,
        OTPVerification.created_at >= one_hour_ago,
    ).scalar()

    return count >= MAX_OTP_PER_HOUR


async def send_otp_sms(phone: str, otp: str) -> bool:
    """Send OTP via Fast2SMS (free tier). Returns True on success."""
    if settings.DEBUG:
        # In dev mode, print the OTP to logs
        print(f"[DEV] OTP for {phone}: {otp}")
        return True

    # Fast2SMS requires 10-digit Indian mobile number
    digits_only = "".join(filter(str.isdigit, phone))
    clean_phone = digits_only[-10:] if len(digits_only) >= 10 else digits_only

    if not settings.FAST2SMS_API_KEY:
        print(f"[OTP WARNING] No FAST2SMS_API_KEY set. OTP for {phone}: {otp}")
        return False

    url = "https://www.fast2sms.com/dev/bulkV2"
    headers = {"authorization": settings.FAST2SMS_API_KEY}
    payload = {
        "route": "otp",
        "variables_values": otp,
        "numbers": clean_phone,
        "flash": 0,
    }
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.post(url, json=payload, headers=headers, timeout=10)
            data = resp.json()
            is_success = data.get("return", False)
            if is_success:
                print(f"[OTP SUCCESS] Real SMS sent to {clean_phone}")
            else:
                print(f"[OTP FAST2SMS RESPONSE] {data}")
            return is_success
    except Exception as e:
        print(f"[OTP] SMS send error: {e}")
        return False
