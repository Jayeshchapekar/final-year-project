"""
OTP service — stores OTPs in MySQL otp_verifications table (or a simple dict for dev).
Uses Fast2SMS free API for sending SMS in India.
"""
import httpx
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.core.config import settings

# In-memory OTP store for development (replace with DB table in production)
_otp_store: dict[str, dict] = {}

OTP_EXPIRY_MINUTES = 10


def store_otp(phone: str, otp: str) -> None:
    _otp_store[phone] = {
        "otp": otp,
        "expires_at": datetime.utcnow() + timedelta(minutes=OTP_EXPIRY_MINUTES),
    }


def verify_otp(phone: str, otp: str) -> bool:
    record = _otp_store.get(phone)
    if not record:
        return False
    if datetime.utcnow() > record["expires_at"]:
        _otp_store.pop(phone, None)
        return False
    if record["otp"] != otp:
        return False
    _otp_store.pop(phone, None)   # one-time use
    return True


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
