"""
Privilege Escalation Defense Tests — Whitelist Enforcement on User Creation Endpoints
Verifies:
1. POST /api/v1/auth/register rejects role_code: "ADMIN" and arbitrary unapproved roles (HTTP 400).
2. POST /api/v1/auth/google forces role_code to "FARMER" when "ADMIN" or invalid roles are attempted.
3. Allowed registration roles (FARMER, EQUIPMENT_OWNER, PRODUCT_SELLER, DRIVER) are honored.
4. No user creation endpoint grants the ADMIN role under any circumstances.
"""
import unittest
import uuid
import sys
import os
from unittest.mock import AsyncMock, patch, MagicMock

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from main import app
from app.core.limiter import limiter
limiter.enabled = False
from app.core.config import settings
from app.core.constants import ALLOWED_REGISTRATION_ROLES, DEFAULT_REGISTRATION_ROLE
from app.core.database import SessionLocal
from app.models.models import User, Role, UserRole, OTPVerification
from app.utils.auth import decode_token
from app.services import auth_service
from app.schemas.auth import RegisterRequest


class TestRoleWhitelistEnforcement(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.db = SessionLocal()

        # Seed roles if not present
        roles_to_ensure = [
            ("ADMIN", "Administrator"),
            ("FARMER", "Farmer"),
            ("EQUIPMENT_OWNER", "Equipment Owner"),
            ("PRODUCT_SELLER", "Product Seller"),
            ("DRIVER", "Driver"),
        ]
        for code, name in roles_to_ensure:
            existing = cls.db.query(Role).filter(Role.role_code == code).first()
            if not existing:
                cls.db.add(Role(id=str(uuid.uuid4()), role_name=name, role_code=code, is_active=True))
        cls.db.commit()

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def setUp(self):
        self.db.commit()
        self.created_user_ids = []
        self.created_phones = []

    def tearDown(self):
        self.db.commit()
        if self.created_user_ids:
            self.db.query(UserRole).filter(UserRole.user_id.in_(self.created_user_ids)).delete(synchronize_session=False)
            self.db.query(User).filter(User.id.in_(self.created_user_ids)).delete(synchronize_session=False)
        if self.created_phones:
            self.db.query(OTPVerification).filter(OTPVerification.phone.in_(self.created_phones)).delete(synchronize_session=False)
        self.db.commit()

    # =========================================================================
    # 1. Standard Registration Endpoint (POST /api/v1/auth/register)
    # =========================================================================

    def test_register_endpoint_rejects_admin_role(self):
        """POST /api/v1/auth/register with role_code: 'ADMIN' must return 400 Bad Request."""
        email = f"attacker_reg_admin_{uuid.uuid4().hex[:6]}@test.com"
        phone = f"91{uuid.uuid4().int % 100000000:08d}"
        self.created_phones.append(phone)

        res = self.client.post("/api/v1/auth/register", json={
            "first_name": "Attacker",
            "last_name": "AdminAttempt",
            "email": email,
            "phone": phone,
            "password": "Password123!",
            "gender": "OTHER",
            "role_code": "ADMIN"
        })

        self.assertEqual(res.status_code, 400)
        self.assertIn("Invalid role: ADMIN", res.json().get("detail", ""))

        # Verify no user record was persisted in the database
        self.db.commit()
        user_in_db = self.db.query(User).filter(User.email == email).first()
        self.assertIsNone(user_in_db, "User must not be saved when role is rejected")

    def test_register_endpoint_rejects_arbitrary_unapproved_roles(self):
        """POST /api/v1/auth/register with unauthorized role strings must return 400."""
        for unauthorized_role in ["SUPER_ADMIN", "ROOT", "MODERATOR", "MANAGER", ""]:
            email = f"attacker_{uuid.uuid4().hex[:6]}@test.com"
            phone = f"92{uuid.uuid4().int % 100000000:08d}"
            self.created_phones.append(phone)

            res = self.client.post("/api/v1/auth/register", json={
                "first_name": "Attacker",
                "last_name": "User",
                "email": email,
                "phone": phone,
                "password": "Password123!",
                "gender": "MALE",
                "role_code": unauthorized_role
            })

            self.assertEqual(res.status_code, 400, f"Role '{unauthorized_role}' must be rejected")
            self.db.commit()
            self.assertIsNone(self.db.query(User).filter(User.email == email).first())

    # =========================================================================
    # 2. Google OAuth User Creation Endpoint (POST /api/v1/auth/google)
    # =========================================================================

    def test_google_oauth_endpoint_neutralizes_admin_to_farmer(self):
        """POST /api/v1/auth/google with role_code: 'ADMIN' must succeed but force role to 'FARMER'."""
        oauth_email = f"oauth_attacker_admin_{uuid.uuid4().hex[:6]}@test.com"
        google_sub = f"sub_admin_attempt_{uuid.uuid4().hex[:8]}"

        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "aud": settings.GOOGLE_CLIENT_ID or "mock-client-id",
            "azp": settings.GOOGLE_CLIENT_ID or "mock-client-id",
            "email": oauth_email,
            "sub": google_sub,
            "name": "Admin Attacker",
            "picture": "https://example.com/pic.jpg",
        }

        with patch("httpx.AsyncClient.get", new_callable=AsyncMock) as mock_get:
            mock_get.return_value = mock_resp
            res = self.client.post("/api/v1/auth/google", json={
                "credential": "mock_google_id_token",
                "role_code": "ADMIN"
            })

        self.assertEqual(res.status_code, 200, "OAuth flow must complete successfully")
        data = res.json()
        roles_returned = data.get("roles", [])

        # Assert response does NOT grant ADMIN and assigns FARMER
        self.assertNotIn("ADMIN", roles_returned, "ADMIN role must NEVER be granted via Google OAuth")
        self.assertIn("FARMER", roles_returned, "Invalid role must safely default to FARMER")

        # Assert JWT access token claims do NOT include ADMIN
        access_token = data.get("access_token")
        payload = decode_token(access_token)
        self.assertIsNotNone(payload)
        jwt_roles = payload.get("roles", [])
        self.assertNotIn("ADMIN", jwt_roles, "JWT token must not contain ADMIN role")
        self.assertIn("FARMER", jwt_roles, "JWT token must contain FARMER role")

        # Assert database record
        self.db.commit()
        user_in_db = self.db.query(User).filter(User.email == oauth_email).first()
        self.assertIsNotNone(user_in_db, "User must be created in database")
        self.created_user_ids.append(user_in_db.id)

        db_role_codes = [ur.role.role_code for ur in user_in_db.roles if ur.role]
        self.assertNotIn("ADMIN", db_role_codes, "Database user_roles must not grant ADMIN")
        self.assertIn("FARMER", db_role_codes, "Database user_roles must assign FARMER")

    def test_google_oauth_endpoint_neutralizes_arbitrary_unauthorized_role(self):
        """POST /api/v1/auth/google with role_code: 'SUPERUSER' must default to 'FARMER'."""
        oauth_email = f"oauth_attacker_super_{uuid.uuid4().hex[:6]}@test.com"
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "aud": settings.GOOGLE_CLIENT_ID or "mock-client-id",
            "azp": settings.GOOGLE_CLIENT_ID or "mock-client-id",
            "email": oauth_email,
            "sub": f"sub_{uuid.uuid4().hex[:8]}",
            "name": "Superuser Attacker",
            "picture": "https://example.com/pic.jpg",
        }

        with patch("httpx.AsyncClient.get", new_callable=AsyncMock) as mock_get:
            mock_get.return_value = mock_resp
            res = self.client.post("/api/v1/auth/google", json={
                "credential": "mock_google_id_token",
                "role_code": "SUPERUSER"
            })

        self.assertEqual(res.status_code, 200)
        roles_returned = res.json().get("roles", [])
        self.assertNotIn("SUPERUSER", roles_returned)
        self.assertIn("FARMER", roles_returned)

        self.db.commit()
        user_in_db = self.db.query(User).filter(User.email == oauth_email).first()
        self.assertIsNotNone(user_in_db)
        self.created_user_ids.append(user_in_db.id)
        db_role_codes = [ur.role.role_code for ur in user_in_db.roles if ur.role]
        self.assertNotIn("SUPERUSER", db_role_codes)
        self.assertIn("FARMER", db_role_codes)

    def test_google_oauth_endpoint_defaults_to_farmer_when_role_missing(self):
        """POST /api/v1/auth/google with null or missing role_code defaults to 'FARMER'."""
        oauth_email = f"oauth_none_role_{uuid.uuid4().hex[:6]}@test.com"
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "aud": settings.GOOGLE_CLIENT_ID or "mock-client-id",
            "azp": settings.GOOGLE_CLIENT_ID or "mock-client-id",
            "email": oauth_email,
            "sub": f"sub_{uuid.uuid4().hex[:8]}",
            "name": "Default User",
            "picture": "https://example.com/pic.jpg",
        }

        with patch("httpx.AsyncClient.get", new_callable=AsyncMock) as mock_get:
            mock_get.return_value = mock_resp
            res = self.client.post("/api/v1/auth/google", json={
                "credential": "mock_google_id_token"
            })

        self.assertEqual(res.status_code, 200)
        roles_returned = res.json().get("roles", [])
        self.assertIn("FARMER", roles_returned)

        self.db.commit()
        user_in_db = self.db.query(User).filter(User.email == oauth_email).first()
        self.assertIsNotNone(user_in_db)
        self.created_user_ids.append(user_in_db.id)

    def test_google_oauth_endpoint_honors_allowed_registration_roles(self):
        """POST /api/v1/auth/google with valid allowed roles correctly grants requested role."""
        for role_code in ALLOWED_REGISTRATION_ROLES:
            oauth_email = f"oauth_legit_{role_code.lower()}_{uuid.uuid4().hex[:6]}@test.com"
            mock_resp = MagicMock()
            mock_resp.status_code = 200
            mock_resp.json.return_value = {
                "aud": settings.GOOGLE_CLIENT_ID or "mock-client-id",
                "azp": settings.GOOGLE_CLIENT_ID or "mock-client-id",
                "email": oauth_email,
                "sub": f"sub_{uuid.uuid4().hex[:8]}",
                "name": f"Legit {role_code}",
                "picture": "https://example.com/pic.jpg",
            }

            with patch("httpx.AsyncClient.get", new_callable=AsyncMock) as mock_get:
                mock_get.return_value = mock_resp
                res = self.client.post("/api/v1/auth/google", json={
                    "credential": "mock_google_id_token",
                    "role_code": role_code
                })

            self.assertEqual(res.status_code, 200)
            roles_returned = res.json().get("roles", [])
            self.assertIn(role_code, roles_returned, f"Role {role_code} should be assigned")

            self.db.commit()
            user_in_db = self.db.query(User).filter(User.email == oauth_email).first()
            self.assertIsNotNone(user_in_db)
            self.created_user_ids.append(user_in_db.id)
            db_role_codes = [ur.role.role_code for ur in user_in_db.roles if ur.role]
            self.assertIn(role_code, db_role_codes)

    # =========================================================================
    # 3. Direct Service-Level Validation
    # =========================================================================

    def test_direct_service_layer_rejects_admin(self):
        """Direct invocation of auth_service methods with 'ADMIN' must never grant ADMIN."""
        import asyncio
        from fastapi import HTTPException

        # 1. register_user must raise HTTPException 400
        reg_data = RegisterRequest(
            first_name="Service",
            last_name="Test",
            email=f"svc_{uuid.uuid4().hex[:6]}@test.com",
            phone=f"93{uuid.uuid4().int % 100000000:08d}",
            password="Password123!",
            gender="OTHER",
            role_code="ADMIN"
        )
        with self.assertRaises(HTTPException) as ctx:
            asyncio.run(auth_service.register_user(reg_data, self.db))
        self.assertEqual(ctx.exception.status_code, 400)

        # 2. authenticate_google_user with role_code='ADMIN' must sanitize to FARMER
        svc_email = f"svc_oauth_{uuid.uuid4().hex[:6]}@test.com"
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "aud": settings.GOOGLE_CLIENT_ID or "mock-client-id",
            "azp": settings.GOOGLE_CLIENT_ID or "mock-client-id",
            "email": svc_email,
            "sub": f"sub_{uuid.uuid4().hex[:8]}",
            "name": "Service OAuth User",
            "picture": "https://example.com/pic.jpg",
        }
        with patch("httpx.AsyncClient.get", new_callable=AsyncMock) as mock_get:
            mock_get.return_value = mock_resp
            token_resp = asyncio.run(auth_service.authenticate_google_user("mock_token", "ADMIN", self.db))

        self.assertNotIn("ADMIN", token_resp.roles)
        self.assertIn("FARMER", token_resp.roles)
        self.created_user_ids.append(token_resp.user_id)


if __name__ == "__main__":
    unittest.main()
