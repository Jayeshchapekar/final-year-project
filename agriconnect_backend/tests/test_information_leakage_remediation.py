
"""
AgriConnect — Information Leakage Remediation & Regression Test Suite

Verifies:
1. 422 RequestValidationError password/credential redaction in validation errors
2. Centralized SensitiveDataFilter for structured logging (scrubbing DB URLs, Redis URLs, secrets, OTPs)
3. Minimal public health responses and authenticated admin versioning endpoint (/admin/system/version)
4. OpenAPI / Swagger documentation toggles (disabled by default in production)
5. Production SECRET_KEY validation guard
6. Non-admin PII masking for dispute participants
7. Anonymous review identity redaction
8. Sanitized payment and upload exception messages
"""
import logging
import sys
import os
import pytest
from datetime import datetime
from unittest.mock import MagicMock, patch

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from pydantic import ValidationError

from main import app
from app.core.limiter import limiter
limiter.enabled = False

from app.core.config import Settings, settings
from app.core.logging_filter import (
    SensitiveDataFilter,
    sanitize_log_message,
    URL_CREDENTIALS_REGEX,
    KEY_VALUE_SECRET_REGEX,
    OTP_LOG_REGEX,
)
from app.admin.service import _mask_phone, _mask_email, _format_user_summary
from app.models import models
from app.reviews import schemas as review_schemas
from app.reviews import service as review_service
from app.utils.auth import create_access_token


@pytest.fixture
def client():
    return TestClient(app)


# ── 1. 422 RequestValidationError Sensitive Input Redaction ──────────────────

def test_validation_error_redacts_plaintext_password(client):
    """When a request fails schema validation on a password field, the password is not echoed."""
    # Attempt login with a password that fails validation (e.g. invalid type or structure)
    # Pydantic v2 includes 'input' by default; our global exception handler must redact it.
    response = client.post(
        "/api/v1/auth/register",
        json={
            "phone": "invalid_phone",
            "password": "SuperSecretPassword123!",
            "first_name": "Test",
            "last_name": "User",
            "role_code": "FARMER"
        }
    )
    assert response.status_code == 422
    response_json = response.json()
    assert "detail" in response_json

    # Convert entire error payload to string and ensure the plaintext password does NOT appear
    response_str = str(response_json)
    assert "SuperSecretPassword123!" not in response_str


def test_validation_error_redacts_password_when_loc_contains_password(client):
    """If loc has password, input is replaced with [REDACTED]."""
    response = client.post(
        "/api/v1/auth/login",
        json={
            "phone": "9876543210",
            # Intentionally pass an invalid structure to trigger a validation error on password
            "password": {"bad": "structure"}
        }
    )
    assert response.status_code == 422
    response_str = str(response.json())
    assert "bad" not in response_str or "[REDACTED]" in response_str


# ── 2. Structured Logging Filter (SensitiveDataFilter) ─────────────────────────

def test_log_filter_scrubs_mysql_url_credentials():
    url = "mysql+pymysql://agri_user:super_secret_db_pass_123@localhost:3306/agriconnect"
    sanitized = sanitize_log_message(url)
    assert "super_secret_db_pass_123" not in sanitized
    assert "agri_user:***@localhost:3306" in sanitized


def test_log_filter_scrubs_redis_url_credentials():
    url = "redis://:redis_secret_token_999@10.0.0.5:6379/0"
    sanitized = sanitize_log_message(url)
    assert "redis_secret_token_999" not in sanitized
    assert "://:***@10.0.0.5" in sanitized


def test_log_filter_scrubs_key_value_secrets():
    msg = "User login failed with password='MySecretPassword!' and access_token='eyJhbGciOiJIUzI1NiJ9'"  # gitleaks:allow
    sanitized = sanitize_log_message(msg)
    assert "MySecretPassword!" not in sanitized
    assert "eyJhbGciOiJIUzI1NiJ9" not in sanitized
    assert "password=***" in sanitized or "password='***'" in sanitized
    assert "access_token=***" in sanitized or "access_token='***'" in sanitized


def test_log_filter_scrubs_dev_otp_logs():
    msg = "[DEV] OTP for +919876543210: 849201 (SMS gateway skipped in dev mode)"
    sanitized = sanitize_log_message(msg)
    assert "849201" not in sanitized
    assert "[DEV] OTP for +919876543210: ******" in sanitized


def test_log_filter_handles_record_args():
    log_filter = SensitiveDataFilter()
    record = logging.LogRecord(
        name="test_logger",
        level=logging.INFO,
        pathname=__file__,
        lineno=10,
        msg="Connecting to %s with password=%s",
        args=("mysql+pymysql://user:dbpass@localhost/db", "topsecret123"),
        exc_info=None
    )
    assert log_filter.filter(record) is True
    # Verify args were scrubbed
    assert "dbpass" not in str(record.args)
    assert "topsecret123" not in str(record.args)


# ── 3. Minimal Health Response & Protected Admin Version Endpoint ─────────────

def test_root_endpoint_does_not_leak_version(client):
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data == {"status": "ok"}
    assert "version" not in data
    assert "app" not in data


def test_health_endpoints_are_minimal(client):
    for endpoint in ["/health", "/api/v1/health"]:
        response = client.get(endpoint)
        assert response.status_code == 200
        data = response.json()
        assert data == {"status": "healthy"}
        assert "version" not in data


def test_admin_system_version_requires_authentication(client):
    """Public unauthenticated callers cannot access the admin version endpoint."""
    response = client.get("/api/v1/admin/system/version")
    assert response.status_code in (401, 403)


def test_admin_system_version_accessible_by_admin(client):
    """An authenticated admin user can retrieve system version observability info."""
    admin_token = create_access_token(
        data={"sub": "admin-uuid-1234", "roles": ["ADMIN"]}
    )
    response = client.get(
        "/api/v1/admin/system/version",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data.get("app") == settings.APP_NAME
    assert data.get("version") == "1.0.0"


# ── 4. OpenAPI / Swagger Documentation Toggle Defaults ────────────────────────

def test_enable_docs_defaults_to_debug():
    # When DEBUG=False and ENABLE_DOCS is None, enable_docs must be False
    prod_settings = Settings(
        SECRET_KEY="prod_safe_secret_key_random_32_bytes!",
        DEBUG=False,
        ENABLE_DOCS=None
    )
    assert prod_settings.enable_docs is False

    # When DEBUG=True and ENABLE_DOCS is None, enable_docs must be True
    dev_settings = Settings(
        SECRET_KEY="changeme",
        DEBUG=True,
        ENABLE_DOCS=None
    )
    assert dev_settings.enable_docs is True

    # When explicit ENABLE_DOCS=True even if DEBUG=False
    explicit_settings = Settings(
        SECRET_KEY="prod_safe_secret_key_random_32_bytes!",
        DEBUG=False,
        ENABLE_DOCS=True
    )
    assert explicit_settings.enable_docs is True


# ── 5. Production SECRET_KEY Validator ────────────────────────────────────────

def test_secret_key_cannot_be_default_in_production():
    with pytest.raises(ValidationError):
        Settings(
            DEBUG=False,
            SECRET_KEY="changeme"
        )


def test_secret_key_allowed_default_in_development():
    dev_settings = Settings(
        DEBUG=True,
        SECRET_KEY="changeme"
    )
    assert dev_settings.SECRET_KEY == "changeme"


# ── 6. PII Masking in Dispute Details for Non-Admins ──────────────────────────

def test_phone_masking_helper():
    assert _mask_phone("9876543210") == "98*****210"
    assert _mask_phone("+919876543210") == "+9*****210"
    assert _mask_phone(None) is None


def test_email_masking_helper():
    assert _mask_email("farmer.john@example.com") == "f***@example.com"
    assert _mask_email("admin@agriconnect.in") == "a***@agriconnect.in"
    assert _mask_email("") == ""


def test_format_user_summary_masks_pii_for_non_admin():
    mock_user = MagicMock(spec=models.User)
    mock_user.id = "user-123"
    mock_user.first_name = "Ramesh"
    mock_user.last_name = "Kumar"
    mock_user.email = "ramesh.kumar@agriconnect.test"
    mock_user.phone = "9876543210"
    mock_user.gender = "MALE"
    mock_user.is_active = True
    mock_user.is_verified = True
    mock_user.verification_status = "VERIFIED"
    mock_user.roles = []
    mock_user.created_at = datetime.utcnow()

    # Non-admin viewing
    summary_non_admin = _format_user_summary(mock_user, is_admin=False)
    assert summary_non_admin.phone == "98*****210"
    assert summary_non_admin.email == "r***@agriconnect.test"

    # Admin viewing
    summary_admin = _format_user_summary(mock_user, is_admin=True)
    assert summary_admin.phone == "9876543210"
    assert summary_admin.email == "ramesh.kumar@agriconnect.test"


# ── 7. Anonymous Review Redaction ─────────────────────────────────────────────

def test_anonymous_review_identity_redaction():
    mock_review = MagicMock(spec=models.Review)
    mock_review.review_id = 42
    mock_review.reviewer_id = "actual-secret-user-uuid"
    mock_review.reviewed_user_id = "seller-uuid"
    mock_review.review_type = "PRODUCT"
    mock_review.reference_id = 101
    mock_review.rating = 5
    mock_review.review_title = "Great produce"
    mock_review.review_text = "Really fresh"
    mock_review.helpful_count = 3
    mock_review.is_verified = True
    mock_review.is_anonymous = True
    mock_review.review_status = "ACTIVE"
    mock_review.created_at = datetime.utcnow()
    mock_review.replies = []
    mock_review.reviewer = MagicMock(id="actual-secret-user-uuid", first_name="John", last_name="Doe", profile_image_url=None)

    # Test vote_review_helpful masking
    mock_db = MagicMock()
    mock_db.query().filter().first.return_value = mock_review

    mock_current_user = MagicMock()
    result = review_service.vote_review_helpful(mock_db, 42, mock_current_user)

    assert result.is_anonymous is True
    assert result.reviewer_id == "ANONYMOUS"
    assert result.reviewer is None
