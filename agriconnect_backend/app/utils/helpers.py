"""
Generic helper utilities across AgriConnect services.
Consolidated code generation and alphanumeric formatting.
"""
import random
import string


def generate_code(prefix: str, length: int = 6) -> str:
    """Generate a unique random alphanumeric code with a prefix (e.g. BKG-A8F2K1)."""
    chars = string.ascii_uppercase + string.digits
    random_str = "".join(random.choices(chars, k=length))
    return f"{prefix}-{random_str}"
