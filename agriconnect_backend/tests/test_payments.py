"""
End-to-end test script for the standalone Payments & Razorpay Integration module.
Tests: Order Creation, Signature Verification, Payments/Transactions Listing, Invoices, Refunds, and Webhooks.
"""
import requests
import json
import sys
import pymysql
from dotenv import dotenv_values

BASE = "http://127.0.0.1:8000"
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
            phones = ('9300000001', '9300000002')
            cur.execute("SELECT id FROM users WHERE phone IN (%s, %s)", phones)
            user_ids = [row[0] for row in cur.fetchall()]
            if user_ids:
                placeholders = ",".join(["%s"] * len(user_ids))
                cur.execute(f"DELETE FROM refunds WHERE payment_id IN (SELECT payment_id FROM payments WHERE payer_id IN ({placeholders}) OR payee_id IN ({placeholders}))", user_ids + user_ids)
                cur.execute(f"DELETE FROM invoice_items WHERE invoice_id IN (SELECT invoice_id FROM invoices WHERE customer_id IN ({placeholders}) OR seller_id IN ({placeholders}))", user_ids + user_ids)
                cur.execute(f"DELETE FROM invoices WHERE customer_id IN ({placeholders}) OR seller_id IN ({placeholders})", user_ids + user_ids)
                cur.execute(f"DELETE FROM transactions WHERE payer_id IN ({placeholders}) OR receiver_id IN ({placeholders})", user_ids + user_ids)
                cur.execute(f"DELETE FROM payments WHERE payer_id IN ({placeholders}) OR payee_id IN ({placeholders})", user_ids + user_ids)
                cur.execute("DELETE FROM user_roles WHERE user_id IN (SELECT id FROM users WHERE phone IN (%s, %s))", phones)
                cur.execute("DELETE FROM users WHERE phone IN (%s, %s)", phones)
            cur.execute("DELETE FROM otp_verifications WHERE phone IN (%s, %s)", phones)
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


print("=" * 60)
print("PAYMENTS MODULE — END-TO-END TESTS")
print("=" * 60)

clean_test_data()

# ── Step 1: Register and Auth Payer and Payee ────────────────────────────────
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

r = requests.post(f"{BASE}/api/v1/auth/register", json=payer_data)
test("Register payer (Farmer)", r, 201)
r = requests.post(f"{BASE}/api/v1/auth/register", json=payee_data)
test("Register payee (Equipment Owner)", r, 201)

verify_users_in_db(["9300000001", "9300000002"])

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

# Get user IDs
r = requests.get(f"{BASE}/api/v1/auth/me", headers=payer_headers)
payer_id = r.json().get("id")
r = requests.get(f"{BASE}/api/v1/auth/me", headers=payee_headers)
payee_id = r.json().get("id")
print(f"       Payer ID: {payer_id}")
print(f"       Payee ID: {payee_id}")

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

# ── Step 4: List Payments & Check Transaction Math ────────────────────────────
print("\n--- Step 4: List Payments & Check Settlement Transaction ---")
r = requests.get(f"{BASE}/api/v1/payments/my", headers=payer_headers)
if test("List my payments (Payer)", r, 200):
    items = r.json().get("items", [])
    print(f"       Payer payment count: {len(items)}")

r = requests.get(f"{BASE}/api/v1/payments/{payment_id}", headers=payee_headers)
test("Get specific payment by Payee", r, 200)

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

# ── Step 5: Generate & View Invoice ───────────────────────────────────────────
print("\n--- Step 5: Generate & View Tax Invoice ---")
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

# ── Step 6: Request Refund & Webhooks ─────────────────────────────────────────
print("\n--- Step 6: Request Refund & Webhook Test ---")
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
        print(f"       Refund ID #{ref_data['refund_id']} requested: INR {ref_data['refund_amount']} ({ref_data['refund_status']})")

    # Security Test: Prevent cumulative refund limit exploitation (500 + 1200 = 1700 > 1500, should fail 400)
    over_ref = ref_payload.copy()
    over_ref["refund_amount"] = "1200.00"
    r = requests.post(f"{BASE}/api/v1/payments/refunds", json=over_ref, headers=payer_headers)
    test("Prevent cumulative over-refunding (should fail 400)", r, 400)

    r = requests.get(f"{BASE}/api/v1/payments/refunds/my", headers=payer_headers)
    test("List my refund requests", r, 200)

# Test Razorpay Webhook endpoint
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
test("Razorpay Webhook receiver", r, 200)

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
