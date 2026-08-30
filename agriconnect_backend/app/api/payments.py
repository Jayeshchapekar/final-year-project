"""
AgriConnect — Payments API Router wrapper.
Imports from the feature folder app/payments.
"""
from app.payments.router import router

__all__ = ["router"]
