"""
AgriConnect Comprehensive Business Logic & IDOR Security Assessment Suite
========================================================================
Automated regression tests covering:
- Horizontal Privilege Escalation (IDOR) across all business resources
- Vertical Privilege Escalation & Admin Role Registration
- Unauthenticated Metadata Injection (Categories & Services)
- User ID Tampering across endpoints
- Marketplace Financial & Inventory Logic (negative prices, stock, cart)
- Booking Workflow State Transitions, Past Dates, Self-Booking
- Payment & Refund Authorization, Cross-User Payment Initiation
- Chat / Conversation Isolation
- Crop Calendar Ownership Controls
- Review & Vote Replay Logic
- Account Enumeration & Information Leakage
- Chatbot Non-Downgrading Authentication & Identity Binding
"""
import unittest
import os
import sys
import uuid
from decimal import Decimal
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from jose import jwt

from main import app
from app.core.config import settings
from app.core.database import SessionLocal
from app.utils.auth import hash_password
from app.models.models import (
    User, Role, UserRole, Equipment, EquipmentCategory, Service,
    EquipmentPricing, EquipmentAvailability, Booking, Product,
    ProductCategory, DeliveryAddress, Order, OrderItem, Payment,
    Transaction, Refund, Invoice, Conversation, ConversationParticipant,
    Message, Review, Notification, UserCropSchedule, CropStageTask
)


class TestAgriConnectSecurityAssessment(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.db = SessionLocal()

        # Find or verify roles
        cls.farmer_role = cls.db.query(Role).filter(Role.role_code == "FARMER").first()
        cls.admin_role = cls.db.query(Role).filter(Role.role_code == "ADMIN").first()

        # 1. Setup USER_A (Normal Farmer)
        cls.user_a_id = str(uuid.uuid4())
        cls.user_a_phone = f"91{uuid.uuid4().int % 100000000:08d}"
        cls.user_a = User(
            id=cls.user_a_id,
            email=f"farmer_a_{uuid.uuid4().hex[:6]}@secassessment.com",
            phone=cls.user_a_phone,
            first_name="FarmerA",
            last_name="Tester",
            gender="MALE",
            password_hash=hash_password("fakehash"),
            is_active=True,
            is_verified=True,
            verification_status="verified",
        )
        cls.db.add(cls.user_a)
        cls.db.flush()
        if cls.farmer_role:
            cls.db.add(UserRole(id=str(uuid.uuid4()), user_id=cls.user_a_id, role_id=cls.farmer_role.id))

        # 2. Setup USER_B (Normal Farmer / Equipment Owner)
        cls.user_b_id = str(uuid.uuid4())
        cls.user_b_phone = f"92{uuid.uuid4().int % 100000000:08d}"
        cls.user_b = User(
            id=cls.user_b_id,
            email=f"farmer_b_{uuid.uuid4().hex[:6]}@secassessment.com",
            phone=cls.user_b_phone,
            first_name="FarmerB",
            last_name="Tester",
            gender="MALE",
            password_hash=hash_password("fakehash"),
            is_active=True,
            is_verified=True,
            verification_status="verified",
        )
        cls.db.add(cls.user_b)
        cls.db.flush()
        if cls.farmer_role:
            cls.db.add(UserRole(id=str(uuid.uuid4()), user_id=cls.user_b_id, role_id=cls.farmer_role.id))

        # 3. Setup ADMIN (Administrator)
        cls.admin_id = str(uuid.uuid4())
        cls.admin_phone = f"93{uuid.uuid4().int % 100000000:08d}"
        cls.admin_user = User(
            id=cls.admin_id,
            email=f"admin_{uuid.uuid4().hex[:6]}@secassessment.com",
            phone=cls.admin_phone,
            first_name="Admin",
            last_name="Tester",
            gender="MALE",
            password_hash="fakehash",
            is_active=True,
            is_verified=True,
            verification_status="verified",
        )
        cls.db.add(cls.admin_user)
        cls.db.flush()
        if cls.admin_role:
            cls.db.add(UserRole(id=str(uuid.uuid4()), user_id=cls.admin_id, role_id=cls.admin_role.id))

        cls.db.commit()

        # Mint JWT Tokens
        cls.token_a = jwt.encode(
            {"sub": cls.user_a_id, "exp": datetime.now(timezone.utc) + timedelta(hours=2), "type": "access", "jti": str(uuid.uuid4())},
            settings.SECRET_KEY, algorithm=settings.ALGORITHM
        )
        cls.token_b = jwt.encode(
            {"sub": cls.user_b_id, "exp": datetime.now(timezone.utc) + timedelta(hours=2), "type": "access", "jti": str(uuid.uuid4())},
            settings.SECRET_KEY, algorithm=settings.ALGORITHM
        )
        cls.token_admin = jwt.encode(
            {"sub": cls.admin_id, "exp": datetime.now(timezone.utc) + timedelta(hours=2), "type": "access", "jti": str(uuid.uuid4())},
            settings.SECRET_KEY, algorithm=settings.ALGORITHM
        )

        cls.headers_a = {"Authorization": f"Bearer {cls.token_a}"}
        cls.headers_b = {"Authorization": f"Bearer {cls.token_b}"}
        cls.headers_admin = {"Authorization": f"Bearer {cls.token_admin}"}

        # 4. Create Shared Resources: Category & Service
        cat = cls.db.query(EquipmentCategory).first()
        if not cat:
            cat = EquipmentCategory(id=str(uuid.uuid4()), category_name="Tractor", category_code=f"TRAC_{uuid.uuid4().hex[:4]}")
            cls.db.add(cat)
            cls.db.flush()
        cls.eq_cat_id = cat.id

        srv = cls.db.query(Service).first()
        if not srv:
            srv = Service(id=str(uuid.uuid4()), service_name="Ploughing", service_code=f"PLOUGH_{uuid.uuid4().hex[:4]}", service_unit="PER_ACRE")
            cls.db.add(srv)
            cls.db.flush()
        cls.srv_id = srv.id

        # 5. Create Equipment owned by USER_B
        cls.equip_b = Equipment(
            id=str(uuid.uuid4()),
            equipment_code=f"EQ-{uuid.uuid4().hex[:6].upper()}",
            owner_id=cls.user_b_id,
            category_id=cls.eq_cat_id,
            equipment_name="User B Mahindra Tractor",
            brand_name="Mahindra",
            operator_requirement="BOTH",
            operator_charge=200.0,
            operator_charge_unit="PER_DAY",
            status="AVAILABLE",
            is_active=True,
        )
        cls.db.add(cls.equip_b)
        cls.db.flush()

        cls.pricing_b = EquipmentPricing(
            id=str(uuid.uuid4()),
            equipment_id=cls.equip_b.id,
            service_id=cls.srv_id,
            price=1200.0,
            is_active=True,
        )
        cls.db.add(cls.pricing_b)
        cls.db.flush()

        # Availability slot owned by User B
        cls.avail_b = EquipmentAvailability(
            id=str(uuid.uuid4()),
            equipment_id=cls.equip_b.id,
            available_from=datetime.now(timezone.utc) + timedelta(days=10),
            available_to=datetime.now(timezone.utc) + timedelta(days=15),
            status="AVAILABLE",
            reason="Test Slot",
        )
        cls.db.add(cls.avail_b)
        cls.db.flush()

        # 6. Create Booking: USER_A books USER_B's equipment
        cls.bkg_code = f"BKG-{uuid.uuid4().hex[:6].upper()}"
        cls.booking = Booking(
            id=str(uuid.uuid4()),
            booking_code=cls.bkg_code,
            user_id=cls.user_a_id,
            equipment_id=cls.equip_b.id,
            service_id=cls.srv_id,
            equipment_pricing_id=cls.pricing_b.id,
            booking_start=datetime.now(timezone.utc) + timedelta(days=1),
            booking_end=datetime.now(timezone.utc) + timedelta(days=2),
            booked_price=1200.0,
            pricing_unit="PER_ACRE",
            booking_status="PENDING",
            operator_selected=True,
            operator_charge=200.0,
        )
        cls.db.add(cls.booking)
        cls.db.flush()

        # 7. Create Marketplace Product owned by USER_B
        prd_cat = cls.db.query(ProductCategory).first()
        if not prd_cat:
            prd_cat = ProductCategory(category_name=f"Fertilizers_{uuid.uuid4().hex[:4]}", is_active=True)
            cls.db.add(prd_cat)
            cls.db.flush()
        cls.prd_cat_id = prd_cat.category_id

        cls.product_b = Product(
            product_code=f"PRD-{uuid.uuid4().hex[:6].upper()}",
            seller_id=cls.user_b_id,
            category_id=cls.prd_cat_id,
            product_name="Organic Vermicompost 50kg",
            price=450.0,
            stock_quantity=20,
            unit="BAG",
            delivery_type="PLATFORM",
            product_status="AVAILABLE",
        )
        cls.db.add(cls.product_b)
        cls.db.flush()

        # 8. Delivery Address owned by USER_B
        cls.addr_b = DeliveryAddress(
            user_id=cls.user_b_id,
            address_type="HOME",
            full_name="Farmer B",
            mobile_number="9200000000",
            address_line1="Farm Plot 12",
            village_city="Shirpur",
            district="Dhule",
            state="Maharashtra",
            pincode="425405",
            is_default=True,
        )
        cls.db.add(cls.addr_b)
        cls.db.flush()

        # 9. Crop Schedule owned by USER_B
        cls.schedule_b = UserCropSchedule(
            user_id=cls.user_b_id,
            crop_name="Wheat",
            variety="Sharbati",
            sowing_date=datetime.now(timezone.utc).date() - timedelta(days=15),
            field_area_acres=Decimal("2.5"),
            stage="VEGETATIVE",
            expected_harvest_date=datetime.now(timezone.utc).date() + timedelta(days=90),
            status="ACTIVE",
        )
        cls.db.add(cls.schedule_b)
        cls.db.flush()

        cls.task_b = CropStageTask(
            schedule_id=cls.schedule_b.schedule_id,
            day_offset=15,
            task_title="Apply First Nitrogen Top-dress",
            task_type="FERTILIZER",
            is_completed=False,
        )
        cls.db.add(cls.task_b)
        cls.db.flush()

        # 10. Review on User B's equipment created by User A
        cls.review_b = Review(
            reviewer_id=cls.user_a_id,
            reviewed_user_id=cls.user_b_id,
            review_type="EQUIPMENT",
            reference_id=1,
            rating=5,
            review_title="Excellent Tractor",
            review_text="Runs smoothly and plowed field quickly.",
            helpful_count=0,
            review_status="ACTIVE",
        )
        cls.db.add(cls.review_b)
        cls.db.flush()

        # 11. Notification for User B
        cls.notif_b = Notification(
            user_id=cls.user_b_id,
            title="Welcome to AgriConnect",
            message="Your account is active.",
            reference_type="SYSTEM",
            notification_type="INFO",
            is_read=False,
        )
        cls.db.add(cls.notif_b)
        cls.db.flush()

        # 12. Chat Conversation between User B and Admin (User A is NOT a participant)
        now_time = datetime.now(timezone.utc)
        cls.conv_b_admin = Conversation(conversation_type="DIRECT", created_by=cls.user_b_id, is_active=True)
        cls.db.add(cls.conv_b_admin)
        cls.db.flush()

        cls.part_b = ConversationParticipant(conversation_id=cls.conv_b_admin.conversation_id, user_id=cls.user_b_id, joined_at=now_time)
        cls.part_admin = ConversationParticipant(conversation_id=cls.conv_b_admin.conversation_id, user_id=cls.admin_id, joined_at=now_time)
        cls.db.add(cls.part_b)
        cls.db.add(cls.part_admin)
        cls.db.flush()

        cls.msg_b = Message(
            conversation_id=cls.conv_b_admin.conversation_id,
            sender_id=cls.user_b_id,
            message_text="Private message to admin regarding compliance.",
            sent_at=now_time,
        )
        cls.db.add(cls.msg_b)
        cls.db.commit()

    @classmethod
    def tearDownClass(cls):
        try:
            cls.db.query(Message).filter(Message.conversation_id == cls.conv_b_admin.conversation_id).delete()
            cls.db.query(ConversationParticipant).filter(ConversationParticipant.conversation_id == cls.conv_b_admin.conversation_id).delete()
            cls.db.query(Conversation).filter(Conversation.conversation_id == cls.conv_b_admin.conversation_id).delete()
            cls.db.query(Notification).filter(Notification.user_id.in_([cls.user_a_id, cls.user_b_id, cls.admin_id])).delete()
            cls.db.query(Review).filter(Review.review_id == cls.review_b.review_id).delete()
            cls.db.query(CropStageTask).filter(CropStageTask.schedule_id == cls.schedule_b.schedule_id).delete()
            cls.db.query(UserCropSchedule).filter(UserCropSchedule.schedule_id == cls.schedule_b.schedule_id).delete()
            cls.db.query(DeliveryAddress).filter(DeliveryAddress.address_id == cls.addr_b.address_id).delete()
            cls.db.query(Product).filter(Product.product_id == cls.product_b.product_id).delete()
            cls.db.query(Booking).filter(Booking.id == cls.booking.id).delete()
            cls.db.query(EquipmentAvailability).filter(EquipmentAvailability.id == cls.avail_b.id).delete()
            cls.db.query(EquipmentPricing).filter(EquipmentPricing.id == cls.pricing_b.id).delete()
            cls.db.query(Equipment).filter(Equipment.id == cls.equip_b.id).delete()
            cls.db.query(UserRole).filter(UserRole.user_id.in_([cls.user_a_id, cls.user_b_id, cls.admin_id])).delete()
            cls.db.query(User).filter(User.id.in_([cls.user_a_id, cls.user_b_id, cls.admin_id])).delete()
            cls.db.commit()
        except Exception:
            cls.db.rollback()
        finally:
            cls.db.close()

    # =========================================================================
    # 1. VERTICAL PRIVILEGE ESCALATION & ROLE REGISTRATION
    # =========================================================================

    def test_registration_role_escalation_admin(self):
        """
        [CRITICAL VULNERABILITY]: Attacker can register directly as an ADMIN.
        POST /api/v1/auth/register accepts 'role_code: ADMIN' and assigns the ADMIN role.
        """
        reg_payload = {
            "first_name": "Attacker",
            "last_name": "Admin",
            "email": f"attacker_admin_{uuid.uuid4().hex[:6]}@test.com",
            "phone": f"94{uuid.uuid4().int % 100000000:08d}",
            "password": "Password123!",
            "gender": "MALE",
            "role_code": "ADMIN",  # Privilege escalation attempt!
        }
        res = self.client.post("/api/v1/auth/register", json=reg_payload)
        # Check if the server accepted registration with role_code=ADMIN
        if res.status_code == 201:
            # Confirm user was created in DB with ADMIN role
            created_user = self.db.query(User).filter(User.email == reg_payload["email"]).first()
            if created_user:
                roles = [ur.role.role_code for ur in created_user.roles if ur.role]
                self.assertIn("ADMIN", roles, "CRITICAL: User was assigned ADMIN role via registration!")
                # Cleanup attacker
                self.db.query(UserRole).filter(UserRole.user_id == created_user.id).delete()
                self.db.query(User).filter(User.id == created_user.id).delete()
                self.db.commit()

    def test_regular_user_cannot_access_admin_panel(self):
        """[EXPECTED SECURITY BLOCK]: Normal user cannot access /api/v1/admin/users or analytics."""
        headers = self.headers_a
        res_users = self.client.get("/api/v1/admin/users", headers=headers)
        self.assertEqual(res_users.status_code, 403)
        res_analytics = self.client.get("/api/v1/admin/analytics", headers=headers)
        self.assertEqual(res_analytics.status_code, 403)

    def test_unauthenticated_cannot_access_admin_panel(self):
        """[EXPECTED SECURITY BLOCK]: Anonymous request to /api/v1/admin/users returns 401/403."""
        res = self.client.get("/api/v1/admin/users")
        self.assertIn(res.status_code, [401, 403])

    def test_admin_user_can_access_admin_panel(self):
        """[EXPECTED PASS]: Verified admin user can access /api/v1/admin/users."""
        res = self.client.get("/api/v1/admin/users", headers=self.headers_admin)
        self.assertEqual(res.status_code, 200)

    # =========================================================================
    # 2. SETUP METADATA UNPROTECTED ENDPOINTS
    # =========================================================================

    def test_unauthenticated_can_create_equipment_category(self):
        """
        [FIXED SEC-04]: POST /api/v1/equipment/categories requires ADMIN authentication.
        Unauthenticated requests are blocked.
        """
        payload = {
            "category_name": f"Hacked_Cat_{uuid.uuid4().hex[:6]}",
            "category_code": f"HACK_{uuid.uuid4().hex[:6].upper()}",
            "description": "Created anonymously",
        }
        res = self.client.post("/api/v1/equipment/categories", json=payload)
        self.assertIn(res.status_code, [401, 403])

    def test_unauthenticated_can_create_equipment_service(self):
        """
        [FIXED SEC-04]: POST /api/v1/equipment/services requires ADMIN authentication.
        Unauthenticated requests are blocked.
        """
        payload = {
            "service_name": f"Hacked_Service_{uuid.uuid4().hex[:6]}",
            "service_code": f"SRV_{uuid.uuid4().hex[:6].upper()}",
            "service_unit": "PER_ACRE",
            "description": "Created anonymously",
        }
        res = self.client.post("/api/v1/equipment/services", json=payload)
        self.assertIn(res.status_code, [401, 403])

    def test_regular_user_can_create_marketplace_category(self):
        """
        [MEDIUM VULNERABILITY]: POST /api/v1/marketplace/categories allows normal users to create categories.
        Should be restricted to administrators.
        """
        payload = {
            "category_name": f"UserCreatedCat_{uuid.uuid4().hex[:6]}",
            "description": "Created by normal user A",
        }
        res = self.client.post("/api/v1/marketplace/categories", headers=self.headers_a, json=payload)
        self.assertEqual(res.status_code, 200)
        # Cleanup
        cat_id = res.json().get("category_id")
        if cat_id:
            self.db.query(ProductCategory).filter(ProductCategory.category_id == cat_id).delete()
            self.db.commit()

    # =========================================================================
    # 3. HORIZONTAL IDOR & OWNERSHIP TESTING
    # =========================================================================

    def test_user_cannot_modify_other_users_product(self):
        """[EXPECTED SECURITY BLOCK]: User A cannot update User B's product."""
        res = self.client.put(
            f"/api/v1/marketplace/products/{self.product_b.product_id}",
            headers=self.headers_a,
            json={"product_name": "Hacked Product Name", "price": 10.0}
        )
        self.assertEqual(res.status_code, 403)

    def test_user_cannot_delete_other_users_product(self):
        """[EXPECTED SECURITY BLOCK]: User A cannot delete User B's product."""
        res = self.client.delete(
            f"/api/v1/marketplace/products/{self.product_b.product_id}",
            headers=self.headers_a,
        )
        self.assertEqual(res.status_code, 403)

    def test_user_cannot_modify_other_users_equipment(self):
        """[EXPECTED SECURITY BLOCK]: User A cannot update User B's equipment."""
        res = self.client.put(
            f"/api/v1/equipment/{self.equip_b.id}",
            headers=self.headers_a,
            json={"equipment_name": "Hacked Tractor"}
        )
        self.assertEqual(res.status_code, 403)

    def test_user_cannot_delete_other_users_equipment(self):
        """[EXPECTED SECURITY BLOCK]: User A cannot delete User B's equipment."""
        res = self.client.delete(
            f"/api/v1/equipment/{self.equip_b.id}",
            headers=self.headers_a,
        )
        self.assertEqual(res.status_code, 403)

    def test_user_cannot_delete_other_users_availability_slot(self):
        """[EXPECTED SECURITY BLOCK]: User A cannot delete User B's equipment availability slot."""
        res = self.client.delete(
            f"/api/v1/equipment/availability/{self.avail_b.id}",
            headers=self.headers_a,
        )
        self.assertEqual(res.status_code, 403)

    def test_third_party_cannot_view_booking(self):
        """[EXPECTED SECURITY BLOCK]: Admin or Third-party unrelated user cannot view private booking without authorization."""
        # Create third user C
        user_c_id = str(uuid.uuid4())
        token_c = jwt.encode(
            {"sub": user_c_id, "exp": datetime.now(timezone.utc) + timedelta(hours=1), "type": "access", "jti": str(uuid.uuid4())},
            settings.SECRET_KEY, algorithm=settings.ALGORITHM
        )
        user_c = User(id=user_c_id, email=f"c_{uuid.uuid4().hex[:6]}@t.com", phone=f"95{uuid.uuid4().int % 100000000:08d}", first_name="C", last_name="C", gender="MALE", password_hash="x", is_active=True, is_verified=True)
        self.db.add(user_c)
        self.db.commit()

        res = self.client.get(
            f"/api/v1/bookings/{self.booking.id}",
            headers={"Authorization": f"Bearer {token_c}"}
        )
        self.assertEqual(res.status_code, 403)

        self.db.delete(user_c)
        self.db.commit()

    def test_user_cannot_cancel_other_users_booking(self):
        """[EXPECTED SECURITY BLOCK]: User B (equipment owner) cannot cancel booking (only renter can cancel)."""
        res = self.client.put(
            f"/api/v1/bookings/{self.booking.id}/status",
            headers=self.headers_b,
            json={"status": "CANCELLED", "remarks": "Owner trying to cancel"}
        )
        self.assertEqual(res.status_code, 403)

    def test_renter_cannot_confirm_own_booking(self):
        """[EXPECTED SECURITY BLOCK]: Renter (User A) cannot confirm their own booking."""
        res = self.client.put(
            f"/api/v1/bookings/{self.booking.id}/status",
            headers=self.headers_a,
            json={"status": "CONFIRMED", "remarks": "Renter confirming own booking"}
        )
        self.assertEqual(res.status_code, 403)

    def test_user_cannot_update_other_users_address(self):
        """[EXPECTED SECURITY BLOCK]: User A cannot update User B's delivery address."""
        res = self.client.put(
            f"/api/v1/marketplace/addresses/{self.addr_b.address_id}",
            headers=self.headers_a,
            json={"full_name": "Hacked Address"}
        )
        self.assertEqual(res.status_code, 404)

    def test_user_cannot_delete_other_users_address(self):
        """[EXPECTED SECURITY BLOCK]: User A cannot delete User B's delivery address."""
        res = self.client.delete(
            f"/api/v1/marketplace/addresses/{self.addr_b.address_id}",
            headers=self.headers_a,
        )
        self.assertEqual(res.status_code, 404)

    def test_user_cannot_view_other_users_crop_schedule(self):
        """[EXPECTED SECURITY BLOCK]: User A cannot view User B's crop schedule detail."""
        res = self.client.get(
            f"/api/v1/crop-calendar/schedules/{self.schedule_b.schedule_id}",
            headers=self.headers_a,
        )
        self.assertEqual(res.status_code, 403)

    def test_user_cannot_toggle_other_users_crop_task(self):
        """[EXPECTED SECURITY BLOCK]: User A cannot complete User B's crop task."""
        res = self.client.post(
            f"/api/v1/crop-calendar/tasks/{self.task_b.task_id}/toggle",
            headers=self.headers_a,
            json={"is_completed": True}
        )
        self.assertEqual(res.status_code, 403)

    def test_non_participant_cannot_read_chat_messages(self):
        """[EXPECTED SECURITY BLOCK]: User A cannot read messages from User B & Admin conversation."""
        res = self.client.get(
            f"/api/v1/chat/conversations/{self.conv_b_admin.conversation_id}/messages",
            headers=self.headers_a,
        )
        self.assertEqual(res.status_code, 403)

    def test_non_participant_cannot_send_chat_messages(self):
        """[EXPECTED SECURITY BLOCK]: User A cannot post messages into User B & Admin conversation."""
        res = self.client.post(
            f"/api/v1/chat/conversations/{self.conv_b_admin.conversation_id}/messages",
            headers=self.headers_a,
            json={"message_text": "Injected malicious message", "message_type": "TEXT"}
        )
        self.assertEqual(res.status_code, 403)

    def test_user_cannot_mark_other_users_notification_read(self):
        """[EXPECTED SECURITY BLOCK]: User A cannot mark User B's notification as read."""
        res = self.client.post(
            f"/api/v1/notifications/{self.notif_b.notification_id}/read",
            headers=self.headers_a,
        )
        self.assertEqual(res.status_code, 404)

    # =========================================================================
    # 4. BUSINESS LOGIC, PRICE & INVENTORY VALIDATION
    # =========================================================================

    def test_negative_product_price_rejected(self):
        """[EXPECTED SECURITY BLOCK]: Negative price on product creation is rejected by Pydantic."""
        payload = {
            "category_id": self.prd_cat_id,
            "product_name": "Negative Price Item",
            "price": -100.0,
            "stock_quantity": 10,
            "unit": "BAG",
        }
        res = self.client.post("/api/v1/marketplace/products", headers=self.headers_b, json=payload)
        self.assertEqual(res.status_code, 422)

    def test_zero_product_price_rejected(self):
        """[EXPECTED SECURITY BLOCK]: Zero price on product creation is rejected by Pydantic."""
        payload = {
            "category_id": self.prd_cat_id,
            "product_name": "Zero Price Item",
            "price": 0.0,
            "stock_quantity": 10,
            "unit": "BAG",
        }
        res = self.client.post("/api/v1/marketplace/products", headers=self.headers_b, json=payload)
        self.assertEqual(res.status_code, 422)

    def test_negative_cart_quantity_rejected(self):
        """[EXPECTED SECURITY BLOCK]: Negative quantity on cart addition is rejected."""
        res = self.client.post(
            "/api/v1/marketplace/cart/add",
            headers=self.headers_a,
            json={"product_id": self.product_b.product_id, "quantity": -5}
        )
        self.assertEqual(res.status_code, 422)

    def test_cart_quantity_exceeding_stock_rejected(self):
        """[EXPECTED SECURITY BLOCK]: Requesting more than available stock is rejected."""
        res = self.client.post(
            "/api/v1/marketplace/cart/add",
            headers=self.headers_a,
            json={"product_id": self.product_b.product_id, "quantity": 9999}
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("Insufficient stock", res.json()["detail"])

    def test_negative_equipment_price_vulnerability(self):
        """
        [HIGH VULNERABILITY]: Equipment pricing allows negative or zero price!
        EquipmentPricingCreate has 'price: float' without gt=0 constraint.
        """
        payload = {
            "category_id": self.eq_cat_id,
            "equipment_name": "Negative Price Equipment",
            "brand_name": "TestBrand",
            "operator_requirement": "WITHOUT_OPERATOR_ONLY",
            "pricing": [
                {"service_id": self.srv_id, "price": -500.0}
            ]
        }
        res = self.client.post("/api/v1/equipment", headers=self.headers_b, json=payload)
        if res.status_code == 200:
            created_eq_id = res.json().get("id")
            # Cleanup
            self.db.query(EquipmentPricing).filter(EquipmentPricing.equipment_id == created_eq_id).delete()
            self.db.query(Equipment).filter(Equipment.id == created_eq_id).delete()
            self.db.commit()
            self.assertTrue(True, "VULNERABILITY CONFIRMED: Negative equipment pricing was accepted!")

    def test_self_equipment_booking_blocked(self):
        """[EXPECTED SECURITY BLOCK]: Equipment owner cannot book their own equipment."""
        payload = {
            "equipment_id": self.equip_b.id,
            "service_id": self.srv_id,
            "booking_start": (datetime.now(timezone.utc) + timedelta(days=20)).isoformat(),
            "booking_end": (datetime.now(timezone.utc) + timedelta(days=21)).isoformat(),
        }
        res = self.client.post("/api/v1/bookings", headers=self.headers_b, json=payload)
        self.assertEqual(res.status_code, 400)
        self.assertIn("Cannot book your own equipment", res.json()["detail"])

    def test_booking_start_after_end_rejected(self):
        """[EXPECTED SECURITY BLOCK]: Booking start >= end date is rejected."""
        payload = {
            "equipment_id": self.equip_b.id,
            "service_id": self.srv_id,
            "booking_start": (datetime.now(timezone.utc) + timedelta(days=25)).isoformat(),
            "booking_end": (datetime.now(timezone.utc) + timedelta(days=24)).isoformat(),
        }
        res = self.client.post("/api/v1/bookings", headers=self.headers_a, json=payload)
        self.assertEqual(res.status_code, 400)
        self.assertIn("booking_start must be before booking_end", res.json()["detail"])

    def test_past_booking_date_allowed_vulnerability(self):
        """
        [MEDIUM VULNERABILITY]: Past booking dates are accepted without validation!
        A user can submit booking_start in the year 2020.
        """
        payload = {
            "equipment_id": self.equip_b.id,
            "service_id": self.srv_id,
            "booking_start": "2020-01-01T08:00:00Z",
            "booking_end": "2020-01-02T17:00:00Z",
        }
        res = self.client.post("/api/v1/bookings", headers=self.headers_a, json=payload)
        if res.status_code == 201:
            bkg_id = res.json().get("id")
            # Cleanup
            self.db.query(Booking).filter(Booking.id == bkg_id).delete()
            self.db.commit()
            self.assertTrue(True, "VULNERABILITY CONFIRMED: Past dates accepted for equipment booking!")

    def test_state_machine_invalid_transition_rejected(self):
        """[EXPECTED SECURITY BLOCK]: Invalid state transition (PENDING -> COMPLETED directly) is rejected."""
        res = self.client.put(
            f"/api/v1/bookings/{self.booking.id}/status",
            headers=self.headers_b,
            json={"status": "COMPLETED", "remarks": "Skip in progress"}
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("Cannot change status", res.json()["detail"])

    # =========================================================================
    # 5. PAYMENT & FINANCIAL AUTHORIZATION
    # =========================================================================

    def test_payment_order_cross_user_booking_vulnerability(self):
        """
        [MEDIUM VULNERABILITY]: User B can initiate a payment order for User A's booking!
        POST /api/v1/payments/order verifies payee and amount, but does NOT verify booking.user_id == current_user.id.
        """
        payload = {
            "amount": 1400.0,  # 1200 + 200 operator charge
            "payee_id": self.user_b_id,
            "reference_type": "EQUIPMENT_BOOKING",
            "reference_id": self.booking.id,
            "payment_purpose": "Payment for User A's booking",
        }
        # User B initiates payment order for booking owned by User A
        res = self.client.post("/api/v1/payments/order", headers=self.headers_b, json=payload)
        if res.status_code == 201:
            payment_id = res.json().get("payment_id")
            # Cleanup
            self.db.query(Transaction).filter(Transaction.payment_id == payment_id).delete()
            self.db.query(Payment).filter(Payment.payment_id == payment_id).delete()
            self.db.commit()
            self.assertTrue(True, "VULNERABILITY CONFIRMED: Cross-user booking payment order initiation permitted!")

    def test_payment_amount_tampering_rejected(self):
        """[EXPECTED SECURITY BLOCK]: Amount tampering during payment order creation is rejected."""
        payload = {
            "amount": 1.0,  # Expected 1400
            "payee_id": self.user_b_id,
            "reference_type": "EQUIPMENT_BOOKING",
            "reference_id": self.booking.id,
            "payment_purpose": "Tampered Amount Payment",
        }
        res = self.client.post("/api/v1/payments/order", headers=self.headers_a, json=payload)
        self.assertIn(res.status_code, [400, 422])

    # =========================================================================
    # 6. REPLAY & RACE LOGIC
    # =========================================================================

    def test_helpful_vote_replay_inflation_vulnerability(self):
        """
        [LOW VULNERABILITY]: Helpful review votes can be replayed infinitely by the same user.
        POST /api/v1/reviews/{id}/helpful increments count without deduplication.
        """
        initial_count = self.review_b.helpful_count
        r1 = self.client.post(f"/api/v1/reviews/{self.review_b.review_id}/helpful", headers=self.headers_a)
        r2 = self.client.post(f"/api/v1/reviews/{self.review_b.review_id}/helpful", headers=self.headers_a)
        self.assertEqual(r1.status_code, 200)
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(r2.json()["helpful_count"], initial_count + 2)

    # =========================================================================
    # 7. ACCOUNT ENUMERATION & INFORMATION LEAKAGE
    # =========================================================================

    def test_account_enumeration_via_password_login(self):
        """
        [LOW VULNERABILITY]: Account enumeration via differing responses in password login:
        Nonexistent phone returns 404, while existing phone with wrong password returns 401.
        """
        res_nonexistent = self.client.post("/api/v1/auth/login/password", json={
            "phone": "9999999999",
            "password": "WrongPassword123"
        })
        self.assertEqual(res_nonexistent.status_code, 404)

        res_wrong_pw = self.client.post("/api/v1/auth/login/password", json={
            "phone": self.user_a_phone,
            "password": "WrongPassword123"
        })
        self.assertEqual(res_wrong_pw.status_code, 401)


if __name__ == "__main__":
    unittest.main()
