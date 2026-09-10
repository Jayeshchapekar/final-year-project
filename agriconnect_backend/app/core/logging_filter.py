"""
AgriConnect — Centralized Sensitive Data Log Filter
Scans all log records passing through Python standard logging and redacts:
- Passwords and credentials embedded in database or cache URLs (MySQL, Redis)
- Secrets and tokens in key=value pairs (SECRET_KEY, API keys, JWTs, Bearer tokens)
- Plaintext OTP tokens in development logs
"""
import re
import logging
from typing import Any

# Regex patterns for sensitive data
URL_CREDENTIALS_REGEX = re.compile(
    r"(://[^:\s]+:)([^@\s]+)(@)",
    re.IGNORECASE
)
URL_USERLESS_CREDENTIALS_REGEX = re.compile(
    r"(://:)([^@\s]+)(@)",
    re.IGNORECASE
)
KEY_VALUE_SECRET_REGEX = re.compile(
    r"(?i)\b(password|secret_key|api_key|access_token|refresh_token|token|authorization|dev_otp|razorpay_key_secret|fast2sms_api_key|cloudinary_api_secret|gemini_api_key)\s*([=:])\s*['\"]?([^'\"\s,;]+)['\"]?",
)
OTP_LOG_REGEX = re.compile(
    r"(\[DEV\] OTP for \+?[0-9]+:\s*)([0-9]{4,8})",
    re.IGNORECASE
)


def sanitize_log_message(message: str) -> str:
    """Sanitize a single log string against all sensitive patterns."""
    if not isinstance(message, str):
        message = str(message)

    # 1. Redact credentials in connection URLs
    message = URL_CREDENTIALS_REGEX.sub(r"\1***\3", message)
    message = URL_USERLESS_CREDENTIALS_REGEX.sub(r"\1***\3", message)

    # 2. Redact key-value secrets
    message = KEY_VALUE_SECRET_REGEX.sub(r"\1\2***", message)

    # 3. Redact plaintext OTP tokens
    message = OTP_LOG_REGEX.sub(r"\1******", message)

    return message


class SensitiveDataFilter(logging.Filter):
    """Logging filter that scrubs sensitive strings from all log records."""

    def filter(self, record: logging.LogRecord) -> bool:
        try:
            if record.args:
                try:
                    formatted = str(record.msg) % record.args
                    record.msg = sanitize_log_message(formatted)
                    record.args = ()
                except Exception:
                    record.msg = sanitize_log_message(str(record.msg) if record.msg is not None else "")
                    if isinstance(record.args, dict):
                        record.args = {
                            k: (sanitize_log_message(v) if isinstance(v, str) else v)
                            for k, v in record.args.items()
                        }
                    elif isinstance(record.args, (list, tuple)):
                        record.args = tuple(
                            (sanitize_log_message(v) if isinstance(v, str) else v)
                            for v in record.args
                        )
            else:
                if record.msg is not None:
                    record.msg = sanitize_log_message(str(record.msg))
        except Exception:
            # Never crash the logging subsystem
            pass
        return True


def install_sensitive_data_filter() -> None:
    """Attach SensitiveDataFilter to the root logger and standard app loggers."""
    log_filter = SensitiveDataFilter()
    root_logger = logging.getLogger()
    if not any(isinstance(f, SensitiveDataFilter) for f in root_logger.filters):
        root_logger.addFilter(log_filter)

    for handler in root_logger.handlers:
        if not any(isinstance(f, SensitiveDataFilter) for f in handler.filters):
            handler.addFilter(log_filter)
