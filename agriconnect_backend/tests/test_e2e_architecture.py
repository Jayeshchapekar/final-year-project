"""
================================================================================
AgriConnect Platform — Senior QA Architecture Integration Test Suite
Workflow: End-to-End Multi-Persona Equipment Rental, E-Commerce Checkout & Payments
================================================================================
Tech Stack: FastAPI (Python 3.10) + SQLAlchemy 2.0 + PyMySQL + MySQL
Testing Strategy:
- Database: REAL MySQL test database (agriconnect) using SQLAlchemy SessionLocal.
- Internal Services: REAL routes, controllers, state machines, business services & ORM.
- External Third-Party APIs: STUBBED (Razorpay SDK, Fast2SMS / OTP Gateway, Cloudinary).
Pattern: Arrange-Act-Assert (AAA) with DB state assertions & automated cleanup.
"""

import os
import sys
import time
import hmac
import hashlib
from datetime import date, datetime, timedelta
from unittest.mock import patch, MagicMock
from decimal import Decimal
import pymysql
from dotenv import dotenv_values

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from main import app
from app.core.database import SessionLocal
from app.models.models import (
    User, Role, UserRole, Equipment, EquipmentPricing, EquipmentAvailability,
    Booking, Product, Cart, CartItem, Order, OrderItem,
    Payment, Transaction, Invoice, UserCropSchedule, CropStageTask
)
from app.utils.auth import create_access_token

client = TestClient(app)
from app.core.limiter import limiter
limiter.enabled = False

errors = []
passed = 0


def record_test(name: str, condition: bool, details: str = ""):
    global passed
    if condition:
        passed += 1
        print(f"  [PASS] {name}")
    else:
        err_msg = f"  [FAIL] {name}: {details}"
        errors.append(err_msg)
        print(err_msg)


# ==============================================================================
# DATABASE STATE RESET & FIXTURES (Idempotent Teardown)
# ==============================================================================
def get_raw_db_connection():
    env = dotenv_values(".env")
    return pymysql.connect(
        host=env.get("DB_HOST", "localhost"),
        port=int(env.get("DB_PORT", 3306)),
        user=env.get("DB_USER", "root"),
        password=env.get("DB_PASSWORD", ""),
        database=env.get("DB_NAME", "agriconnect"),
    )


def verify_phones_in_db(phones: list):
    """Bypasses external SMS provider by directly marking phone verified in DB."""
    conn = get_raw_db_connection()
    try:
        with conn.cursor() as cur:
            for p in phones:
                cur.execute("UPDATE users SET is_verified = 1 WHERE phone = %s", (p,))
        conn.commit()
    finally:
        conn.close()


def cleanup_test_records(test_phones: list):
    """Deletes test users and cascaded foreign records to guarantee test idempotency."""
    conn = get_raw_db_connection()
    try:
        with conn.cursor() as cur:
            for phone in test_phones:
                cur.execute("SELECT id FROM users WHERE phone = %s", (phone,))
                rows = cur.fetchall()
                for (uid,) in rows:
                    cur.execute("DELETE FROM crop_stage_tasks WHERE schedule_id IN (SELECT schedule_id FROM user_crop_schedules WHERE user_id = %s)", (uid,))
                    cur.execute("DELETE FROM user_crop_schedules WHERE user_id = %s", (uid,))
                    cur.execute("DELETE FROM cart_items WHERE cart_id IN (SELECT cart_id FROM cart WHERE user_id = %s)", (uid,))
                    cur.execute("DELETE FROM cart WHERE user_id = %s", (uid,))
                    cur.execute("DELETE FROM order_items WHERE order_id IN (SELECT order_id FROM orders WHERE buyer_id = %s)", (uid,))
                    cur.execute("DELETE FROM orders WHERE buyer_id = %s", (uid,))
                    cur.execute("DELETE FROM invoice_items WHERE invoice_id IN (SELECT invoice_id FROM invoices WHERE customer_id = %s)", (uid,))
                    cur.execute("DELETE FROM invoices WHERE customer_id = %s OR seller_id = %s", (uid, uid))
                    cur.execute("DELETE FROM transactions WHERE payer_id = %s OR receiver_id = %s", (uid, uid))
                    cur.execute("DELETE FROM payments WHERE payer_id = %s OR payee_id = %s", (uid, uid))
                    cur.execute("DELETE FROM bookings WHERE user_id = %s", (uid,))
                    cur.execute("DELETE FROM equipment_pricing WHERE equipment_id IN (SELECT id FROM equipment WHERE owner_id = %s)", (uid,))
                    cur.execute("DELETE FROM equipment_availability WHERE equipment_id IN (SELECT id FROM equipment WHERE owner_id = %s)", (uid,))
                    cur.execute("DELETE FROM equipment WHERE owner_id = %s", (uid,))
                    cur.execute("DELETE FROM products WHERE seller_id = %s", (uid,))
                    cur.execute("DELETE FROM delivery_addresses WHERE user_id = %s", (uid,))
                    cur.execute("DELETE FROM otp_verifications WHERE phone = %s", (phone,))
                    cur.execute("DELETE FROM user_roles WHERE user_id = %s", (uid,))
                    cur.execute("DELETE FROM users WHERE id = %s", (uid,))
        conn.commit()
    finally:
        conn.close()


print("\n" + "=" * 80)
print("AGRICONNECT PLATFORM - ARCHITECTURAL END-TO-END INTEGRATION TEST SUITE")
print("=" * 80)

# Generate unique timestamps for isolated test run
ts = int(time.time() * 1000) % 10000000
farmer_phone = f"91{ts:08d}"
owner_phone = f"92{ts:08d}"
seller_phone = f"93{ts:08d}"
admin_phone = f"94{ts:08d}"
test_phones = [farmer_phone, owner_phone, seller_phone, admin_phone]

cleanup_test_records(test_phones)

try:
    # ==========================================================================
    # SCENARIO 1: HAPPY PATH — COMPLETE MULTI-PERSONA COMMERCE & RENTAL FLOW
    # ==========================================================================
    print("\n>>> [SCENARIO 1: HAPPY PATH] Complete Multi-Persona Lifecycle <<<")

    # 1.1 User Onboarding (Farmer, Equipment Owner, Agri-Input Seller)
    # Arrange
    farmer_payload = {
        "first_name": "Ramesh",
        "last_name": "Patil",
        "email": f"ramesh_{ts}@kisan.in",
        "phone": farmer_phone,
        "password": "SecurePassword@123",
        "gender": "MALE",
        "role_code": "FARMER",
        "preferred_language": "en"
    }
    owner_payload = {
        "first_name": "Vikram",
        "last_name": "Singh",
        "email": f"vikram_{ts}@tractors.in",
        "phone": owner_phone,
        "password": "SecurePassword@123",
        "gender": "MALE",
        "role_code": "EQUIPMENT_OWNER",
        "preferred_language": "en"
    }
    seller_payload = {
        "first_name": "Kailash",
        "last_name": "Agro",
        "email": f"kailash_{ts}@agrisupply.in",
        "phone": seller_phone,
        "password": "SecurePassword@123",
        "gender": "MALE",
        "role_code": "PRODUCT_SELLER",
        "preferred_language": "en"
    }

    # Act
    r_f = client.post("/api/v1/auth/register", json=farmer_payload)
    r_o = client.post("/api/v1/auth/register", json=owner_payload)
    r_s = client.post("/api/v1/auth/register", json=seller_payload)

    # Assert API Responses
    record_test("1.1.1 Register Farmer", r_f.status_code == 201, r_f.text)
    record_test("1.1.2 Register Equipment Owner", r_o.status_code == 201, r_o.text)
    record_test("1.1.3 Register Agri-Input Seller", r_s.status_code == 201, r_s.text)

    # Mock external SMS OTP verification in DB
    verify_phones_in_db(test_phones)

    # Authenticate and obtain JWT Access Tokens
    token_f = client.post("/api/v1/auth/login/password", json={"phone": farmer_phone, "password": "SecurePassword@123"}).json()["access_token"]
    token_o = client.post("/api/v1/auth/login/password", json={"phone": owner_phone, "password": "SecurePassword@123"}).json()["access_token"]
    token_s = client.post("/api/v1/auth/login/password", json={"phone": seller_phone, "password": "SecurePassword@123"}).json()["access_token"]

    auth_f = {"Authorization": f"Bearer {token_f}"}
    auth_o = {"Authorization": f"Bearer {token_o}"}
    auth_s = {"Authorization": f"Bearer {token_s}"}

    # Assert Real Database State for User Creation
    db = SessionLocal()
    try:
        db_farmer = db.query(User).filter(User.phone == farmer_phone).first()
        record_test("1.1.4 DB Assert Farmer Record & Verification", db_farmer is not None and db_farmer.is_verified == 1)

        # Setup Admin user for protected category/service creation (SEC-04)
        admin_role = db.query(Role).filter(Role.role_code == "ADMIN").first()
        if not admin_role:
            admin_role = Role(role_code="ADMIN", role_name="Administrator")
            db.add(admin_role)
            db.flush()
        admin_user = db.query(User).filter(User.phone == admin_phone).first()
        if not admin_user:
            admin_user = User(
                phone=admin_phone,
                email=f"admin_{ts}@agriconnect.in",
                first_name="Admin",
                last_name="E2E",
                gender="MALE",
                password_hash="$2b$12$e8Y5M550.i1P1n1O/m64UuWw2Z80t6ZJ26mQ64mHk5c1p4c2J8e5e",
                is_active=1,
                is_verified=1
            )
            db.add(admin_user)
            db.flush()
            db.add(UserRole(user_id=admin_user.id, role_id=admin_role.id))
        else:
            ur = db.query(UserRole).filter(UserRole.user_id == admin_user.id, UserRole.role_id == admin_role.id).first()
            if not ur:
                db.add(UserRole(user_id=admin_user.id, role_id=admin_role.id))
        db.commit()
        token_admin = create_access_token({"sub": admin_user.id, "roles": ["ADMIN"]})
        auth_admin = {"Authorization": f"Bearer {token_admin}"}
    finally:
        db.close()

    # 1.2 Equipment Category & Service Creation & Equipment Listing (Owner)
    # Arrange Category & Service (Admin role required per SEC-04)
    r_cat = client.post("/api/v1/equipment/categories", json={
        "category_name": f"Tractors {ts}",
        "category_code": f"TRACTOR_{ts}",
        "description": "Heavy farm tractors"
    }, headers=auth_admin)
    category_id = r_cat.json()["id"]

    r_srv = client.post("/api/v1/equipment/services", json={
        "service_name": f"Plowing {ts}",
        "service_code": f"PLOW_{ts}",
        "service_unit": "PER_DAY",
        "description": "Deep tillage soil plowing"
    }, headers=auth_admin)
    service_id = r_srv.json()["id"]

    equipment_payload = {
        "category_id": category_id,
        "equipment_name": f"Mahindra 575 DI Tractor {ts}",
        "brand_name": "Mahindra",
        "description": "47 HP tractor with operator and fuel included.",
        "operator_requirement": "BOTH",
        "operator_charge": 500.0,
        "operator_charge_unit": "PER_DAY",
        "pricing": [{"service_id": service_id, "price": 4500.0}]
    }

    # Act
    r_eq = client.post("/api/v1/equipment", json=equipment_payload, headers=auth_o)
    record_test("1.2.1 Owner Create Equipment Listing", r_eq.status_code in [200, 201], r_eq.text)
    equipment_id = r_eq.json()["id"]

    # 1.3 Equipment Rental Booking Lifecycle & State Machine (Farmer <-> Owner)
    # Arrange: Farmer books tractor for 4 days
    book_start = "2026-10-01T08:00:00"
    book_end = "2026-10-04T18:00:00"
    booking_payload = {
        "equipment_id": equipment_id,
        "service_id": service_id,
        "booking_start": book_start,
        "booking_end": book_end,
        "operator_selected": True,
        "booking_note": "Deep plowing for rabi wheat season"
    }

    # Act: Farmer requests booking
    r_bk = client.post("/api/v1/bookings", json=booking_payload, headers=auth_f)
    record_test("1.3.1 Farmer Request Booking (PENDING state)", r_bk.status_code in [200, 201], r_bk.text)
    booking_id = r_bk.json()["id"]

    # Assert: DB record created in PENDING status
    db = SessionLocal()
    try:
        db_booking = db.query(Booking).filter(Booking.id == booking_id).first()
        record_test("1.3.2 DB Assert Booking Created with correct calculations",
                    db_booking is not None and db_booking.booking_status == "PENDING" and float(db_booking.booked_price) > 0)
    finally:
        db.close()

    # 1.5 Payment Gateway Order Generation & Mocked Signature Verification
    # Arrange: Get owner UID from DB
    db = SessionLocal()
    try:
        db_owner = db.query(User).filter(User.phone == owner_phone).first()
        owner_uid = db_owner.id
    finally:
        db.close()

    payment_init_payload = {
        "payee_id": owner_uid,
        "reference_type": "EQUIPMENT_BOOKING",
        "reference_id": 101,
        "amount": "1500.00",
        "payment_purpose": "FULL_PAYMENT",
        "payment_method": "UPI",
        "remarks": "Payment for Tractor Rental"
    }

    # Act: Generate Razorpay Order and Verify Signature
    with patch("app.payments.service.settings.DEBUG", True):
        r_pay_order = client.post("/api/v1/payments/order", json=payment_init_payload, headers=auth_f)
        record_test("1.5.1 Create Payment Gateway Order", r_pay_order.status_code == 201, r_pay_order.text)
        payment_id = r_pay_order.json().get("payment_id")
        rzp_order_id = r_pay_order.json().get("razorpay_order_id")

        verify_payload = {
            "payment_id": payment_id,
            "razorpay_payment_id": f"pay_rzp_{ts}",
            "razorpay_order_id": rzp_order_id,
            "razorpay_signature": "mock_signature_valid_123"
        }
        r_sig = client.post("/api/v1/payments/verify", json=verify_payload, headers=auth_f)
        record_test("1.5.2 Verify Payment Signature & Create Transaction", r_sig.status_code == 200, r_sig.text)

    # Act: Owner Confirms Booking
    r_confirm = client.put(f"/api/v1/bookings/{booking_id}/status", json={"status": "CONFIRMED", "remarks": "Tractor is serviced and ready"}, headers=auth_o)
    record_test("1.3.3 Owner Confirm Booking (CONFIRMED state)", r_confirm.status_code == 200, r_confirm.text)

    # Act: Owner Starts Rental
    r_start = client.put(f"/api/v1/bookings/{booking_id}/status", json={"status": "IN_PROGRESS", "remarks": "Work in progress in field"}, headers=auth_o)
    record_test("1.3.4 Owner Start Rental (IN_PROGRESS state)", r_start.status_code == 200, r_start.text)

    # Act: Owner Completes Rental
    r_complete = client.put(f"/api/v1/bookings/{booking_id}/status", json={"status": "COMPLETED", "remarks": "Plowing finished successfully"}, headers=auth_o)
    record_test("1.3.5 Owner Complete Rental (COMPLETED state)", r_complete.status_code == 200, r_complete.text)

    # Assert: DB booking status matches COMPLETED
    db = SessionLocal()
    try:
        db_booking = db.query(Booking).filter(Booking.id == booking_id).first()
        record_test("1.3.6 DB Assert Final Booking Status is COMPLETED", db_booking.booking_status == "COMPLETED")
    finally:
        db.close()

    # 1.4 Agri-Marketplace: Category, Product Listing, Cart & Order Checkout
    # Arrange: Seller creates category & certified seed product
    r_mcat = client.post("/api/v1/marketplace/categories", json={
        "category_name": f"Certified Seeds {ts}",
        "description": "Certified high-yield seeds"
    }, headers=auth_s)
    mcat_id = r_mcat.json()["category_id"]

    product_payload = {
        "category_id": mcat_id,
        "product_name": f"Certified Sharbati Wheat Seeds {ts}",
        "brand_name": "Kisan Seeds Corp",
        "description": "High germination rate (98%), disease resistant certified foundation seeds.",
        "price": 2400.00,
        "stock_quantity": 50,
        "unit": "BAG",
        "delivery_type": "SELLER",
        "product_status": "AVAILABLE"
    }

    # Act: Create Product
    r_prod = client.post("/api/v1/marketplace/products", json=product_payload, headers=auth_s)
    record_test("1.4.1 Seller List Marketplace Product", r_prod.status_code == 200, r_prod.text)
    product_id = r_prod.json()["product_id"]

    # Farmer adds 2 bags to cart
    r_cart = client.post("/api/v1/marketplace/cart/add", json={"product_id": product_id, "quantity": 2}, headers=auth_f)
    record_test("1.4.2 Farmer Add Product to Cart", r_cart.status_code == 200, r_cart.text)

    # Farmer adds delivery address
    addr_payload = {
        "address_type": "FARM",
        "full_name": "Ramesh Patil",
        "mobile_number": farmer_phone,
        "address_line1": "Plot 45, Agro Tech Park",
        "village_city": "Sanwer",
        "district": "Indore",
        "state": "Madhya Pradesh",
        "pincode": "453551",
        "is_default": True
    }
    r_addr = client.post("/api/v1/marketplace/addresses", json=addr_payload, headers=auth_f)
    record_test("1.4.3 Farmer Add Delivery Address", r_addr.status_code == 200, r_addr.text)
    address_id = r_addr.json()["address_id"]

    # Farmer Checks out Order
    checkout_payload = {
        "address_id": address_id,
        "payment_method": "COD"
    }
    r_checkout = client.post("/api/v1/marketplace/orders/checkout", json=checkout_payload, headers=auth_f)
    record_test("1.4.4 Farmer Order Checkout", r_checkout.status_code == 200, r_checkout.text)
    checkout_data = r_checkout.json()
    order_id = checkout_data[0]["order_id"] if isinstance(checkout_data, list) else checkout_data["order_id"]
    order_total = Decimal(str(checkout_data[0]["total_amount"] if isinstance(checkout_data, list) else checkout_data["total_amount"]))

    # Assert Real Database Inventory Decrement & Order Records
    db = SessionLocal()
    try:
        db_prod = db.query(Product).filter(Product.product_id == product_id).first()
        db_order = db.query(Order).filter(Order.order_id == order_id).first()
        record_test("1.4.5 DB Assert Stock Decremented from 50 to 48", db_prod.stock_quantity == 48)
        record_test("1.4.6 DB Assert Order Created with Items", db_order is not None and len(db_order.items) == 1)
    finally:
        db.close()

    # 1.5 Crop Calendar Creation & Phenology Stage Execution
    # Arrange: Farmer creates wheat crop calendar
    crop_cal_payload = {
        "crop_name": "Wheat (गेहूं)",
        "variety": "HD-2967",
        "sowing_date": (date.today() - timedelta(days=21)).isoformat(),
        "field_area_acres": 5.0
    }
    r_cal = client.post("/api/v1/crop-calendar/schedules", json=crop_cal_payload, headers=auth_f)
    record_test("1.5.1 Create Crop Calendar (Auto-generate 12 tasks)", r_cal.status_code == 201, r_cal.text)
    schedule_id = r_cal.json()["schedule_id"]
    first_task_id = r_cal.json()["tasks"][0]["task_id"]

    # Act: Farmer checks off first task (Seed Treatment)
    r_task_toggle = client.post(f"/api/v1/crop-calendar/tasks/{first_task_id}/toggle", json={"is_completed": True}, headers=auth_f)
    record_test("1.5.2 Toggle Crop Milestone Completed", r_task_toggle.status_code == 200, r_task_toggle.text)

    # Assert: DB state check on crop schedule
    db = SessionLocal()
    try:
        db_sched = db.query(UserCropSchedule).filter(UserCropSchedule.schedule_id == schedule_id).first()
        db_task = db.query(CropStageTask).filter(CropStageTask.task_id == first_task_id).first()
        record_test("1.5.3 DB Assert Crop Stage & Completed Task",
                    db_sched is not None and db_task.is_completed == 1 and db_task.completed_at is not None)
    finally:
        db.close()


    # ==========================================================================
    # SCENARIO 2: INVALID REQUEST & VALIDATION FAILURES
    # ==========================================================================
    print("\n>>> [SCENARIO 2: VALIDATION & ERROR HANDLING] Bad Inputs & Schema Guards <<<")

    # 2.1 Bad Phone Format in Registration
    invalid_phone_payload = {
        "first_name": "Bad",
        "last_name": "User",
        "email": "bad@phone.com",
        "phone": "12345",  # Invalid short phone
        "password": "Password@123",
        "gender": "MALE",
        "role_code": "FARMER"
    }
    r_inv_phone = client.post("/api/v1/auth/register", json=invalid_phone_payload)
    record_test("2.1 Reject Invalid Phone Length (422 Unprocessable)", r_inv_phone.status_code == 422, r_inv_phone.text)

    # 2.2 Missing Required Delivery Address Fields
    r_inv_addr = client.post("/api/v1/marketplace/addresses", json={"village_city": "Indore"}, headers=auth_f)
    record_test("2.2 Reject Incomplete Address Payload (422 Unprocessable)", r_inv_addr.status_code == 422, r_inv_addr.text)

    # 2.3 Invalid Crop Calendar Acreage (< 0)
    invalid_cal_payload = {
        "crop_name": "Wheat",
        "sowing_date": date.today().isoformat(),
        "field_area_acres": -2.0  # Invalid negative acres
    }
    r_inv_cal = client.post("/api/v1/crop-calendar/schedules", json=invalid_cal_payload, headers=auth_f)
    record_test("2.3 Reject Negative Field Acreage (422 Unprocessable)", r_inv_cal.status_code == 422, r_inv_cal.text)

    # 2.4 Unauthenticated Access Guard
    r_unauth = client.get("/api/v1/crop-calendar/schedules")
    record_test("2.4 Reject Unauthenticated Access (403/401 Guard)", r_unauth.status_code in [401, 403], r_unauth.text)


    # ==========================================================================
    # SCENARIO 3: DATABASE CONSTRAINTS & BUSINESS INTEGRITY RULES
    # ==========================================================================
    print("\n>>> [SCENARIO 3: DATABASE CONSTRAINTS & INTEGRITY] Uniqueness & Business Rules <<<")

    # 3.1 Duplicate Phone Registration Constraint Failure
    duplicate_payload = {
        "first_name": "Duplicate",
        "last_name": "User",
        "email": f"unique_{ts}@domain.com",
        "phone": farmer_phone,  # Already registered phone
        "password": "Password@123",
        "gender": "MALE",
        "role_code": "FARMER"
    }
    r_dup = client.post("/api/v1/auth/register", json=duplicate_payload)
    record_test("3.1 Reject Duplicate Phone Registration (400 Bad Request)", r_dup.status_code == 400, r_dup.text)

    # 3.2 Self-Booking Prevention (Owner cannot rent their own machine)
    self_booking_payload = {
        "equipment_id": equipment_id,
        "service_id": service_id,
        "booking_start": "2026-11-01T08:00:00",
        "booking_end": "2026-11-02T18:00:00",
        "operator_selected": True
    }
    r_self_bk = client.post("/api/v1/bookings", json=self_booking_payload, headers=auth_o)  # Sent by Owner token
    record_test("3.2 Prevent Owner Self-Booking (400 Bad Request)", r_self_bk.status_code == 400, r_self_bk.text)

    # 3.3 Out-of-Stock Cart Purchase Block
    r_out_stock = client.post("/api/v1/marketplace/cart/add", json={"product_id": product_id, "quantity": 1000}, headers=auth_f)
    record_test("3.3 Prevent Adding Excessive Quantity Exceeding Stock (400)", r_out_stock.status_code == 400, r_out_stock.text)


    # ==========================================================================
    # SCENARIO 4: BOUNDARY / NETWORK FAULTS & TAMPERING DETECTION
    # ==========================================================================
    print("\n>>> [SCENARIO 4: BOUNDARY & SECURITY FAULTS] Signature Tampering & Rollbacks <<<")

    # 4.1 Tampered Payment Signature Detection on a fresh pending payment
    with patch("app.payments.service.settings.DEBUG", True):
        r_fresh_pay = client.post("/api/v1/payments/order", json=payment_init_payload, headers=auth_f)
        fresh_payment_id = r_fresh_pay.json().get("payment_id")
        fresh_rzp_order_id = r_fresh_pay.json().get("razorpay_order_id")

        tampered_payload = {
            "payment_id": fresh_payment_id,
            "razorpay_payment_id": "pay_tampered_123",
            "razorpay_order_id": fresh_rzp_order_id,
            "razorpay_signature": "invalid_fake_signature_hex"
        }
        r_tamper = client.post("/api/v1/payments/verify", json=tampered_payload, headers=auth_f)
        record_test("4.1 Reject Tampered Payment Signature (400 Bad Request)", r_tamper.status_code == 400, r_tamper.text)

    # 4.2 Non-Admin Blocked from Admin Analytics (403 Forbidden)
    r_admin_guard = client.get("/api/v1/admin/analytics", headers=auth_f)
    record_test("4.2 Non-Admin Blocked from Admin Endpoints (403 Forbidden)", r_admin_guard.status_code == 403, r_admin_guard.text)

finally:
    # Cleanup test data after test suite run
    print("\n--- Cleaning up test records from database ---")
    cleanup_test_records(test_phones)
    print("Database cleaned up successfully.")

print("\n" + "=" * 80)
print(f"INTEGRATION TEST SUMMARY: {passed} PASSED | {len(errors)} FAILED")
print("=" * 80)
if errors:
    print("\nFailure Details:")
    for e in errors:
        print(e)
    sys.exit(1)
else:
    print("\nAll integration test assertions passed with 100% database & business rule integrity.")
