"""
OTP service — stores OTPs in the otp_verifications table.
Uses Fast2SMS free API for sending SMS in India.
Includes rate limiting: max 5 OTP requests per phone per hour.
"""
import httpx
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from sqlalchemy import func as sa_func

from app.core.config import settings
from app.models.models import OTPVerification

OTP_EXPIRY_MINUTES = 10
MAX_OTP_PER_HOUR = 5


def store_otp(phone: str, otp: str, purpose: str, db: Session) -> None:
    """Store OTP in the database. Invalidates any previous unused OTPs for the same phone."""
    # Mark all previous unused OTPs for this phone as used
    db.query(OTPVerification).filter(
        OTPVerification.phone == phone,
        OTPVerification.is_used == False,
    ).update({"is_used": True})

    # Create new OTP record
    otp_record = OTPVerification(
        phone=phone,
        otp=otp,
        purpose=purpose,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=OTP_EXPIRY_MINUTES),
    )
    db.add(otp_record)
    db.commit()


def verify_otp(phone: str, otp: str, db: Session) -> bool:
    """Verify OTP from the database. Returns True if valid."""
    record = db.query(OTPVerification).filter(
        OTPVerification.phone == phone,
        OTPVerification.otp == otp,
        OTPVerification.is_used == False,
    ).order_by(OTPVerification.created_at.desc()).first()

    if not record:
        return False

    if datetime.now(timezone.utc) > record.expires_at.replace(tzinfo=timezone.utc):
        record.is_used = True
        db.commit()
        return False

    # Mark as used (one-time use)
    record.is_used = True
    record.attempts += 1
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
        # In dev mode, just print the OTP — no real SMS needed
        print(f"[DEV] OTP for {phone}: {otp}")
        return True

    url = "https://www.fast2sms.com/dev/bulkV2"
    headers = {"authorization": settings.FAST2SMS_API_KEY}
    payload = {
        "route": "otp",
        "variables_values": otp,
        "numbers": phone,
        "flash": 0,
    }
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.post(url, json=payload, headers=headers, timeout=10)
            data = resp.json()
            return data.get("return", False)
    except Exception as e:
        print(f"[OTP] SMS send failed: {e}")
        return False
