"""
Comprehensive Regression Test Suite for Verified Rate Limiting & Account Lockout
================================================================================
Validates:
- RL-01: Password Login SlowAPI 5/min IP limit, progressive 5-attempt account lockout via login_attempts table, Retry-After header.
- RL-02: Registration SlowAPI 3/hour per-IP limit, Sybil defense, RFC 6585 429 response.
- RL-03: OTP Protection (send-otp per-phone 5/hr + per-IP 10/hr SMS pumping defense) with Retry-After header.
- RL-04: Verify OTP SlowAPI 10/min rate limit with Retry-After header.
- RL-05: Chatbot dual-tier rate limiting (15/min anonymous vs 60/min authenticated).
- RL-06: Crop Doctor (10/min) and Weather (30/min) quota exhaustion protection.
"""
import os
import sys
import uuid
import time
import unittest
from datetime import datetime, timezone, timedelta

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from main import app
from app.core.config import settings
from app.core.database import SessionLocal
from app.core.limiter import limiter
from app.models.models import User, Role, UserRole, OTPVerification, LoginAttempt
from app.utils.auth import hash_password, create_access_token


class TestVerifiedRateLimiting(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.db = SessionLocal()
        cls.created_user_ids = []
        cls.created_phones = []

        # Ensure required roles exist
        cls.farmer_role = cls.db.query(Role).filter(Role.role_code == "FARMER").first()
        if not cls.farmer_role:
            cls.farmer_role = Role(id=str(uuid.uuid4()), role_name="Farmer", role_code="FARMER", is_active=True)
            cls.db.add(cls.farmer_role)
            cls.db.commit()

        # Create primary test user
        cls.test_phone = f"99{uuid.uuid4().int % 100000000:08d}"
        cls.test_password = "CorrectPassword123!"
        cls.test_user = User(
            id=str(uuid.uuid4()),
            first_name="RateLimit",
            last_name="Tester",
            email=f"tester_{uuid.uuid4().hex[:6]}@test.com",
            phone=cls.test_phone,
            gender="MALE",
            password_hash=hash_password(cls.test_password),
            is_active=True,
            is_verified=True,
            verification_status="verified",
        )
        cls.db.add(cls.test_user)
        cls.db.commit()
        cls.created_user_ids.append(cls.test_user.id)
        cls.created_phones.append(cls.test_phone)

        # Create JWT access token for authenticated tests
        cls.access_token = create_access_token({"sub": cls.test_user.id, "roles": ["FARMER"]})

    @classmethod
    def tearDownClass(cls):
        for uid in cls.created_user_ids:
            try:
                cls.db.query(UserRole).filter(UserRole.user_id == uid).delete()
                cls.db.query(User).filter(User.id == uid).delete()
            except Exception:
                cls.db.rollback()

        for phone in cls.created_phones:
            try:
                cls.db.query(OTPVerification).filter(OTPVerification.phone == phone).delete()
                cls.db.query(LoginAttempt).filter(LoginAttempt.phone == phone).delete()
            except Exception:
                cls.db.rollback()

        cls.db.commit()
        cls.db.close()

    def test_01_rl01_password_login_ip_rate_limiting(self):
        """RL-01: Verify SlowAPI enforces 5 req/min per IP on login and returns 429 with Retry-After."""
        test_ip = f"192.0.2.{uuid.uuid4().int % 250 + 1}"
        isolated_phone = f"90{uuid.uuid4().int % 100000000:08d}"
        statuses = []
        retry_after_headers = []

        # Send 6 rapid requests from test_ip
        for i in range(6):
            resp = self.client.post(
                "/api/v1/auth/login/password",
                json={"phone": isolated_phone, "password": f"wrong_{i}"},
                headers={"X-Forwarded-For": test_ip}
            )
            statuses.append(resp.status_code)
            if resp.status_code == 429:
                retry_after_headers.append(resp.headers.get("Retry-After"))

        # The 6th request from this IP must trigger 429 Too Many Requests
        self.assertIn(429, statuses, f"Expected 429 from IP burst. Received: {statuses}")
        self.assertEqual(statuses[5], 429)
        self.assertTrue(len(retry_after_headers) > 0, "429 response must include Retry-After header")
        self.assertTrue(int(retry_after_headers[0]) > 0, "Retry-After header must be positive integer seconds")

    def test_02_rl01_progressive_account_lockout_dedicated_table(self):
        """RL-01: Verify 5 failed logins triggers lockout in login_attempts table with 429 and Retry-After."""
        lockout_phone = f"98{uuid.uuid4().int % 100000000:08d}"
        lockout_user = User(
            id=str(uuid.uuid4()),
            first_name="Lockout",
            last_name="TestUser",
            email=f"lockout_{uuid.uuid4().hex[:6]}@test.com",
            phone=lockout_phone,
            gender="FEMALE",
            password_hash=hash_password("ValidPassword123!"),
            is_active=True,
            is_verified=True,
        )
        self.db.add(lockout_user)
        self.db.commit()
        self.created_user_ids.append(lockout_user.id)
        self.created_phones.append(lockout_phone)

        # Send 5 failed attempts across different IPs (to isolate account lockout from IP limit)
        for i in range(5):
            diff_ip = f"198.51.100.{i + 1}"
            resp = self.client.post(
                "/api/v1/auth/login/password",
                json={"phone": lockout_phone, "password": f"bad_password_{i}"},
                headers={"X-Forwarded-For": diff_ip}
            )
            if i < 4:
                self.assertEqual(resp.status_code, 401, f"Attempt {i+1} should return 401")
            else:
                # 5th failed attempt triggers account lockout
                self.assertEqual(resp.status_code, 429, f"Attempt 5 should trigger lockout 429")
                self.assertIn("Retry-After", resp.headers)
                self.assertIn("Account temporarily locked", resp.json()["detail"])

        # Check login_attempts table directly using a fresh database session
        query_db = SessionLocal()
        attempt_record = query_db.query(LoginAttempt).filter(LoginAttempt.phone == lockout_phone).first()
        self.assertIsNotNone(attempt_record, "login_attempts record must be created")
        self.assertGreaterEqual(attempt_record.failed_attempts, 5)
        self.assertIsNotNone(attempt_record.locked_until, "locked_until timestamp must be set")
        self.assertGreater(attempt_record.locked_until, datetime.now(timezone.utc).replace(tzinfo=None))
        query_db.close()

        # 6th attempt even with correct password must be rejected with 429 while locked
        blocked_resp = self.client.post(
            "/api/v1/auth/login/password",
            json={"phone": lockout_phone, "password": "ValidPassword123!"},
            headers={"X-Forwarded-For": "203.0.113.77"}
        )
        self.assertEqual(blocked_resp.status_code, 429)
        self.assertIn("Retry-After", blocked_resp.headers)

    def test_03_rl01_successful_login_resets_lockout(self):
        """RL-01: Verify successful login resets failed_attempts in login_attempts table."""
        clean_ip = f"192.0.2.{uuid.uuid4().int % 250 + 1}"
        resp = self.client.post(
            "/api/v1/auth/login/password",
            json={"phone": self.test_phone, "password": self.test_password},
            headers={"X-Forwarded-For": clean_ip}
        )
        self.assertEqual(resp.status_code, 200)
        self.assertIn("access_token", resp.json())

        # Verify login_attempts table is reset
        query_db = SessionLocal()
        attempt_record = query_db.query(LoginAttempt).filter(LoginAttempt.phone == self.test_phone).first()
        if attempt_record:
            self.assertEqual(attempt_record.failed_attempts, 0)
            self.assertIsNone(attempt_record.locked_until)
        query_db.close()

    def test_04_rl02_registration_rate_limiting(self):
        """RL-02: Verify registration is limited to 3/hour per IP with 429 + Retry-After."""
        reg_ip = f"198.51.100.{uuid.uuid4().int % 250 + 1}"
        statuses = []
        retry_after = None

        for i in range(4):
            phone = f"91{uuid.uuid4().int % 100000000:08d}"
            email = f"reg_test_{uuid.uuid4().hex[:6]}@test.com"
            resp = self.client.post(
                "/api/v1/auth/register",
                json={
                    "first_name": "Reg",
                    "last_name": f"User{i}",
                    "email": email,
                    "phone": phone,
                    "password": "Password123!",
                    "role_code": "FARMER",
                    "gender": "MALE",
                },
                headers={"X-Forwarded-For": reg_ip}
            )
            statuses.append(resp.status_code)
            if resp.status_code == 201:
                self.created_user_ids.append(resp.json()["user_id"])
                self.created_phones.append(phone)
            elif resp.status_code == 429:
                retry_after = resp.headers.get("Retry-After")

        # First 3 should succeed (201), 4th must return 429
        self.assertEqual(statuses[:3], [201, 201, 201])
        self.assertEqual(statuses[3], 429)
        self.assertIsNotNone(retry_after)

    def test_05_rl03_send_otp_per_ip_rate_limiting(self):
        """RL-03: Verify send-otp limits 10/hour per IP across distinct phones (SMS Pumping defense)."""
        otp_ip = f"203.0.113.{uuid.uuid4().int % 250 + 1}"
        statuses = []
        retry_after = None

        # Send 11 requests from the same IP using distinct active users
        for i in range(11):
            phone = f"95{uuid.uuid4().int % 100000000:08d}"
            dummy_u = User(
                id=str(uuid.uuid4()),
                first_name="Otp",
                last_name=f"User{i}",
                email=f"otp_{uuid.uuid4().hex[:6]}@test.com",
                phone=phone,
                gender="MALE",
                password_hash="fakehash",
                is_active=True,
                is_verified=True,
            )
            self.db.add(dummy_u)
            self.db.commit()
            self.created_user_ids.append(dummy_u.id)
            self.created_phones.append(phone)

            resp = self.client.post(
                "/api/v1/auth/send-otp",
                json={"phone": phone},
                headers={"X-Forwarded-For": otp_ip}
            )
            statuses.append(resp.status_code)
            if resp.status_code == 429:
                retry_after = resp.headers.get("Retry-After")

        # 11th request must return 429
        self.assertEqual(statuses[10], 429, f"11th send-otp request must be rate limited. Received: {statuses}")
        self.assertIsNotNone(retry_after, "send-otp 429 response must contain Retry-After header")

    def test_06_rl04_verify_otp_rate_limiting(self):
        """RL-04: Verify verify-otp endpoint rate limits rapid guessing (10/min) with 429 + Retry-After."""
        verify_ip = f"192.0.2.{uuid.uuid4().int % 250 + 1}"
        statuses = []
        retry_after = None

        for i in range(11):
            resp = self.client.post(
                "/api/v1/auth/verify-otp",
                json={"phone": self.test_phone, "otp": f"{100000 + i}"},
                headers={"X-Forwarded-For": verify_ip}
            )
            statuses.append(resp.status_code)
            if resp.status_code == 429:
                retry_after = resp.headers.get("Retry-After")

        self.assertEqual(statuses[10], 429, f"11th verify-otp attempt must be rate limited. Received: {statuses}")
        self.assertIsNotNone(retry_after)

    def test_07_rl05_chatbot_anonymous_rate_limiting(self):
        """RL-05: Anonymous chatbot queries are capped at 15/min per IP with 429 + Retry-After."""
        anon_ip = f"198.51.100.{uuid.uuid4().int % 250 + 1}"
        statuses = []
        retry_after = None

        for i in range(16):
            resp = self.client.post(
                "/api/v1/chatbot/chat",
                json={"message": f"Hello agribot query {i}"},
                headers={"X-Forwarded-For": anon_ip}
            )
            statuses.append(resp.status_code)
            if resp.status_code == 429:
                retry_after = resp.headers.get("Retry-After")

        # 16th query must be throttled
        self.assertEqual(statuses[15], 429, f"16th anonymous query must return 429. Received: {statuses}")
        self.assertIsNotNone(retry_after)

    def test_08_rl05_chatbot_authenticated_higher_limit(self):
        """RL-05: Authenticated users can exceed 15 queries (up to 60/min) without getting throttled."""
        auth_ip = f"203.0.113.{uuid.uuid4().int % 250 + 1}"
        statuses = []

        # Send 18 requests with Authorization header (exceeds anonymous limit of 15)
        for i in range(18):
            resp = self.client.post(
                "/api/v1/chatbot/chat",
                json={"message": f"Authenticated question {i}"},
                headers={
                    "X-Forwarded-For": auth_ip,
                    "Authorization": f"Bearer {self.access_token}"
                }
            )
            statuses.append(resp.status_code)

        # All 18 queries should succeed with 200 for authenticated user
        self.assertTrue(all(s == 200 for s in statuses), f"Authenticated user should not be throttled at 15. Statuses: {statuses}")

    def test_09_rl06_crop_doctor_rate_limiting(self):
        """RL-06: Verify crop-doctor diagnosis is rate limited to 10/min with 429 + Retry-After."""
        crop_ip = f"192.0.2.{uuid.uuid4().int % 250 + 1}"
        statuses = []
        retry_after = None

        for i in range(11):
            resp = self.client.post(
                "/api/v1/crop-doctor/diagnose",
                json={"crop_name": "cotton", "symptoms_text": f"leaf spots sample {i}"},
                headers={"X-Forwarded-For": crop_ip}
            )
            statuses.append(resp.status_code)
            if resp.status_code == 429:
                retry_after = resp.headers.get("Retry-After")

        self.assertEqual(statuses[10], 429, f"11th diagnosis must return 429. Received: {statuses}")
        self.assertIsNotNone(retry_after)

    def test_10_rl06_weather_rate_limiting(self):
        """RL-06: Verify weather endpoint is rate limited to 30/min with 429 + Retry-After."""
        weather_ip = f"198.51.100.{uuid.uuid4().int % 250 + 1}"
        statuses = []
        retry_after = None

        for i in range(31):
            resp = self.client.get(
                "/api/v1/weather/current?city=Pune",
                headers={"X-Forwarded-For": weather_ip}
            )
            statuses.append(resp.status_code)
            if resp.status_code == 429:
                retry_after = resp.headers.get("Retry-After")

        self.assertEqual(statuses[30], 429, f"31st weather request must return 429. Received: {statuses}")
        self.assertIsNotNone(retry_after)


if __name__ == "__main__":
    unittest.main()
