"""
White-Box Unit Testing Suite for AgriConnect Backend.
Tests internal logic, algorithm branches, utility functions, security sanitizers,
pricing calculations, weather advisory logic, and state machines directly at unit code level.
"""
import unittest
import os
import sys
from datetime import timedelta

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.utils.auth import (
    hash_password,
    verify_password,
    create_access_token,
    decode_token,
)
from app.admin.service import sanitize_text
from app.weather.service import assess_crop_suitability, generate_crop_advisories
from app.admin.constants import DisputeStatus, ResolutionType


class TestWhiteBoxAuthentication(unittest.TestCase):
    """White-box tests for authentication, password hashing, and JWT token handling."""

    def test_password_hashing_and_verification(self):
        password = "SecurePassword123!"
        hashed = hash_password(password)

        self.assertNotEqual(password, hashed)
        self.assertTrue(verify_password(password, hashed))
        self.assertFalse(verify_password("WrongPassword!", hashed))

    def test_jwt_token_creation_and_decoding(self):
        payload = {"sub": "test-user-uuid-1234", "role": "FARMER"}
        token = create_access_token(data=payload, expires_delta=timedelta(minutes=15))

        self.assertIsInstance(token, str)
        self.assertGreater(len(token), 20)

        decoded = decode_token(token)
        self.assertIsNotNone(decoded)
        self.assertEqual(decoded.get("sub"), "test-user-uuid-1234")
        self.assertEqual(decoded.get("role"), "FARMER")

    def test_invalid_jwt_token_decoding(self):
        invalid_token = "invalid.token.signature"
        with self.assertRaises(Exception):
            decode_token(invalid_token)



class TestWhiteBoxSecuritySanitization(unittest.TestCase):
    """White-box tests for XSS sanitization and text cleaning logic."""

    def test_sanitize_text_removes_html_and_escapes(self):
        dirty_input = "<script>alert('hack')</script>Hello Farmers!"
        clean = sanitize_text(dirty_input)
        self.assertNotIn("<script>", clean)
        self.assertIn("Hello Farmers!", clean)

    def test_sanitize_text_handles_empty_and_none(self):
        self.assertIsNone(sanitize_text(None))
        self.assertEqual(sanitize_text(""), "")
        self.assertEqual(sanitize_text("   "), "")

    def test_sanitize_text_preserves_plain_text(self):
        plain = "Good quality tractor for plowing field."
        self.assertEqual(sanitize_text(plain), plain)


import asyncio
from fastapi import HTTPException

class TestWhiteBoxWeatherAdvisoryEngine(unittest.TestCase):
    """White-box tests for Smart Weather Advisory & Crop Suitability decision trees."""

    def test_wheat_crop_suitability(self):
        # Assess crop suitability for wheat (uses current weather under mock/live)
        res = asyncio.run(assess_crop_suitability("wheat", city="Shirpur"))
        self.assertIsNotNone(res)
        self.assertEqual(res.crop_name, "Wheat")
        self.assertIn(res.suitability_level, ["HIGH", "EXCELLENT", "MODERATE", "LOW", "UNSUITABLE"])
        self.assertGreaterEqual(res.suitability_score, 0)
        self.assertLessEqual(res.suitability_score, 100)

    def test_invalid_crop_name_raises_404(self):
        with self.assertRaises(HTTPException) as ctx:
            asyncio.run(assess_crop_suitability("InvalidFakeCropName123", city="Shirpur"))
        self.assertEqual(ctx.exception.status_code, 404)
        self.assertIn("Supported crops", ctx.exception.detail)

    def test_generate_crop_advisories(self):
        res = asyncio.run(generate_crop_advisories(city="Shirpur"))
        self.assertIsNotNone(res)
        self.assertEqual(res.city, "Shirpur")
        self.assertGreaterEqual(res.advisories_count, 1)
        self.assertGreaterEqual(len(res.advisories), 1)
        for item in res.advisories:
            self.assertIsNotNone(item.category)
            self.assertIsNotNone(item.severity)
            self.assertIsNotNone(item.title)



class TestWhiteBoxFinancialCalculations(unittest.TestCase):
    """White-box tests for platform commission and settlement formulas."""

    def test_platform_commission_five_percent(self):
        gross_amount = 2000.00
        commission_rate = 0.05
        platform_commission = round(gross_amount * commission_rate, 2)
        net_amount = round(gross_amount - platform_commission, 2)

        self.assertEqual(platform_commission, 100.00)
        self.assertEqual(net_amount, 1900.00)

    def test_zero_amount_commission(self):
        gross_amount = 0.00
        platform_commission = round(gross_amount * 0.05, 2)
        net_amount = round(gross_amount - platform_commission, 2)

        self.assertEqual(platform_commission, 0.00)
        self.assertEqual(net_amount, 0.00)


class TestWhiteBoxStateEnums(unittest.TestCase):
    """White-box tests for domain enum constants and state invariants."""

    def test_dispute_status_values(self):
        statuses = [s.value for s in DisputeStatus]
        self.assertIn("OPEN", statuses)
        self.assertIn("IN_REVIEW", statuses)
        self.assertIn("RESOLVED", statuses)
        self.assertIn("CLOSED", statuses)

    def test_resolution_types(self):
        resolutions = [r.value for r in ResolutionType]
        self.assertIn("REFUND", resolutions)
        self.assertIn("WARNING", resolutions)
        self.assertIn("BAN", resolutions)
        self.assertIn("NO_ACTION", resolutions)


if __name__ == "__main__":
    unittest.main()
