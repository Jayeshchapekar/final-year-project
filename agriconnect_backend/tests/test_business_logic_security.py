"""
Regression Test Suite - Business Logic Security Fixes (VULN-01 through VULN-08).
"""
import unittest, uuid, sys, os
from decimal import Decimal
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from main import app
from app.core.limiter import limiter
limiter.enabled = False

from app.core.database import SessionLocal
from app.models.models import (
    User, Role, UserRole, Equipment, EquipmentCategory, Service,
    EquipmentPricing, Booking, BookingStatusHistory,
    Product, ProductCategory, DeliveryAddress, Cart, CartItem, Order,
    Review, ReviewHelpfulVote, Dispute,
)
from app.utils.auth import hash_password, create_access_token
from app.utils.helpers import generate_code


def _make_token(user_id: str, roles: list) -> str:
    return create_access_token({"sub": user_id, "roles": roles})


def _make_user(db: Session, role_obj: Role, suffix: str = "") -> User:
    uid = str(uuid.uuid4())
    user = User(
        id=uid,
        first_name=f"Test{suffix}",
        last_name="User",
        email=f"bls_{uid[:8]}@test.com",
        phone=f"9{uid.replace('-', '')[:9]}",
        password_hash=hash_password("Pass@1234"),
        gender="OTHER",
        is_active=True,
        is_verified=True,
        verification_status="verified",
    )
    db.add(user)
    db.flush()
    ur = UserRole(id=str(uuid.uuid4()), user_id=user.id, role_id=role_obj.id)
    db.add(ur)
    db.flush()
    return user


class TestBusinessLogicSecurityFixes(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.db: Session = SessionLocal()

        def _role(code, name):
            r = cls.db.query(Role).filter(Role.role_code == code).first()
            if not r:
                r = Role(id=str(uuid.uuid4()), role_name=name, role_code=code, is_active=True)
                cls.db.add(r); cls.db.flush()
            return r

        cls.admin_role  = _role("ADMIN",           "Administrator")
        cls.farmer_role = _role("FARMER",           "Farmer")
        cls.owner_role  = _role("EQUIPMENT_OWNER",  "Equipment Owner")
        cls.seller_role = _role("PRODUCT_SELLER",   "Product Seller")

        cls.admin   = _make_user(cls.db, cls.admin_role,  "Admin")
        cls.owner   = _make_user(cls.db, cls.owner_role,  "Owner")
        cls.renter  = _make_user(cls.db, cls.farmer_role, "Renter")
        cls.stranger= _make_user(cls.db, cls.farmer_role, "Stranger")
        cls.seller  = _make_user(cls.db, cls.seller_role, "Seller")
        cls.buyer   = _make_user(cls.db, cls.farmer_role, "Buyer")

        cls.admin_token   = _make_token(cls.admin.id,   ["ADMIN"])
        cls.owner_token   = _make_token(cls.owner.id,   ["EQUIPMENT_OWNER"])
        cls.renter_token  = _make_token(cls.renter.id,  ["FARMER"])
        cls.stranger_token= _make_token(cls.stranger.id,["FARMER"])
        cls.seller_token  = _make_token(cls.seller.id,  ["PRODUCT_SELLER"])
        cls.buyer_token   = _make_token(cls.buyer.id,   ["FARMER"])

        cat = cls.db.query(EquipmentCategory).first()
        if not cat:
            cat = EquipmentCategory(id=str(uuid.uuid4()), category_name="Tractors",
                category_code=f"TRC_{uuid.uuid4().hex[:4]}", is_active=True)
            cls.db.add(cat); cls.db.flush()

        svc = cls.db.query(Service).first()
        if not svc:
            svc = Service(id=str(uuid.uuid4()), service_name="Ploughing",
                service_code=f"PLG_{uuid.uuid4().hex[:4]}", service_unit="PER_ACRE", is_active=True)
            cls.db.add(svc); cls.db.flush()

        cls.equipment = Equipment(
            id=str(uuid.uuid4()), equipment_code=generate_code("EQP"),
            owner_id=cls.owner.id, category_id=cat.id,
            equipment_name="Test Tractor", brand_name="Mahindra",
            description="Test", operator_requirement="BOTH",
            status="AVAILABLE", is_active=True)
        cls.db.add(cls.equipment); cls.db.flush()

        cls.pricing = EquipmentPricing(
            id=str(uuid.uuid4()), equipment_id=cls.equipment.id,
            service_id=svc.id, price=500.0)
        cls.db.add(cls.pricing); cls.db.flush()

        cls.booking = Booking(
            id=str(uuid.uuid4()), booking_code=generate_code("BKG"),
            user_id=cls.renter.id, equipment_id=cls.equipment.id,
            service_id=svc.id, equipment_pricing_id=cls.pricing.id,
            booking_start=datetime.now(timezone.utc) + timedelta(days=1),
            booking_end=datetime.now(timezone.utc) + timedelta(days=2),
            booked_price=500.0, pricing_unit="PER_ACRE",
            booking_status="PENDING", operator_selected=False, operator_charge=0.0)
        cls.db.add(cls.booking); cls.db.flush()
        cls.db.add(BookingStatusHistory(
            id=str(uuid.uuid4()), booking_id=cls.booking.id,
            previous_status=None, current_status="PENDING",
            changed_by_role="USER", changed_by_user_id=cls.renter.id))
        cls.db.flush()

        # Soft-deleted equipment for VULN-01 test
        cls.del_equip = Equipment(
            id=str(uuid.uuid4()), equipment_code=generate_code("EQP"),
            owner_id=cls.owner.id, category_id=cat.id,
            equipment_name="Deleted Tractor", brand_name="Mahindra",
            description="Deleted", operator_requirement="BOTH",
            status="INACTIVE", is_active=False)
        cls.db.add(cls.del_equip); cls.db.flush()
        cls.booking_del = Booking(
            id=str(uuid.uuid4()), booking_code=generate_code("BKG"),
            user_id=cls.renter.id, equipment_id=cls.del_equip.id,
            service_id=svc.id, equipment_pricing_id=cls.pricing.id,
            booking_start=datetime.now(timezone.utc) + timedelta(days=5),
            booking_end=datetime.now(timezone.utc) + timedelta(days=6),
            booked_price=500.0, pricing_unit="PER_ACRE",
            booking_status="PENDING", operator_selected=False, operator_charge=0.0)
        cls.db.add(cls.booking_del); cls.db.flush()
        cls.db.add(BookingStatusHistory(
            id=str(uuid.uuid4()), booking_id=cls.booking_del.id,
            previous_status=None, current_status="PENDING",
            changed_by_role="USER", changed_by_user_id=cls.renter.id))
        cls.db.flush()

        # Product + address + order for marketplace tests
        prod_cat = cls.db.query(ProductCategory).first()
        if not prod_cat:
            prod_cat = ProductCategory(
                category_name=f"Seeds_{uuid.uuid4().hex[:4]}",
                description="Test", is_active=True)
            cls.db.add(prod_cat); cls.db.flush()

        cls.product = Product(
            product_code=generate_code("PRD", 6), seller_id=cls.seller.id,
            category_id=prod_cat.category_id, product_name="Wheat Seeds",
            price=100.0, stock_quantity=50, unit="KG",
            delivery_type="SELLER", product_status="AVAILABLE")
        cls.db.add(cls.product); cls.db.flush()

        cls.address = DeliveryAddress(
            user_id=cls.buyer.id, address_type="HOME", full_name="Test Buyer",
            mobile_number="9999999999", address_line1="123 Farm", village_city="Pune",
            district="Pune", state="Maharashtra", pincode="411001",
            country="India", is_default=True)
        cls.db.add(cls.address); cls.db.flush()

        cls.order = Order(
            order_code=generate_code("ORD", 6), buyer_id=cls.buyer.id,
            seller_id=cls.seller.id, address_id=cls.address.address_id,
            total_amount=100.0, payment_method="COD",
            payment_status="PENDING", order_status="PENDING")
        cls.db.add(cls.order); cls.db.flush()

        # Review for VULN-07 tests
        cls.review = Review(
            reviewer_id=cls.buyer.id, reviewed_user_id=cls.seller.id,
            review_type="PRODUCT", reference_id=cls.product.product_id,
            rating=4, review_title="Good", review_text="Quality seeds.",
            helpful_count=0, is_verified=False, is_anonymous=False,
            review_status="ACTIVE")
        cls.db.add(cls.review)
        cls.db.commit()

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    # ─── VULN-01 ─────────────────────────────────────────────────────────────

    def test_01a_stranger_cannot_view_others_booking(self):
        """VULN-01: Unrelated user gets 403, not the booking data."""
        resp = self.client.get(
            f"/api/v1/bookings/{self.booking.id}",
            headers={"Authorization": f"Bearer {self.stranger_token}"})
        self.assertEqual(resp.status_code, 403, resp.text)

    def test_01b_null_equipment_returns_403_not_500(self):
        """VULN-01: Stranger sees 403 (not 500 AttributeError) when equipment is soft-deleted."""
        resp = self.client.get(
            f"/api/v1/bookings/{self.booking_del.id}",
            headers={"Authorization": f"Bearer {self.stranger_token}"})
        self.assertNotEqual(resp.status_code, 500, "Server crashed with 500!")
        self.assertEqual(resp.status_code, 403, resp.text)

    def test_01c_renter_views_own_booking_deleted_equipment(self):
        """VULN-01: Renter can still view their booking even after equipment soft-deletion."""
        resp = self.client.get(
            f"/api/v1/bookings/{self.booking_del.id}",
            headers={"Authorization": f"Bearer {self.renter_token}"})
        self.assertEqual(resp.status_code, 200, resp.text)

    # ─── VULN-02 ─────────────────────────────────────────────────────────────

    def _reset_booking(self, status="PENDING"):
        self.db.query(Booking).filter(Booking.id == self.booking.id).update(
            {"booking_status": status})
        self.db.commit()

    def test_02a_owner_can_confirm_pending_booking(self):
        """VULN-02: Owner must be able to CONFIRM a PENDING booking."""
        self._reset_booking("PENDING")
        resp = self.client.put(
            f"/api/v1/bookings/{self.booking.id}/status",
            json={"status": "CONFIRMED", "remarks": "Approved"},
            headers={"Authorization": f"Bearer {self.owner_token}"})
        self.assertEqual(resp.status_code, 200, resp.text)
        self.assertEqual(resp.json()["booking_status"], "CONFIRMED")
        self._reset_booking("PENDING")

    def test_02b_owner_can_cancel_pending_booking(self):
        """VULN-02: Owner CAN cancel — the old inverted guard wrongly blocked this."""
        self._reset_booking("PENDING")
        resp = self.client.put(
            f"/api/v1/bookings/{self.booking.id}/status",
            json={"status": "CANCELLED", "remarks": "Equipment breakdown"},
            headers={"Authorization": f"Bearer {self.owner_token}"})
        self.assertEqual(resp.status_code, 200, resp.text)
        self._reset_booking("PENDING")

    def test_02c_renter_cannot_confirm(self):
        """VULN-02: Renter must not be able to CONFIRM — only cancel is permitted."""
        self._reset_booking("PENDING")
        resp = self.client.put(
            f"/api/v1/bookings/{self.booking.id}/status",
            json={"status": "CONFIRMED"},
            headers={"Authorization": f"Bearer {self.renter_token}"})
        self.assertEqual(resp.status_code, 403, resp.text)

    def test_02d_stranger_cannot_update_booking(self):
        """VULN-02: Stranger cannot update any booking."""
        self._reset_booking("PENDING")
        resp = self.client.put(
            f"/api/v1/bookings/{self.booking.id}/status",
            json={"status": "CANCELLED"},
            headers={"Authorization": f"Bearer {self.stranger_token}"})
        self.assertEqual(resp.status_code, 403, resp.text)

    # ─── VULN-03 ─────────────────────────────────────────────────────────────

    def test_03a_stranger_cannot_file_order_dispute(self):
        """VULN-03: Non-party cannot file a dispute on an order they have no relation to."""
        resp = self.client.post(
            "/api/v1/admin/disputes",
            json={"against_user_id": self.seller.id, "dispute_type": "ORDER",
                  "reference_id": self.order.order_id,
                  "dispute_title": "Fake", "dispute_description": "Not my order",
                  "priority": "LOW"},
            headers={"Authorization": f"Bearer {self.stranger_token}"})
        self.assertEqual(resp.status_code, 403, resp.text)

    def test_03b_buyer_can_file_order_dispute(self):
        """VULN-03: Actual buyer CAN file a dispute."""
        resp = self.client.post(
            "/api/v1/admin/disputes",
            json={"against_user_id": self.seller.id, "dispute_type": "ORDER",
                  "reference_id": self.order.order_id,
                  "dispute_title": "Not delivered",
                  "dispute_description": "I paid but nothing arrived.",
                  "priority": "HIGH"},
            headers={"Authorization": f"Bearer {self.buyer_token}"})
        self.assertIn(resp.status_code, [200, 201], resp.text)

    # ─── VULN-04 ─────────────────────────────────────────────────────────────

    def test_04_seller_payment_status_override_ignored(self):
        """VULN-04: Seller sending payment_status=PAID must be silently ignored."""
        resp = self.client.put(
            f"/api/v1/marketplace/orders/{self.order.order_id}/status",
            json={"order_status": "CONFIRMED", "payment_status": "PAID"},
            headers={"Authorization": f"Bearer {self.seller_token}"})
        if resp.status_code == 200:
            self.assertNotEqual(resp.json().get("payment_status"), "PAID",
                "VULN-04: Seller was able to fraudulently set payment_status=PAID!")

    # ─── VULN-05 ─────────────────────────────────────────────────────────────

    def test_05a_invoice_schema_allows_no_customer_seller_ids(self):
        """VULN-05: InvoiceCreate must accept requests without customer_id / seller_id."""
        from app.payments.schemas import InvoiceCreate, InvoiceItemCreate
        payload = InvoiceCreate(
            payment_id=1, transaction_id=1, billing_address="123 Farm",
            items=[InvoiceItemCreate(item_name="Rental", quantity=Decimal("1"),
                                     unit_price=Decimal("500.00"))])
        self.assertIsNone(payload.customer_id)
        self.assertIsNone(payload.seller_id)

    def test_05b_invoice_service_uses_payment_record_ids(self):
        """VULN-05: generate_invoice source must reference payment.payer_id and payment.payee_id."""
        import inspect
        from app.payments import service as pay_svc
        src = inspect.getsource(pay_svc.generate_invoice)
        self.assertIn("payment.payer_id", src)
        self.assertIn("payment.payee_id", src)
        self.assertNotIn("data.customer_id", src)
        self.assertNotIn("data.seller_id", src)

    # ─── VULN-06 ─────────────────────────────────────────────────────────────

    def test_06_checkout_corrects_stale_cart_price(self):
        """VULN-06: Checkout must use live product price, not the stale cart price."""
        from app.services import marketplace as mkt

        # Restore product
        self.db.query(Product).filter(
            Product.product_id == self.product.product_id
        ).update({"price": 100.0, "stock_quantity": 50, "product_status": "AVAILABLE"})
        self.db.commit()

        cart = mkt.get_or_create_cart(self.db, self.buyer.id)
        # Clear any old items
        self.db.query(CartItem).filter(CartItem.cart_id == cart.cart_id).delete()
        self.db.flush()

        # Add with stale price 100
        ci = CartItem(cart_id=cart.cart_id, product_id=self.product.product_id,
                      quantity=2, unit_price=100.0, total_price=200.0)
        self.db.add(ci); self.db.flush()

        # Price changes to 150 before checkout
        self.db.query(Product).filter(
            Product.product_id == self.product.product_id
        ).update({"price": 150.0})
        self.db.commit()

        class Req:
            address_id = None
            payment_method = "COD"
        Req.address_id = self.address.address_id

        orders = mkt.checkout_order(self.db, self.buyer.id, Req())
        self.assertTrue(len(orders) > 0, "No orders created")
        self.assertEqual(float(orders[0].total_amount), 300.0,
            f"VULN-06: Expected 300.0 (150*2) but got {orders[0].total_amount}")

        # Restore
        self.db.query(Product).filter(
            Product.product_id == self.product.product_id
        ).update({"price": 100.0, "stock_quantity": 50, "product_status": "AVAILABLE"})
        self.db.commit()

    # ─── VULN-07 ─────────────────────────────────────────────────────────────

    def test_07a_first_helpful_vote_accepted(self):
        """VULN-07: First helpful vote increments the count."""
        # Use renter who has not voted yet
        resp = self.client.post(
            f"/api/v1/reviews/{self.review.review_id}/helpful",
            headers={"Authorization": f"Bearer {self.renter_token}"})
        self.assertEqual(resp.status_code, 200, resp.text)

    def test_07b_duplicate_vote_returns_409(self):
        """VULN-07: Second vote by the same user returns 409 Conflict."""
        # First vote
        self.client.post(
            f"/api/v1/reviews/{self.review.review_id}/helpful",
            headers={"Authorization": f"Bearer {self.owner_token}"})
        # Duplicate vote
        resp = self.client.post(
            f"/api/v1/reviews/{self.review.review_id}/helpful",
            headers={"Authorization": f"Bearer {self.owner_token}"})
        self.assertEqual(resp.status_code, 409, resp.text)
        self.assertIn("already", resp.json()["detail"].lower())

    def test_07c_vote_count_matches_unique_voters(self):
        """VULN-07: helpful_count equals number of unique ReviewHelpfulVote rows."""
        self.db.refresh(self.review)
        vote_count = self.db.query(ReviewHelpfulVote).filter(
            ReviewHelpfulVote.review_id == self.review.review_id).count()
        self.assertEqual(self.review.helpful_count, vote_count,
            f"VULN-07: Count mismatch helpful_count={self.review.helpful_count}, votes={vote_count}")

    # ─── VULN-08 ─────────────────────────────────────────────────────────────

    def _create_dispute(self) -> Dispute:
        d = Dispute(
            raised_by=self.buyer.id, against_user_id=self.seller.id,
            dispute_type="ORDER", reference_id=self.order.order_id,
            dispute_title="Test dispute", dispute_description="Testing",
            dispute_status="OPEN", priority="LOW")
        self.db.add(d); self.db.commit(); self.db.refresh(d)
        return d

    def test_08a_cannot_assign_dispute_to_non_admin(self):
        """VULN-08: Assigning a dispute to a farmer must return 400."""
        d = self._create_dispute()
        resp = self.client.post(
            f"/api/v1/admin/disputes/{d.dispute_id}/assign",
            json={"assigned_admin_id": self.stranger.id},
            headers={"Authorization": f"Bearer {self.admin_token}"})
        self.assertEqual(resp.status_code, 400, resp.text)
        self.assertIn("ADMIN", resp.json()["detail"].upper())

    def test_08b_dispute_can_be_assigned_to_admin(self):
        """VULN-08: Assigning a dispute to a valid admin must succeed."""
        d = self._create_dispute()
        resp = self.client.post(
            f"/api/v1/admin/disputes/{d.dispute_id}/assign",
            json={"assigned_admin_id": self.admin.id},
            headers={"Authorization": f"Bearer {self.admin_token}"})
        self.assertIn(resp.status_code, [200, 201], resp.text)


if __name__ == "__main__":
    unittest.main(verbosity=2)
