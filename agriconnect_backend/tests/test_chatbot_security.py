"""
Security Regression Test Suite for AgriBot AI Chatbot Authorization & RBAC
==========================================================================
Validates strict fail-closed JWT validation, non-downgrading authentication,
identity derivation exclusively from verified JWTs, IDOR prevention, and
anti-tampering across /chat and /reset endpoints.
"""
import unittest
import os
import sys
import uuid
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from jose import jwt

from main import app
from app.core.config import settings
from app.core.database import SessionLocal
from app.models.models import (
    User, Equipment, EquipmentCategory, Service,
    EquipmentPricing, Booking, TokenBlacklist
)


class TestChatbotSecurityRegression(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.db = SessionLocal()

        # Generate unique test user A (must be 36-char UUID matching char(36) in users table)
        cls.user_a_id = str(uuid.uuid4())
        cls.user_a = User(
            id=cls.user_a_id,
            email=f"farmer_a_{uuid.uuid4().hex[:6]}@test.com",
            phone=f"98{uuid.uuid4().int % 100000000:08d}",
            first_name="FarmerA",
            last_name="Security",
            gender="MALE",
            password_hash="fakehash",
            is_active=True,
            is_verified=True,
        )
        cls.db.add(cls.user_a)

        # Generate unique test user B (must be 36-char UUID matching char(36) in users table)
        cls.user_b_id = str(uuid.uuid4())
        cls.user_b = User(
            id=cls.user_b_id,
            email=f"farmer_b_{uuid.uuid4().hex[:6]}@test.com",
            phone=f"99{uuid.uuid4().int % 100000000:08d}",
            first_name="FarmerB",
            last_name="Security",
            gender="MALE",
            password_hash="fakehash",
            is_active=True,
            is_verified=True,
        )
        cls.db.add(cls.user_b)
        cls.db.commit()

        # Create category and service for mock booking
        cat = cls.db.query(EquipmentCategory).first()
        if not cat:
            cat = EquipmentCategory(id=str(uuid.uuid4()), category_name="Tractor", category_code="TRACTOR_TEST")
            cls.db.add(cat)
            cls.db.flush()

        srv = cls.db.query(Service).first()
        if not srv:
            srv = Service(id=str(uuid.uuid4()), service_name="Ploughing", service_code="PLOUGH_TEST")
            cls.db.add(srv)
            cls.db.flush()

        # Create mock equipment
        eq = cls.db.query(Equipment).first()
        if not eq:
            eq = Equipment(
                id=str(uuid.uuid4()),
                owner_id=cls.user_b_id,
                category_id=cat.id,
                equipment_name="Test Security Tractor",
                status="AVAILABLE",
                is_active=True,
            )
            cls.db.add(eq)
            cls.db.flush()

        # Create mock pricing
        pricing = cls.db.query(EquipmentPricing).filter(EquipmentPricing.equipment_id == eq.id).first()
        if not pricing:
            pricing = EquipmentPricing(
                id=str(uuid.uuid4()),
                equipment_id=eq.id,
                service_id=srv.id,
                pricing_unit="PER_ACRE",
                price=1500.0,
                is_active=True,
            )
            cls.db.add(pricing)
            cls.db.flush()

        # Create active booking belonging to User B
        cls.bkg_b_code = f"BKG{uuid.uuid4().int % 1000000:06d}"
        cls.booking_b = Booking(
            id=str(uuid.uuid4()),
            booking_code=cls.bkg_b_code,
            user_id=cls.user_b_id,
            equipment_id=eq.id,
            service_id=srv.id,
            equipment_pricing_id=pricing.id,
            booking_start=datetime.now(timezone.utc),
            booking_end=datetime.now(timezone.utc) + timedelta(days=1),
            booked_price=1500.0,
            pricing_unit="PER_ACRE",
            booking_status="PENDING",
        )
        cls.db.add(cls.booking_b)

        # Create active booking belonging to User A
        cls.bkg_a_code = f"BKG{uuid.uuid4().int % 1000000:06d}"
        cls.booking_a = Booking(
            id=str(uuid.uuid4()),
            booking_code=cls.bkg_a_code,
            user_id=cls.user_a_id,
            equipment_id=eq.id,
            service_id=srv.id,
            equipment_pricing_id=pricing.id,
            booking_start=datetime.now(timezone.utc),
            booking_end=datetime.now(timezone.utc) + timedelta(days=1),
            booked_price=1500.0,
            pricing_unit="PER_ACRE",
            booking_status="PENDING",
        )
        cls.db.add(cls.booking_a)
        cls.db.commit()

        # Mint valid tokens
        cls.token_a = jwt.encode(
            {"sub": cls.user_a_id, "exp": datetime.now(timezone.utc) + timedelta(hours=2), "type": "access", "jti": str(uuid.uuid4())},
            settings.SECRET_KEY,
            algorithm=settings.ALGORITHM
        )
        cls.token_b = jwt.encode(
            {"sub": cls.user_b_id, "exp": datetime.now(timezone.utc) + timedelta(hours=2), "type": "access", "jti": str(uuid.uuid4())},
            settings.SECRET_KEY,
            algorithm=settings.ALGORITHM
        )

        # Mint expired token for User A
        cls.expired_token = jwt.encode(
            {"sub": cls.user_a_id, "exp": datetime.now(timezone.utc) - timedelta(hours=1), "type": "access", "jti": str(uuid.uuid4())},
            settings.SECRET_KEY,
            algorithm=settings.ALGORITHM
        )

        # Mint blacklisted token for User A
        cls.blacklisted_jti = str(uuid.uuid4())
        cls.blacklisted_token = jwt.encode(
            {"sub": cls.user_a_id, "exp": datetime.now(timezone.utc) + timedelta(hours=2), "type": "access", "jti": cls.blacklisted_jti},
            settings.SECRET_KEY,
            algorithm=settings.ALGORITHM
        )
        cls.bl_entry = TokenBlacklist(
            token_jti=cls.blacklisted_jti,
            user_id=cls.user_a_id,
            token_type="ACCESS",
            expires_at=datetime.now(timezone.utc) + timedelta(hours=2),
        )
        cls.db.add(cls.bl_entry)
        cls.db.commit()

    @classmethod
    def tearDownClass(cls):
        try:
            cls.db.query(TokenBlacklist).filter(TokenBlacklist.token_jti == cls.blacklisted_jti).delete()
            cls.db.query(Booking).filter(Booking.user_id.in_([cls.user_a_id, cls.user_b_id])).delete()
            cls.db.query(User).filter(User.id.in_([cls.user_a_id, cls.user_b_id])).delete()
            cls.db.commit()
        except Exception:
            cls.db.rollback()
        finally:
            cls.db.close()

    # ── 1. No Token + Public Query -> 200 OK ──────────────────────────────────
    def test_no_token_public_query_returns_200(self):
        res = self.client.post("/api/v1/chatbot/chat", json={
            "message": "Rotavator ka price kya hai?",
        })
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["intent"], "check_price")

    # ── 2. No Token + Booking Status -> 401 Unauthorized ───────────────────────
    def test_no_token_booking_status_returns_401(self):
        res = self.client.post("/api/v1/chatbot/chat", json={
            "message": "Mera booking status batao",
        })
        self.assertEqual(res.status_code, 401)
        self.assertIn("Authentication required", res.json()["detail"])

    # ── 3. No Token + Cancel Booking -> 401 Unauthorized ───────────────────────
    def test_no_token_cancel_booking_returns_401(self):
        res = self.client.post("/api/v1/chatbot/chat", json={
            "message": "Booking cancel karni hai",
        })
        self.assertEqual(res.status_code, 401)
        self.assertIn("Authentication required", res.json()["detail"])

    # ── 4. Valid Token + Own Booking Status -> 200 Allowed ────────────────────
    def test_valid_token_own_booking_allowed(self):
        res = self.client.post(
            "/api/v1/chatbot/chat",
            headers={"Authorization": f"Bearer {self.token_a}"},
            json={"message": f"Mera booking status batao {self.bkg_a_code}"}
        )
        self.assertEqual(res.status_code, 200)
        self.assertIn(self.bkg_a_code, res.json()["reply"])

    # ── 5. Valid Token + Another User's ID (Tampering) -> 403 Forbidden ────────
    def test_valid_token_another_user_id_tampering_returns_403(self):
        res = self.client.post(
            "/api/v1/chatbot/chat",
            headers={"Authorization": f"Bearer {self.token_a}"},
            json={
                "message": "Namaste",
                "user_id": self.user_b_id
            }
        )
        self.assertEqual(res.status_code, 403)
        self.assertIn("cannot act on behalf of another user", res.json()["detail"])

    # ── 6. Valid Token + Another User's Booking Code (IDOR) -> 403 Forbidden ───
    def test_valid_token_another_user_booking_code_returns_403(self):
        res = self.client.post(
            "/api/v1/chatbot/chat",
            headers={"Authorization": f"Bearer {self.token_a}"},
            json={"message": f"Mera booking status batao {self.bkg_b_code}"}
        )
        self.assertEqual(res.status_code, 403)
        self.assertIn("not authorized to view this booking", res.json()["detail"])

    # ── 7. Valid Token + Nonexistent Booking Code -> 404 Not Found ─────────────
    def test_valid_token_nonexistent_booking_code_returns_404(self):
        res = self.client.post(
            "/api/v1/chatbot/chat",
            headers={"Authorization": f"Bearer {self.token_a}"},
            json={"message": "Mera booking status batao BKG99999999"}
        )
        self.assertEqual(res.status_code, 404)
        self.assertIn("not found", res.json()["detail"])

    # ── 8. Invalid Token + Public Query -> 401 (No Silent Downgrade) ───────────
    def test_invalid_token_public_query_returns_401(self):
        res = self.client.post(
            "/api/v1/chatbot/chat",
            headers={"Authorization": "Bearer bad.malformed.signature"},
            json={"message": "Rotavator ka price kya hai?"}
        )
        self.assertEqual(res.status_code, 401)
        self.assertIn("Invalid or expired token", res.json()["detail"])

    # ── 9. Invalid Token + Protected Intent -> 401 Unauthorized ────────────────
    def test_invalid_token_protected_intent_returns_401(self):
        res = self.client.post(
            "/api/v1/chatbot/chat",
            headers={"Authorization": "Bearer bad.malformed.signature"},
            json={"message": "Mera booking status batao"}
        )
        self.assertEqual(res.status_code, 401)
        self.assertIn("Invalid or expired token", res.json()["detail"])

    # ── 10. Malformed Auth Header -> 401 Unauthorized ──────────────────────────
    def test_malformed_auth_header_returns_401(self):
        res = self.client.post(
            "/api/v1/chatbot/chat",
            headers={"Authorization": "Basic some_basic_auth_creds"},
            json={"message": "Namaste"}
        )
        self.assertEqual(res.status_code, 401)
        self.assertIn("Invalid authorization header format", res.json()["detail"])

    # ── 11. Expired Token + Protected Intent -> 401 Unauthorized ───────────────
    def test_expired_token_protected_intent_returns_401(self):
        res = self.client.post(
            "/api/v1/chatbot/chat",
            headers={"Authorization": f"Bearer {self.expired_token}"},
            json={"message": "Mera booking status batao"}
        )
        self.assertEqual(res.status_code, 401)
        self.assertIn("Invalid or expired token", res.json()["detail"])

    # ── 12. Blacklisted Token + Protected Intent -> 401 Unauthorized ───────────
    def test_blacklisted_token_protected_intent_returns_401(self):
        res = self.client.post(
            "/api/v1/chatbot/chat",
            headers={"Authorization": f"Bearer {self.blacklisted_token}"},
            json={"message": "Mera booking status batao"}
        )
        self.assertEqual(res.status_code, 401)
        self.assertIn("revoked", res.json()["detail"])

    # ── 13. User A Cannot Reset User B's Session -> 403 Forbidden ─────────────
    def test_user_a_cannot_reset_user_b_session(self):
        res = self.client.post(
            "/api/v1/chatbot/reset",
            headers={"Authorization": f"Bearer {self.token_a}"},
            json={"user_id": self.user_b_id}
        )
        self.assertEqual(res.status_code, 403)
        self.assertIn("Cannot reset another user's session", res.json()["detail"])

    # ── 14. Unauthenticated Caller Cannot Reset Registered User's Session ──────
    def test_unauthenticated_cannot_reset_registered_user_session(self):
        res = self.client.post(
            "/api/v1/chatbot/reset",
            json={"user_id": self.user_b_id}
        )
        self.assertEqual(res.status_code, 401)
        self.assertIn("Authentication required", res.json()["detail"])

    # ── 15. Client User ID Cannot Override current_user.id ─────────────────────
    def test_client_user_id_cannot_override_authenticated_identity(self):
        # User A supplies their own booking code to cancel with matching user_id
        res = self.client.post(
            "/api/v1/chatbot/chat",
            headers={"Authorization": f"Bearer {self.token_a}"},
            json={
                "message": f"Cancel booking {self.bkg_a_code}",
                "user_id": self.user_a_id
            }
        )
        self.assertEqual(res.status_code, 200)
        self.assertIn("cancel ho gayi", res.json()["reply"])


if __name__ == "__main__":
    unittest.main()
