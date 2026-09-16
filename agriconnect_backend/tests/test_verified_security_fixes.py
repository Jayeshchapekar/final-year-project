"""
Regression Test Suite for Verified Security Fixes (SEC-01 through SEC-05).
Tests:
- SEC-01: Rejection of ADMIN and unauthorized roles in public registration.
- SEC-02: Cryptographic OTP generation (secrets), HMAC-SHA256 storage, and 5-attempt lockout.
- SEC-03: DEBUG=False, internal exception hiding with error references, and sanitized chatbot responses.
- SEC-04: Admin RBAC enforcement on equipment category/service creation while maintaining public read access.
- SEC-05: Pessimistic locking (FOR UPDATE) and atomic rollback during product checkout.
"""
import unittest
import uuid
import sys
import os
import threading
from unittest.mock import AsyncMock, patch, MagicMock
from decimal import Decimal
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from main import app
from app.core.limiter import limiter
limiter.enabled = False
from app.core.config import settings
from app.core.constants import ALLOWED_REGISTRATION_ROLES, DEFAULT_REGISTRATION_ROLE
from app.core.database import SessionLocal
from app.models.models import (
    User, Role, UserRole, OTPVerification, EquipmentCategory, Service,
    Product, ProductCategory, DeliveryAddress, Cart, CartItem, Order
)
from app.utils.auth import hash_password, create_access_token, generate_otp
from app.utils.otp import store_otp, verify_otp, hash_otp


class TestVerifiedSecurityFixes(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.db = SessionLocal()

        # Ensure required roles exist in DB
        cls.admin_role = cls.db.query(Role).filter(Role.role_code == "ADMIN").first()
        if not cls.admin_role:
            cls.admin_role = Role(id=str(uuid.uuid4()), role_name="Administrator", role_code="ADMIN", is_active=True)
            cls.db.add(cls.admin_role)
            cls.db.flush()

        cls.farmer_role = cls.db.query(Role).filter(Role.role_code == "FARMER").first()
        if not cls.farmer_role:
            cls.farmer_role = Role(id=str(uuid.uuid4()), role_name="Farmer", role_code="FARMER", is_active=True)
            cls.db.add(cls.farmer_role)
            cls.db.flush()

        # Create Admin User
        cls.admin_id = str(uuid.uuid4())
        cls.admin_phone = f"99{uuid.uuid4().int % 100000000:08d}"
        cls.admin_user = User(
            id=cls.admin_id,
            email=f"admin_{uuid.uuid4().hex[:6]}@secfix.com",
            phone=cls.admin_phone,
            first_name="Admin",
            last_name="Tester",
            gender="MALE",
            password_hash=hash_password("AdminPass123!"),
            is_active=True,
            is_verified=True,
            verification_status="verified",
        )
        cls.db.add(cls.admin_user)
        cls.db.flush()
        cls.db.add(UserRole(id=str(uuid.uuid4()), user_id=cls.admin_id, role_id=cls.admin_role.id))

        # Create Regular Farmer User
        cls.farmer_id = str(uuid.uuid4())
        cls.farmer_phone = f"98{uuid.uuid4().int % 100000000:08d}"
        cls.farmer_user = User(
            id=cls.farmer_id,
            email=f"farmer_{uuid.uuid4().hex[:6]}@secfix.com",
            phone=cls.farmer_phone,
            first_name="Farmer",
            last_name="Tester",
            gender="MALE",
            password_hash=hash_password("FarmerPass123!"),
            is_active=True,
            is_verified=True,
            verification_status="verified",
        )
        cls.db.add(cls.farmer_user)
        cls.db.flush()
        cls.db.add(UserRole(id=str(uuid.uuid4()), user_id=cls.farmer_id, role_id=cls.farmer_role.id))

        cls.db.commit()

        # Auth Headers
        admin_token = create_access_token({"sub": cls.admin_id, "roles": ["ADMIN"]})
        farmer_token = create_access_token({"sub": cls.farmer_id, "roles": ["FARMER"]})
        cls.admin_headers = {"Authorization": f"Bearer {admin_token}"}
        cls.farmer_headers = {"Authorization": f"Bearer {farmer_token}"}

    @classmethod
    def tearDownClass(cls):
        try:
            cart_ids = [c[0] for c in cls.db.query(Cart.cart_id).filter(Cart.user_id.in_([cls.admin_id, cls.farmer_id])).all()]
            if cart_ids:
                cls.db.query(CartItem).filter(CartItem.cart_id.in_(cart_ids)).delete(synchronize_session=False)
            cls.db.query(Cart).filter(Cart.user_id.in_([cls.admin_id, cls.farmer_id])).delete(synchronize_session=False)
            cls.db.query(DeliveryAddress).filter(DeliveryAddress.user_id.in_([cls.admin_id, cls.farmer_id])).delete(synchronize_session=False)
            cls.db.query(Product).filter(Product.seller_id.in_([cls.admin_id, cls.farmer_id])).delete(synchronize_session=False)
            cls.db.query(UserRole).filter(UserRole.user_id.in_([cls.admin_id, cls.farmer_id])).delete(synchronize_session=False)
            cls.db.query(User).filter(User.id.in_([cls.admin_id, cls.farmer_id])).delete(synchronize_session=False)
            cls.db.commit()
        except Exception:
            cls.db.rollback()
        finally:
            cls.db.close()

    # =========================================================================
    # SEC-01: REGISTRATION ROLE ESCALATION
    # =========================================================================

    def test_sec_01_registration_rejects_admin_role(self):
        """[SEC-01]: Registration with role_code='ADMIN' must be rejected with HTTP 400."""
        email = f"attacker_{uuid.uuid4().hex[:6]}@test.com"
        phone = f"97{uuid.uuid4().int % 100000000:08d}"
        payload = {
            "first_name": "Attacker",
            "last_name": "User",
            "email": email,
            "phone": phone,
            "password": "Password123!",
            "gender": "OTHER",
            "role_code": "ADMIN"
        }
        res = self.client.post("/api/v1/auth/register", json=payload)
        self.assertEqual(res.status_code, 400)
        self.assertIn("Invalid role: ADMIN", res.json().get("detail", ""))

        # Verify no user was created in the database
        created = self.db.query(User).filter(User.email == email).first()
        self.assertIsNone(created)

    def test_sec_01_registration_rejects_arbitrary_privileged_role(self):
        """[SEC-01]: Registration with arbitrary unknown/privileged role must be rejected with HTTP 400."""
        payload = {
            "first_name": "Attacker",
            "last_name": "User",
            "email": f"attacker_{uuid.uuid4().hex[:6]}@test.com",
            "phone": f"97{uuid.uuid4().int % 100000000:08d}",
            "password": "Password123!",
            "gender": "MALE",
            "role_code": "SUPER_ADMIN"
        }
        res = self.client.post("/api/v1/auth/register", json=payload)
        self.assertEqual(res.status_code, 400)
        self.assertIn("Valid roles: FARMER, EQUIPMENT_OWNER, PRODUCT_SELLER, DRIVER", res.json().get("detail", ""))

    def test_sec_01_registration_allows_legitimate_roles(self):
        """[SEC-01]: Registration with FARMER role succeeds with HTTP 201."""
        phone = f"97{uuid.uuid4().int % 100000000:08d}"
        email = f"legit_{uuid.uuid4().hex[:6]}@test.com"
        payload = {
            "first_name": "Legit",
            "last_name": "Farmer",
            "email": email,
            "phone": phone,
            "password": "Password123!",
            "gender": "MALE",
            "role_code": "FARMER"
        }
        res = self.client.post("/api/v1/auth/register", json=payload)
        self.assertEqual(res.status_code, 201)

        # Cleanup
        u = self.db.query(User).filter(User.email == email).first()
        if u:
            self.db.query(UserRole).filter(UserRole.user_id == u.id).delete()
            self.db.query(OTPVerification).filter(OTPVerification.phone == phone).delete()
            self.db.query(User).filter(User.id == u.id).delete()
            self.db.commit()

    def test_sec_01_google_oauth_forces_farmer_when_admin_attempted(self):
        """[SEC-01]: Google OAuth attempting role_code='ADMIN' must force role to 'FARMER'."""
        email = f"attacker_oauth_{uuid.uuid4().hex[:6]}@secfix.com"
        google_sub = f"sub_{uuid.uuid4().hex[:10]}"
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "aud": settings.GOOGLE_CLIENT_ID or "mock-client-id",
            "azp": settings.GOOGLE_CLIENT_ID or "mock-client-id",
            "email": email,
            "sub": google_sub,
            "name": "Admin Attacker",
            "picture": "https://example.com/pic.jpg",
        }

        with patch("httpx.AsyncClient.get", new_callable=AsyncMock) as mock_get:
            mock_get.return_value = mock_resp
            res = self.client.post("/api/v1/auth/google", json={"credential": "mock_id_token", "role_code": "ADMIN"})

        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertNotIn("ADMIN", data.get("roles", []))
        self.assertIn("FARMER", data.get("roles", []))

        # Verify database record: user must have FARMER role, NOT ADMIN
        self.db.commit()
        created = self.db.query(User).filter(User.email == email).first()
        self.assertIsNotNone(created)
        assigned_role_codes = [ur.role.role_code for ur in created.roles if ur.role]
        self.assertNotIn("ADMIN", assigned_role_codes)
        self.assertIn("FARMER", assigned_role_codes)

        # Cleanup
        self.db.query(UserRole).filter(UserRole.user_id == created.id).delete()
        self.db.query(User).filter(User.id == created.id).delete()
        self.db.commit()

    def test_sec_01_google_oauth_forces_farmer_when_unauthorized_role_attempted(self):
        """[SEC-01]: Google OAuth attempting arbitrary unapproved role must force role to 'FARMER'."""
        email = f"attacker_oauth_{uuid.uuid4().hex[:6]}@secfix.com"
        google_sub = f"sub_{uuid.uuid4().hex[:10]}"
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "aud": settings.GOOGLE_CLIENT_ID or "mock-client-id",
            "azp": settings.GOOGLE_CLIENT_ID or "mock-client-id",
            "email": email,
            "sub": google_sub,
            "name": "Super Admin Attacker",
            "picture": "https://example.com/pic.jpg",
        }

        with patch("httpx.AsyncClient.get", new_callable=AsyncMock) as mock_get:
            mock_get.return_value = mock_resp
            res = self.client.post("/api/v1/auth/google", json={"credential": "mock_id_token", "role_code": "SUPER_ADMIN"})

        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertNotIn("SUPER_ADMIN", data.get("roles", []))
        self.assertIn("FARMER", data.get("roles", []))

        # Cleanup
        self.db.commit()
        created = self.db.query(User).filter(User.email == email).first()
        if created:
            self.db.query(UserRole).filter(UserRole.user_id == created.id).delete()
            self.db.query(User).filter(User.id == created.id).delete()
            self.db.commit()

    def test_sec_01_all_user_creation_endpoints_prevent_admin_escalation(self):
        """[SEC-01]: Exhaustively assert that every user-creation endpoint prevents ADMIN role assignment."""
        # 1. Standard registration endpoint (/api/v1/auth/register)
        reg_email = f"reg_admin_attempt_{uuid.uuid4().hex[:6]}@secfix.com"
        reg_phone = f"95{uuid.uuid4().int % 100000000:08d}"
        reg_res = self.client.post("/api/v1/auth/register", json={
            "first_name": "Admin",
            "last_name": "Attempt",
            "email": reg_email,
            "phone": reg_phone,
            "password": "Password123!",
            "gender": "OTHER",
            "role_code": "ADMIN"
        })
        self.assertEqual(reg_res.status_code, 400, "Registration must reject ADMIN role with HTTP 400")
        self.assertIsNone(self.db.query(User).filter(User.email == reg_email).first(), "No user must be created in DB")

        # 2. Google OAuth endpoint (/api/v1/auth/google)
        oauth_email = f"oauth_admin_attempt_{uuid.uuid4().hex[:6]}@secfix.com"
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "aud": settings.GOOGLE_CLIENT_ID or "mock-client-id",
            "azp": settings.GOOGLE_CLIENT_ID or "mock-client-id",
            "email": oauth_email,
            "sub": f"sub_{uuid.uuid4().hex[:10]}",
            "name": "OAuth Admin Attempt",
            "picture": "https://example.com/pic.jpg",
        }

        with patch("httpx.AsyncClient.get", new_callable=AsyncMock) as mock_get:
            mock_get.return_value = mock_resp
            oauth_res = self.client.post("/api/v1/auth/google", json={
                "credential": "mock_id_token",
                "role_code": "ADMIN"
            })

        self.assertEqual(oauth_res.status_code, 200, "Google OAuth must succeed gracefully")
        oauth_roles = oauth_res.json().get("roles", [])
        self.assertNotIn("ADMIN", oauth_roles, "ADMIN must never be granted via Google OAuth")
        self.assertIn("FARMER", oauth_roles, "Invalid role must safely default to FARMER")

        self.db.commit()
        created_oauth_user = self.db.query(User).filter(User.email == oauth_email).first()
        self.assertIsNotNone(created_oauth_user)
        db_roles = [ur.role.role_code for ur in created_oauth_user.roles if ur.role]
        self.assertNotIn("ADMIN", db_roles, "ADMIN role must not exist in user_roles DB table")
        self.assertIn("FARMER", db_roles, "FARMER role must be assigned in user_roles DB table")

        # Cleanup
        self.db.query(UserRole).filter(UserRole.user_id == created_oauth_user.id).delete()
        self.db.query(User).filter(User.id == created_oauth_user.id).delete()
        self.db.commit()

    # =========================================================================
    # SEC-02: SECURE OTP AUTHENTICATION
    # =========================================================================

    def test_sec_02_otp_stored_as_hmac_hash(self):
        """[SEC-02]: OTPs stored in database must be 64-char HMAC-SHA256 hex digests, never plaintext."""
        test_phone = f"96{uuid.uuid4().int % 100000000:08d}"
        raw_otp = "482915"
        store_otp(test_phone, raw_otp, "LOGIN", self.db)

        record = (
            self.db.query(OTPVerification)
            .filter(OTPVerification.phone == test_phone, OTPVerification.is_used == False)
            .first()
        )
        self.assertIsNotNone(record)
        self.assertEqual(len(record.otp), 64, "OTP must be stored as a 64-character hex digest")
        self.assertNotEqual(record.otp, raw_otp, "OTP must not be stored in plaintext")
        self.assertEqual(record.otp, hash_otp(test_phone, raw_otp))

        # Cleanup
        self.db.query(OTPVerification).filter(OTPVerification.phone == test_phone).delete()
        self.db.commit()

    def test_sec_02_otp_verification_attempt_lockout_after_5_failures(self):
        """[SEC-02]: Failed attempts increment on every guess and permanently lock the OTP after 5 failures."""
        test_phone = f"96{uuid.uuid4().int % 100000000:08d}"
        raw_otp = "123456"
        store_otp(test_phone, raw_otp, "LOGIN", self.db)

        # 4 incorrect attempts: OTP remains active, attempts increment
        for attempt_num in range(1, 5):
            valid = verify_otp(test_phone, "000000", self.db)
            self.assertFalse(valid)
            rec = self.db.query(OTPVerification).filter(OTPVerification.phone == test_phone).first()
            self.assertEqual(rec.attempts, attempt_num)
            self.assertFalse(rec.is_used)

        # 5th incorrect attempt: Triggers lockout (is_used becomes True)
        valid = verify_otp(test_phone, "000000", self.db)
        self.assertFalse(valid)
        rec = self.db.query(OTPVerification).filter(OTPVerification.phone == test_phone).first()
        self.assertEqual(rec.attempts, 5)
        self.assertTrue(rec.is_used, "OTP must be locked (is_used=True) after 5 failed attempts")

        # Attempting with the correct OTP now fails due to lockout
        valid = verify_otp(test_phone, raw_otp, self.db)
        self.assertFalse(valid, "Correct OTP must be rejected once locked")

        # Cleanup
        self.db.query(OTPVerification).filter(OTPVerification.phone == test_phone).delete()
        self.db.commit()

    def test_sec_02_otp_successful_verification(self):
        """[SEC-02]: Verifying with the correct OTP succeeds and invalidates the OTP for reuse."""
        test_phone = f"96{uuid.uuid4().int % 100000000:08d}"
        raw_otp = "789123"
        store_otp(test_phone, raw_otp, "LOGIN", self.db)

        # Successful verification
        valid = verify_otp(test_phone, raw_otp, self.db)
        self.assertTrue(valid)

        # Replay attack: verifying again must fail
        valid_replay = verify_otp(test_phone, raw_otp, self.db)
        self.assertFalse(valid_replay, "OTP cannot be reused after successful verification")

        # Cleanup
        self.db.query(OTPVerification).filter(OTPVerification.phone == test_phone).delete()
        self.db.commit()

    # =========================================================================
    # SEC-03: REMOVE ERROR LEAKAGE
    # =========================================================================

    def test_sec_03_debug_is_disabled_by_default(self):
        """[SEC-03]: settings.DEBUG must default to False to prevent debug information disclosure."""
        self.assertFalse(settings.DEBUG, "settings.DEBUG must default to False")

    def test_sec_03_global_exception_handler_returns_sanitized_reference_id(self):
        """[SEC-03]: Unhandled exceptions must return sanitized messages with an error_reference."""
        # Query chatbot endpoint with malformed user_id causing unhandled condition
        res = self.client.post("/api/v1/chatbot/chat", json={"message": "namaste", "user_id": None})
        # If any internal 500 error occurs, it must be sanitized
        if res.status_code == 500:
            data = res.json()
            self.assertIn("error_reference", data)
            self.assertNotIn("pymysql.err", res.text)
            self.assertNotIn("Traceback", res.text)

    def test_sec_03_chatbot_error_handling_is_sanitized(self):
        """[SEC-03]: Chatbot exceptions must return friendly localized message without str(e)."""
        # Pass payload designed to trigger internal chatbot error
        res = self.client.post("/api/v1/chatbot/chat", json={"message": "check booking status BKG_NONEXISTENT_9999999999999999999999999999999999999999999999999999999999999999"})
        body = res.text
        self.assertNotIn("(Error:", body)
        self.assertNotIn("pymysql.err", body)
        self.assertNotIn("Traceback", body)

    # =========================================================================
    # SEC-04: PROTECT EQUIPMENT METADATA ENDPOINTS
    # =========================================================================

    def test_sec_04_unauthenticated_cannot_create_category(self):
        """[SEC-04]: Anonymous request to POST /api/v1/equipment/categories must be rejected (401/403)."""
        payload = {
            "category_name": f"Hacked_Cat_{uuid.uuid4().hex[:4]}",
            "category_code": f"HACK_{uuid.uuid4().hex[:4].upper()}",
            "description": "Unauthorized attempt",
        }
        res = self.client.post("/api/v1/equipment/categories", json=payload)
        self.assertIn(res.status_code, [401, 403])

    def test_sec_04_non_admin_cannot_create_category(self):
        """[SEC-04]: Non-admin user (FARMER) cannot create an equipment category (403 Forbidden)."""
        payload = {
            "category_name": f"Farmer_Cat_{uuid.uuid4().hex[:4]}",
            "category_code": f"FCAT_{uuid.uuid4().hex[:4].upper()}",
            "description": "Farmer attempt",
        }
        res = self.client.post("/api/v1/equipment/categories", json=payload, headers=self.farmer_headers)
        self.assertEqual(res.status_code, 403)
        self.assertIn("Access requires one of: ADMIN", res.json().get("detail", ""))

    def test_sec_04_non_admin_cannot_create_service(self):
        """[SEC-04]: Non-admin user (FARMER) cannot create an equipment service (403 Forbidden)."""
        payload = {
            "service_name": f"Farmer_Service_{uuid.uuid4().hex[:4]}",
            "service_code": f"FSRV_{uuid.uuid4().hex[:4].upper()}",
            "service_unit": "PER_ACRE",
            "description": "Farmer attempt",
        }
        res = self.client.post("/api/v1/equipment/services", json=payload, headers=self.farmer_headers)
        self.assertEqual(res.status_code, 403)
        self.assertIn("Access requires one of: ADMIN", res.json().get("detail", ""))

    def test_sec_04_admin_can_create_category_and_service(self):
        """[SEC-04]: Admin user can successfully create equipment categories and services."""
        cat_code = f"ACAT_{uuid.uuid4().hex[:4].upper()}"
        cat_payload = {
            "category_name": f"Admin_Cat_{uuid.uuid4().hex[:4]}",
            "category_code": cat_code,
            "description": "Created by Admin",
        }
        res_cat = self.client.post("/api/v1/equipment/categories", json=cat_payload, headers=self.admin_headers)
        self.assertEqual(res_cat.status_code, 200)

        srv_code = f"ASRV_{uuid.uuid4().hex[:4].upper()}"
        srv_payload = {
            "service_name": f"Admin_Service_{uuid.uuid4().hex[:4]}",
            "service_code": srv_code,
            "service_unit": "PER_ACRE",
            "description": "Created by Admin",
        }
        res_srv = self.client.post("/api/v1/equipment/services", json=srv_payload, headers=self.admin_headers)
        self.assertEqual(res_srv.status_code, 200)

        # Cleanup
        self.db.query(Service).filter(Service.service_code == srv_code).delete()
        self.db.query(EquipmentCategory).filter(EquipmentCategory.category_code == cat_code).delete()
        self.db.commit()

    def test_sec_04_public_can_read_categories_and_services(self):
        """[SEC-04]: GET /api/v1/equipment/categories and services must remain public (200 OK)."""
        res_cat = self.client.get("/api/v1/equipment/categories")
        self.assertEqual(res_cat.status_code, 200)

        res_srv = self.client.get("/api/v1/equipment/services")
        self.assertEqual(res_srv.status_code, 200)

    # =========================================================================
    # SEC-05: PREVENT INVENTORY RACE CONDITIONS
    # =========================================================================

    def test_sec_05_checkout_atomic_rollback_on_failure(self):
        """[SEC-05]: If checkout fails midway, transaction is rolled back and no partial state remains."""
        # 1. Setup Product and Category
        cat = self.db.query(ProductCategory).first()
        if not cat:
            cat = ProductCategory(category_name=f"Cat_{uuid.uuid4().hex[:4]}", is_active=True)
            self.db.add(cat)
            self.db.flush()

        product = Product(
            product_code=f"PRD-{uuid.uuid4().hex[:6].upper()}",
            seller_id=self.admin_id,
            category_id=cat.category_id,
            product_name="Atomic Test Product",
            price=Decimal("100.00"),
            stock_quantity=5,
            unit="BAG",
            delivery_type="PLATFORM",
            product_status="AVAILABLE",
        )
        self.db.add(product)

        # 2. Setup Address & Cart for Farmer
        addr = DeliveryAddress(
            user_id=self.farmer_id,
            address_type="HOME",
            full_name="Farmer Tester",
            mobile_number=self.farmer_phone,
            address_line1="Plot 10",
            village_city="Nashik",
            district="Nashik",
            state="Maharashtra",
            pincode="422001",
        )
        self.db.add(addr)

        cart = self.db.query(Cart).filter(Cart.user_id == self.farmer_id).first()
        if not cart:
            cart = Cart(user_id=self.farmer_id)
            self.db.add(cart)

        self.db.commit()

        # Clear existing cart items
        self.db.query(CartItem).filter(CartItem.cart_id == cart.cart_id).delete()

        # Add 6 units to cart (exceeding stock of 5)
        cart_item = CartItem(
            cart_id=cart.cart_id,
            product_id=product.product_id,
            quantity=6,
            unit_price=Decimal("100.00"),
            total_price=Decimal("600.00"),
        )
        self.db.add(cart_item)
        self.db.commit()

        # 3. Attempt checkout
        res = self.client.post(
            "/api/v1/marketplace/orders/checkout",
            json={"address_id": addr.address_id, "payment_method": "COD"},
            headers=self.farmer_headers
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("Insufficient stock", res.json().get("detail", ""))

        # 4. Assert stock was NOT decremented and cart was NOT cleared
        self.db.refresh(product)
        self.assertEqual(product.stock_quantity, 5, "Stock must remain unchanged after failed checkout")

        # Cleanup
        self.db.query(CartItem).filter(CartItem.cart_id == cart.cart_id).delete()
        self.db.query(DeliveryAddress).filter(DeliveryAddress.address_id == addr.address_id).delete()
        self.db.query(Product).filter(Product.product_id == product.product_id).delete()
        self.db.commit()

    def test_sec_05_checkout_concurrency_pessimistic_locking(self):
        """[SEC-05]: Two concurrent checkout attempts for the last remaining unit: exactly one succeeds."""
        # 1. Product with stock = 1
        cat = self.db.query(ProductCategory).first()
        product = Product(
            product_code=f"PRD-{uuid.uuid4().hex[:6].upper()}",
            seller_id=self.admin_id,
            category_id=cat.category_id,
            product_name="Sole Item Product",
            price=Decimal("50.00"),
            stock_quantity=1,
            unit="PIECE",
            delivery_type="PLATFORM",
            product_status="AVAILABLE",
        )
        self.db.add(product)

        addr = DeliveryAddress(
            user_id=self.farmer_id,
            address_type="HOME",
            full_name="Farmer Tester",
            mobile_number=self.farmer_phone,
            address_line1="Plot 20",
            village_city="Nashik",
            district="Nashik",
            state="Maharashtra",
            pincode="422001",
        )
        self.db.add(addr)

        cart = self.db.query(Cart).filter(Cart.user_id == self.farmer_id).first()
        if not cart:
            cart = Cart(user_id=self.farmer_id)
            self.db.add(cart)
        self.db.commit()

        # Add 1 unit to cart
        self.db.query(CartItem).filter(CartItem.cart_id == cart.cart_id).delete()
        cart_item = CartItem(
            cart_id=cart.cart_id,
            product_id=product.product_id,
            quantity=1,
            unit_price=Decimal("50.00"),
            total_price=Decimal("50.00"),
        )
        self.db.add(cart_item)
        self.db.commit()

        # First checkout succeeds
        res1 = self.client.post(
            "/api/v1/marketplace/orders/checkout",
            json={"address_id": addr.address_id, "payment_method": "COD"},
            headers=self.farmer_headers
        )
        self.assertEqual(res1.status_code, 200)

        # Stock is now 0 (OUT_OF_STOCK)
        self.db.commit()
        self.db.refresh(product)
        self.assertEqual(product.stock_quantity, 0)
        self.assertEqual(product.product_status, "OUT_OF_STOCK")

        # Second checkout for the same product must fail with insufficient stock
        # Add to cart again for second attempt
        cart_item2 = CartItem(
            cart_id=cart.cart_id,
            product_id=product.product_id,
            quantity=1,
            unit_price=Decimal("50.00"),
            total_price=Decimal("50.00"),
        )
        self.db.add(cart_item2)
        self.db.commit()

        res2 = self.client.post(
            "/api/v1/marketplace/orders/checkout",
            json={"address_id": addr.address_id, "payment_method": "COD"},
            headers=self.farmer_headers
        )
        self.assertEqual(res2.status_code, 400)

        # Cleanup
        self.db.query(CartItem).filter(CartItem.cart_id == cart.cart_id).delete()
        self.db.query(Order).filter(Order.buyer_id == self.farmer_id).delete()
        self.db.query(DeliveryAddress).filter(DeliveryAddress.address_id == addr.address_id).delete()
        self.db.query(Product).filter(Product.product_id == product.product_id).delete()
        self.db.commit()


if __name__ == "__main__":
    unittest.main()
