from typing import Optional
from pydantic import model_validator
from pydantic_settings import BaseSettings
from urllib.parse import quote_plus

class Settings(BaseSettings):
    # Database
    DB_HOST: str = "localhost"
    DB_PORT: int = 3306
    DB_USER: str = "root"
    DB_PASSWORD: str = ""
    DB_NAME: str = "agriconnect"
    DB_SSL_REQUIRED: bool = False   # Set True for Aiven / managed MySQL

    # JWT
    SECRET_KEY: str = "changeme"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours

    # OTP
    FAST2SMS_API_KEY: str = ""

    # Cloudinary
    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""

    # Razorpay
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""

    # Weather
    OPENWEATHER_API_KEY: str = ""

    # Agmarknet Mandi
    AGMARKNET_API_KEY: str = ""

    # Google OAuth
    GOOGLE_CLIENT_ID: str = "876476857418-nu9dcil9hpnnnck5srpq55ohk0r1fj54.apps.googleusercontent.com"

    # Google Gemini AI
    GEMINI_API_KEY: str = ""

    # App
    APP_NAME: str = "AgriConnect"
    DEBUG: bool = False
    ENABLE_DOCS: Optional[bool] = None
    FORCE_HTTPS: bool = False
    ALLOWED_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000,https://agriconnect.in,https://www.agriconnect.in"

    # Redis & Rate Limiting Policies
    RATE_LIMITING_ENABLED: bool = True
    REDIS_URL: str = "redis://localhost:6379/0"
    RATE_LIMIT_LOGIN: str = "5/minute"
    RATE_LIMIT_REGISTER: str = "3/hour"
    RATE_LIMIT_SEND_OTP: str = "10/hour"
    RATE_LIMIT_VERIFY_OTP: str = "10/minute"
    RATE_LIMIT_FORGOT_PASSWORD: str = "5/hour"
    RATE_LIMIT_RESET_PASSWORD: str = "10/minute"
    RATE_LIMIT_CHATBOT_ANON: str = "15/minute"
    RATE_LIMIT_CHATBOT_AUTH: str = "60/minute"
    RATE_LIMIT_CROP_DOCTOR: str = "10/minute"
    RATE_LIMIT_WEATHER: str = "30/minute"

    # Progressive Account Lockout Policy
    MAX_LOGIN_ATTEMPTS: int = 5
    LOGIN_LOCKOUT_MINUTES: int = 15

    @property
    def enable_docs(self) -> bool:
        """In production (DEBUG=False), docs are disabled by default unless explicitly configured."""
        if self.ENABLE_DOCS is not None:
            return self.ENABLE_DOCS
        return self.DEBUG

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",") if origin.strip()]

    @property
    def DATABASE_URL(self) -> str:
        encoded_password = quote_plus(self.DB_PASSWORD)
        return (
            f"mysql+pymysql://{self.DB_USER}:{encoded_password}"
            f"@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"
        )

    @model_validator(mode="after")
    def validate_production_security(self):
        if not self.DEBUG and self.SECRET_KEY in ("changeme", "", None):
            raise ValueError("In production mode (DEBUG=False), SECRET_KEY cannot be set to default 'changeme'.")
        return self

    class Config:
        env_file = ".env"

settings = Settings()

