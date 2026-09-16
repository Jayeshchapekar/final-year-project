"""
AgriConnect Core Constants
Centralized domain and business constants for core application logic.
"""

# Allowed user roles for self-service registration and OAuth onboarding.
# Administrative or internal roles (e.g. ADMIN) cannot be self-assigned.
ALLOWED_REGISTRATION_ROLES = {"FARMER", "EQUIPMENT_OWNER", "PRODUCT_SELLER", "DRIVER"}
DEFAULT_REGISTRATION_ROLE = "FARMER"
