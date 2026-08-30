"""
End-to-end test script for the standalone Payments & Razorpay Integration module.
Tests: Order Creation, Signature Verification, Payments/Transactions Listing,
       Invoices, Refunds, Admin Refund Processing, Payment Summary, and Webhooks.
"""
import os
import sys
import json
import pymysql
from dotenv import dotenv_values
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from main import app

client = TestClient(app)
requests = client  # enables seamless client.post and client.get
BASE = ""
HEADERS = {"Content-Type": "application/json"}

errors = []
passed = 0


def test(name, response, expected_status=200):
    global passed
    if response.status_code == expected_status:
        passed += 1
        print(f"  PASS  {name} ({response.status_code})")
        return True
    else:
        errors.append(f"  FAIL  {name}: expected {expected_status}, got {response.status_code} — {response.text[:200]}")
        print(errors[-1])
        return False


def clean_test_data():
    env = dotenv_values(".env")
    conn = pymysql.connect(
        host=env.get("DB_HOST", "localhost"),
        port=int(env.get("DB_PORT", 3306)),
        user=env.get("DB_USER", "root"),
        password=env.get("DB_PASSWORD", ""),
        database=env.get("DB_NAME", "agriconnect"),
    )
    try:
        with conn.cursor() as cur:
            phones = ('9300000001', '9300000002', '9300000003')
            cur.execute("SELECT id FROM users WHERE phone IN (%s, %s, %s)", phones)
            user_ids = [row[0] for row in cur.fetchall()]
            if user_ids:
                placeholders = ",".join(["%s"] * len(user_ids))
                cur.execute(f"DELETE FROM refunds WHERE payment_id IN (SELECT payment_id FROM payments WHERE payer_id IN ({placeholders}) OR payee_id IN ({placeholders}))", user_ids + user_ids)
                cur.execute(f"DELETE FROM invoice_items WHERE invoice_id IN (SELECT invoice_id FROM invoices WHERE customer_id IN ({placeholders}) OR seller_id IN ({placeholders}))", user_ids + user_ids)
                cur.execute(f"DELETE FROM invoices WHERE customer_id IN ({placeholders}) OR seller_id IN ({placeholders})", user_ids + user_ids)
                cur.execute(f"DELETE FROM transactions WHERE payer_id IN ({placeholders}) OR receiver_id IN ({placeholders})", user_ids + user_ids)
                cur.execute(f"DELETE FROM payments WHERE payer_id IN ({placeholders}) OR payee_id IN ({placeholders})", user_ids + user_ids)
                cur.execute("DELETE FROM user_roles WHERE user_id IN (SELECT id FROM users WHERE phone IN (%s, %s, %s))", phones)
                cur.execute("DELETE FROM users WHERE phone IN (%s, %s, %s)", phones)
            cur.execute("DELETE FROM otp_verifications WHERE phone IN (%s, %s, %s)", phones)
        conn.commit()
    finally:
        conn.close()


def verify_users_in_db(phones: list):
    """Directly mark test users as verified so password login works."""
    env = dotenv_values(".env")
    conn = pymysql.connect(
        host=env.get("DB_HOST", "localhost"),
        port=int(env.get("DB_PORT", 3306)),
        user=env.get("DB_USER", "root"),
        password=env.get("DB_PASSWORD", ""),
        database=env.get("DB_NAME", "agriconnect"),
    )
    try:
        with conn.cursor() as cur:
            for phone in phones:
                cur.execute("UPDATE users SET is_verified = 1 WHERE phone = %s", (phone,))
        conn.commit()
        print("  INFO  Test users marked as verified in DB")
    finally:
        conn.close()


def assign_admin_role(phone: str):
    """Assign ADMIN role to a user for testing admin endpoints."""
    env = dotenv_values(".env")
    conn = pymysql.connect(
        host=env.get("DB_HOST", "localhost"),
        port=int(env.get("DB_PORT", 3306)),
        user=env.get("DB_USER", "root"),
        password=env.get("DB_PASSWORD", ""),
        database=env.get("DB_NAME", "agriconnect"),
    )
    try:
        with conn.cursor() as cur:
            # Get or create ADMIN role
            cur.execute("SELECT id FROM roles WHERE role_code = 'ADMIN'")
            role_row = cur.fetchone()
            if not role_row:
                import uuid
                role_id = str(uuid.uuid4())
                cur.execute(
                    "INSERT INTO roles (id, role_name, role_code, description) VALUES (%s, %s, %s, %s)",
                    (role_id, "Administrator", "ADMIN", "Platform administrator")
                )
            else:
                role_id = role_row[0]

            # Get user id
            cur.execute("SELECT id FROM users WHERE phone = %s", (phone,))
            user_row = cur.fetchone()
            if user_row:
                user_id = user_row[0]
                # Check if already assigned
                cur.execute("SELECT id FROM user_roles WHERE user_id = %s AND role_id = %s", (user_id, role_id))
                if not cur.fetchone():
                    import uuid
                    cur.execute(
                        "INSERT INTO user_roles (id, user_id, role_id) VALUES (%s, %s, %s)",
                        (str(uuid.uuid4()), user_id, role_id)
                    )
        conn.commit()
        print(f"  INFO  ADMIN role assigned to phone {phone}")
    finally:
        conn.close()


print("=" * 60)
print("PAYMENTS MODULE — END-TO-END TESTS")
print("=" * 60)

clean_test_data()

# ── Step 1: Register and Auth Payer, Payee, and Admin ────────────────────────
print("\n--- Step 1: Setup Test Users ---")
payer_data = {
    "first_name": "Raju",
    "last_name": "Farmer",
    "phone": "9300000001",
    "email": "payer@example.com",
    "password": "Password123",
    "gender": "MALE",
    "role_code": "FARMER",
}
payee_data = {
    "first_name": "Suresh",
    "last_name": "Owner",
    "phone": "9300000002",
    "email": "payee@example.com",
    "password": "Password123",
    "gender": "MALE",
    "role_code": "EQUIPMENT_OWNER",
}
admin_data = {
    "first_name": "Admin",
    "last_name": "User",
    "phone": "9300000003",
    "email": "admin@example.com",
    "password": "Password123",
    "gender": "MALE",
    "role_code": "FARMER",
}

r = requests.post(f"{BASE}/api/v1/auth/register", json=payer_data)
test("Register payer (Farmer)", r, 201)
r = requests.post(f"{BASE}/api/v1/auth/register", json=payee_data)
test("Register payee (Equipment Owner)", r, 201)
r = requests.post(f"{BASE}/api/v1/auth/register", json=admin_data)
test("Register admin user", r, 201)

verify_users_in_db(["9300000001", "9300000002", "9300000003"])
assign_admin_role("9300000003")

# Login Payer
r = requests.post(f"{BASE}/api/v1/auth/login/password", json={"phone": "9300000001", "password": "Password123"})
test("Login payer", r)
payer_token = r.json().get("access_token")
payer_headers = {"Authorization": f"Bearer {payer_token}", "Content-Type": "application/json"}

# Login Payee
r = requests.post(f"{BASE}/api/v1/auth/login/password", json={"phone": "9300000002", "password": "Password123"})
test("Login payee", r)
payee_token = r.json().get("access_token")
payee_headers = {"Authorization": f"Bearer {payee_token}", "Content-Type": "application/json"}

# Login Admin
r = requests.post(f"{BASE}/api/v1/auth/login/password", json={"phone": "9300000003", "password": "Password123"})
test("Login admin", r)
admin_token = r.json().get("access_token")
admin_headers = {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}

# Get user IDs
r = requests.get(f"{BASE}/api/v1/auth/me", headers=payer_headers)
payer_id = r.json().get("id")
r = requests.get(f"{BASE}/api/v1/auth/me", headers=payee_headers)
payee_id = r.json().get("id")
r = requests.get(f"{BASE}/api/v1/auth/me", headers=admin_headers)
admin_id = r.json().get("id")
print(f"       Payer ID: {payer_id}")
print(f"       Payee ID: {payee_id}")
print(f"       Admin ID: {admin_id}")

# ── Step 2: Create Razorpay Order ─────────────────────────────────────────────
print("\n--- Step 2: Create Razorpay Order ---")
order_payload = {
    "payee_id": payee_id,
    "reference_type": "EQUIPMENT_BOOKING",
    "reference_id": 101,
    "amount": "1500.00",
    "payment_purpose": "FULL_PAYMENT",
    "payment_method": "UPI",
    "remarks": "Payment for Tractor Rental #101"
}
r = requests.post(f"{BASE}/api/v1/payments/order", json=order_payload, headers=payer_headers)
payment_id = None
rzp_order_id = None
if test("Create Razorpay Order", r, 201):
    data = r.json()
    payment_id = data.get("payment_id")
    rzp_order_id = data.get("razorpay_order_id")
    print(f"       Created Payment #{payment_id}, Razorpay Order ID: {rzp_order_id}")
    if not rzp_order_id.startswith("rzp_"):
        errors.append("  FAIL  Expected order ID to start with rzp_")

# Prevent self payment
self_order = order_payload.copy()
self_order["payee_id"] = payer_id
r = requests.post(f"{BASE}/api/v1/payments/order", json=self_order, headers=payer_headers)
test("Create self-payment order (should fail 400)", r, 400)

# Invalid payee
bad_order = order_payload.copy()
bad_order["payee_id"] = "non-existent-user-id-12345"
r = requests.post(f"{BASE}/api/v1/payments/order", json=bad_order, headers=payer_headers)
test("Create order with invalid payee (should fail 404)", r, 404)

# ── Step 3: Verify Payment Signature ──────────────────────────────────────────
print("\n--- Step 3: Verify Payment Signature ---")
if payment_id and rzp_order_id:
    verify_payload = {
        "razorpay_order_id": rzp_order_id,
        "razorpay_payment_id": "pay_mock_998877",
        "razorpay_signature": "mock_signature_test_val",
        "payment_id": payment_id
    }
    r = requests.post(f"{BASE}/api/v1/payments/verify", json=verify_payload, headers=payer_headers)
    if test("Verify Razorpay Payment Signature", r, 200):
        data = r.json()
        status_val = data.get("payment_status")
        print(f"       Verified Status: {status_val}")
        if status_val != "SUCCESS":
            errors.append(f"  FAIL  Expected status SUCCESS, got {status_val}")

    # Verify unauthorized user cannot verify
    r = requests.post(f"{BASE}/api/v1/payments/verify", json=verify_payload, headers=payee_headers)
    test("Unauthorized verify attempt (should fail 403)", r, 403)

# ── Step 4: List Payments & Check Transaction Math ────────────────────────────
print("\n--- Step 4: List Payments & Check Settlement Transaction ---")
r = requests.get(f"{BASE}/api/v1/payments/my", headers=payer_headers)
if test("List my payments (Payer)", r, 200):
    items = r.json().get("items", [])
    print(f"       Payer payment count: {len(items)}")

r = requests.get(f"{BASE}/api/v1/payments/{payment_id}", headers=payee_headers)
test("Get specific payment by Payee", r, 200)

# Test invalid payment ID
r = requests.get(f"{BASE}/api/v1/payments/99999", headers=payer_headers)
test("Get non-existent payment (should fail 404)", r, 404)

# Test status filter validation
r = requests.get(f"{BASE}/api/v1/payments/my?status=INVALID_STATUS", headers=payer_headers)
test("Invalid status filter (should fail 400)", r, 400)

# Test valid status filter
r = requests.get(f"{BASE}/api/v1/payments/my?status=SUCCESS", headers=payer_headers)
if test("Valid status filter (SUCCESS)", r, 200):
    items = r.json().get("items", [])
    print(f"       Filtered payment count: {len(items)}")

txs = []
r = requests.get(f"{BASE}/api/v1/payments/transactions/my", headers=payee_headers)
if test("List settlement transactions (Payee)", r, 200):
    txs = r.json().get("items", [])
    if txs:
        tx = txs[0]
        print(f"       Transaction Gross: {tx['gross_amount']}, Comm (5%): {tx['platform_commission']}, Net: {tx['net_amount']}, Status: {tx['transaction_status']}")
        if float(tx['platform_commission']) != 75.0 or float(tx['net_amount']) != 1425.0:
            errors.append("  FAIL  Platform commission calculation incorrect! Expected 75.0 comm / 1425.0 net.")
        if tx['transaction_status'] != "SETTLED":
            errors.append(f"  FAIL  Expected transaction status SETTLED, got {tx['transaction_status']}")
    else:
        errors.append("  FAIL  No settlement transaction found for payee!")

# ── Step 5: Payment Summary ───────────────────────────────────────────────────
print("\n--- Step 5: Payment Summary ---")
r = requests.get(f"{BASE}/api/v1/payments/summary", headers=payer_headers)
if test("Get payment summary (Payer)", r, 200):
    summary = r.json()
    print(f"       Total Paid: {summary['total_paid']}, Pending: {summary['pending_amount']}, Refunded: {summary['total_refunded']}")
    if float(summary['total_paid']) != 1500.0:
        errors.append(f"  FAIL  Expected total_paid=1500.0, got {summary['total_paid']}")
    if summary['paid_count'] != 1:
        errors.append(f"  FAIL  Expected paid_count=1, got {summary['paid_count']}")

r = requests.get(f"{BASE}/api/v1/payments/summary", headers=payee_headers)
if test("Get payment summary (Payee)", r, 200):
    summary = r.json()
    print(f"       Total Received: {summary['total_received']}, Net Received: {summary['net_received']}, Commission: {summary['total_commission_deducted']}")
    if float(summary['total_received']) != 1500.0:
        errors.append(f"  FAIL  Expected total_received=1500.0, got {summary['total_received']}")

# ── Step 6: Generate & View Invoice ───────────────────────────────────────────
print("\n--- Step 6: Generate & View Tax Invoice ---")
invoice_id = None
if payment_id and txs:
    inv_payload = {
        "payment_id": payment_id,
        "transaction_id": txs[0]["transaction_id"],
        "customer_id": payer_id,
        "seller_id": payee_id,
        "billing_address": "At Post Shirpur, Taluka Shirpur, Dist Dhule, Maharashtra - 425405",
        "seller_gst_number": "27AAPCA1234F1Z9",
        "notes": "Thank you for renting with AgriConnect!",
        "items": [
            {
                "item_name": "Tractor Mahindra 575 Rental (5 Hours)",
                "quantity": "5.00",
                "unit": "hour",
                "unit_price": "285.71",  # ~1428.55
                "tax_percentage": "5.00"   # +5% GST = ~1500.00
            }
        ]
    }
    r = requests.post(f"{BASE}/api/v1/payments/invoices", json=inv_payload, headers=payee_headers)
    if test("Generate Tax Invoice", r, 201):
        inv_data = r.json()
        invoice_id = inv_data.get("invoice_id")
        inv_num = inv_data.get("invoice_number")
        tot = inv_data.get("total_amount")
        print(f"       Generated Invoice #{invoice_id} ({inv_num}) -> Total: INR {tot}")
        if len(inv_data.get("items", [])) != 1:
            errors.append("  FAIL  Invoice items list mismatch")

if invoice_id:
    r = requests.get(f"{BASE}/api/v1/payments/invoices/{invoice_id}", headers=payer_headers)
    test("Get invoice details (Payer)", r, 200)

    # Security Test: Verify duplicate invoice check prevents duplicate generation (400 Bad Request)
    r = requests.post(f"{BASE}/api/v1/payments/invoices", json=inv_payload, headers=payee_headers)
    test("Prevent duplicate invoice generation (should fail 400)", r, 400)

# ── Step 7: List My Invoices ──────────────────────────────────────────────────
print("\n--- Step 7: List My Invoices ---")
r = requests.get(f"{BASE}/api/v1/payments/invoices/my", headers=payer_headers)
if test("List my invoices (Payer)", r, 200):
    inv_list = r.json()
    print(f"       Payer invoice count: {inv_list['total']}")
    if inv_list['total'] < 1:
        errors.append("  FAIL  Expected at least 1 invoice for payer")

r = requests.get(f"{BASE}/api/v1/payments/invoices/my", headers=payee_headers)
if test("List my invoices (Payee/Seller)", r, 200):
    inv_list = r.json()
    print(f"       Payee invoice count: {inv_list['total']}")

# ── Step 8: Request Refund & Admin Processing ─────────────────────────────────
print("\n--- Step 8: Request Refund & Admin Processing ---")
refund_id = None
if payment_id:
    ref_payload = {
        "payment_id": payment_id,
        "refund_amount": "500.00",
        "refund_type": "PARTIAL",
        "refund_reason": "Operator arrived 2 hours late due to rain"
    }
    r = requests.post(f"{BASE}/api/v1/payments/refunds", json=ref_payload, headers=payer_headers)
    if test("Request partial refund", r, 201):
        ref_data = r.json()
        refund_id = ref_data['refund_id']
        print(f"       Refund ID #{refund_id} requested: INR {ref_data['refund_amount']} ({ref_data['refund_status']})")

    # Security Test: Prevent cumulative refund limit exploitation (500 + 1200 = 1700 > 1500, should fail 400)
    over_ref = ref_payload.copy()
    over_ref["refund_amount"] = "1200.00"
    r = requests.post(f"{BASE}/api/v1/payments/refunds", json=over_ref, headers=payer_headers)
    test("Prevent cumulative over-refunding (should fail 400)", r, 400)

    # Non-payer cannot request refund
    r = requests.post(f"{BASE}/api/v1/payments/refunds", json=ref_payload, headers=payee_headers)
    test("Non-payer refund request (should fail 403)", r, 403)

    r = requests.get(f"{BASE}/api/v1/payments/refunds/my", headers=payer_headers)
    test("List my refund requests", r, 200)

# ── Step 9: Admin Refund Processing ───────────────────────────────────────────
print("\n--- Step 9: Admin Refund Processing ---")

# Create a second refund to test rejection
refund_id_2 = None
if payment_id:
    ref_payload_2 = {
        "payment_id": payment_id,
        "refund_amount": "200.00",
        "refund_type": "PARTIAL",
        "refund_reason": "Equipment was damaged on arrival"
    }
    r = requests.post(f"{BASE}/api/v1/payments/refunds", json=ref_payload_2, headers=payer_headers)
    if test("Request second refund for rejection test", r, 201):
        refund_id_2 = r.json()['refund_id']

if refund_id:
    # Non-admin cannot process refund
    r = requests.put(
        f"{BASE}/api/v1/payments/refunds/{refund_id}/process",
        json={"action": "APPROVE", "remarks": "Test approve"},
        headers=payer_headers
    )
    test("Non-admin process refund (should fail 403)", r, 403)

    # Admin approves refund
    r = requests.put(
        f"{BASE}/api/v1/payments/refunds/{refund_id}/process",
        json={"action": "APPROVE", "remarks": "Approved: operator delay verified"},
        headers=admin_headers
    )
    if test("Admin approve refund", r, 200):
        ref_data = r.json()
        print(f"       Refund #{refund_id} status: {ref_data['refund_status']}, gateway_refund_id: {ref_data.get('gateway_refund_id')}")
        if ref_data['refund_status'] != "COMPLETED":
            errors.append(f"  FAIL  Expected COMPLETED after approval, got {ref_data['refund_status']}")

    # Cannot re-process already completed refund
    r = requests.put(
        f"{BASE}/api/v1/payments/refunds/{refund_id}/process",
        json={"action": "APPROVE", "remarks": "Double process attempt"},
        headers=admin_headers
    )
    test("Re-process completed refund (should fail 400)", r, 400)

if refund_id_2:
    # Admin rejects second refund
    r = requests.put(
        f"{BASE}/api/v1/payments/refunds/{refund_id_2}/process",
        json={"action": "REJECT", "remarks": "Insufficient evidence of equipment damage"},
        headers=admin_headers
    )
    if test("Admin reject refund", r, 200):
        ref_data = r.json()
        print(f"       Refund #{refund_id_2} status: {ref_data['refund_status']}")
        if ref_data['refund_status'] != "REJECTED":
            errors.append(f"  FAIL  Expected REJECTED, got {ref_data['refund_status']}")

# Non-existent refund
r = requests.put(
    f"{BASE}/api/v1/payments/refunds/99999/process",
    json={"action": "APPROVE"},
    headers=admin_headers
)
test("Process non-existent refund (should fail 404)", r, 404)

# ── Step 10: Webhook Test ─────────────────────────────────────────────────────
print("\n--- Step 10: Razorpay Webhook Test ---")
wh_payload = {
    "event": "payment.captured",
    "payload": {
        "payment": {
            "entity": {
                "id": "pay_mock_wh_001",
                "order_id": rzp_order_id or "rzp_mock_001",
                "status": "captured",
                "amount": 150000
            }
        }
    }
}
r = requests.post(f"{BASE}/api/v1/payments/webhook", json=wh_payload, headers={"X-Razorpay-Signature": "mock_signature"})
test("Razorpay Webhook receiver (payment.captured)", r, 200)

# Test payment.failed webhook
wh_fail_payload = {
    "event": "payment.failed",
    "payload": {
        "payment": {
            "entity": {
                "id": "pay_mock_wh_fail",
                "order_id": "rzp_non_existent_order",
                "status": "failed",
                "amount": 100000
            }
        }
    }
}
r = requests.post(f"{BASE}/api/v1/payments/webhook", json=wh_fail_payload, headers={"X-Razorpay-Signature": "mock_signature"})
test("Razorpay Webhook receiver (payment.failed)", r, 200)

# ── Step 11: Verify Updated Payment Summary After Refund ──────────────────────
print("\n--- Step 11: Verify Updated Summary After Refund ---")
r = requests.get(f"{BASE}/api/v1/payments/summary", headers=payer_headers)
if test("Get updated payment summary (Payer)", r, 200):
    summary = r.json()
    print(f"       Total Paid: {summary['total_paid']}, Refunded: {summary['total_refunded']}")
    if float(summary['total_refunded']) != 500.0:
        errors.append(f"  FAIL  Expected total_refunded=500.0 after approved refund, got {summary['total_refunded']}")

# ── Cleanup ───────────────────────────────────────────────────────────────────
clean_test_data()

# ── Summary ───────────────────────────────────────────────────────────────────
print("\n" + "=" * 60)
print(f"RESULTS: {passed} passed, {len(errors)} failed")
if errors:
    print("\nFailed tests:")
    for e in errors:
        print(e)
    sys.exit(1)
else:
    print("ALL PAYMENTS TESTS PASSED SUCCESSFULLY!")
    sys.exit(0)
print("=" * 60)
