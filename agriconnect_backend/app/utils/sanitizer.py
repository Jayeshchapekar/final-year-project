"""
Text sanitization utilities to protect against XSS attacks.
Consolidated canonical sanitizer for reviews, chat, and admin modules.
"""
import re
import html
from typing import Optional


def sanitize_text(text: Optional[str]) -> Optional[str]:
    """Sanitize input text to prevent XSS attacks while preserving clean text."""
    if not text:
        return text
    # Strip HTML tags
    clean = re.sub(r"<[^>]*>", "", text)
    # Escape HTML special characters
    return html.escape(clean.strip())
