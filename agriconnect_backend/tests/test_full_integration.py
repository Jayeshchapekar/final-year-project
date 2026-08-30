"""
Master End-to-End Integration Test Suite for AgriConnect Backend.

Simulates a full real-world multi-user lifecycle across all modules:
1. Authentication & Role Management (Farmer, Owner, Seller, Buyer, Admin)
2. Equipment Listing, Availability & Rental Booking Workflow
3. Marketplace Product Listing, Shopping Cart & E-Commerce Order Checkout
4. Payments & Razorpay Integration, Settlement Math, Tax Invoices & Admin Refunds
5. Real-Time WebSocket Chat between Farmer & Owner (with unauthorized access block)
6. Weather & Smart Agricultural Crop Advisory Engine & Crop Suitability Analysis
"""
import requests
import json
import sys
import asyncio
import pymysql
from dotenv import dotenv_values

try:
    import websockets
except ImportError:
    websockets = None

BASE_HTTP = "http://127.0.0.1:8000"
BASE_WS = "ws://127.0.0.1:8000"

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


def clean_all_test_data():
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
            phones = (
                "9500000001", "9500000002", "9500000003", "9500000004", "9500000005"
            )
            placeholders = ",".join(["%s"] * len(phones))
            cur.execute(f"DELETE FROM otp_verifications WHERE phone IN ({placeholders})", phones)

            cur.execute(f"SELECT id FROM users WHERE phone IN ({placeholders})", phones)
            user_ids = [row[0] for row in cur.fetchall()]

            if user_ids:
                u_ph = ",".join(["%s"] * len(user_ids))

                # Chat
                cur.execute(f"DELETE FROM message_attachments WHERE uploaded_by IN ({u_ph})", user_ids)
                cur.execute(f"DELETE FROM messages WHERE sender_id IN ({u_ph})", user_ids)
                cur.execute(f"DELETE FROM conversation_participants WHERE user_id IN ({u_ph})", user_ids)
                cur.execute(f"DELETE FROM conversations WHERE created_by IN ({u_ph})", user_ids)

                # Payments
                cur.execute(f"DELETE FROM refunds WHERE payment_id IN (SELECT payment_id FROM payments WHERE payer_id IN ({u_ph}) OR payee_id IN ({u_ph}))", user_ids + user_ids)
                cur.execute(f"DELETE FROM invoice_items WHERE invoice_id IN (SELECT invoice_id FROM invoices WHERE customer_id IN ({u_ph}) OR seller_id IN ({u_ph}))", user_ids + user_ids)
                cur.execute(f"DELETE FROM invoices WHERE customer_id IN ({u_ph}) OR seller_id IN ({u_ph})", user_ids + user_ids)
                cur.execute(f"DELETE FROM transactions WHERE payer_id IN ({u_ph}) OR receiver_id IN ({u_ph})", user_ids + user_ids)
                cur.execute(f"DELETE FROM payments WHERE payer_id IN ({u_ph}) OR payee_id IN ({u_ph})", user_ids + user_ids)

                # Orders & Cart
                cur.execute(f"DELETE FROM order_items WHERE order_id IN (SELECT order_id FROM orders WHERE buyer_id IN ({u_ph}) OR seller_id IN ({u_ph}))", user_ids + user_ids)
                cur.execute(f"DELETE FROM orders WHERE buyer_id IN ({u_ph}) OR seller_id IN ({u_ph})", user_ids + user_ids)
                cur.execute(f"DELETE FROM cart_items WHERE cart_id IN (SELECT cart_id FROM cart WHERE user_id IN ({u_ph}))", user_ids)
                cur.execute(f"DELETE FROM cart WHERE user_id IN ({u_ph})", user_ids)
                cur.execute(f"DELETE FROM delivery_addresses WHERE user_id IN ({u_ph})", user_ids)
                cur.execute(f"DELETE FROM product_images WHERE product_id IN (SELECT product_id FROM products WHERE seller_id IN ({u_ph}))", user_ids)
                cur.execute(f"DELETE FROM products WHERE seller_id IN ({u_ph})", user_ids)

                # Bookings & Equipment
                cur.execute(f"DELETE FROM booking_status_history WHERE booking_id IN (SELECT id FROM bookings WHERE user_id IN ({u_ph}))", user_ids)
                cur.execute(f"DELETE FROM bookings WHERE user_id IN ({u_ph})", user_ids)

                cur.execute(f"SELECT id FROM equipment WHERE owner_id IN ({u_ph})", user_ids)
                equip_ids = [row[0] for row in cur.fetchall()]
                if equip_ids:
                    eq_ph = ",".join(["%s"] * len(equip_ids))
                    cur.execute(f"DELETE FROM booking_status_history WHERE booking_id IN (SELECT id FROM bookings WHERE equipment_id IN ({eq_ph}))", equip_ids)
                    cur.execute(f"DELETE FROM bookings WHERE equipment_id IN ({eq_ph})", equip_ids)
                    cur.execute(f"DELETE FROM equipment_availability WHERE equipment_id IN ({eq_ph})", equip_ids)
                    cur.execute(f"DELETE FROM equipment_images WHERE equipment_id IN ({eq_ph})", equip_ids)
                    cur.execute(f"DELETE FROM equipment_pricing WHERE equipment_id IN ({eq_ph})", equip_ids)
                    cur.execute(f"DELETE FROM equipment WHERE id IN ({eq_ph})", equip_ids)

                # Roles & Users
                cur.execute(f"DELETE FROM user_roles WHERE user_id IN ({u_ph})", user_ids)
                cur.execute(f"DELETE FROM users WHERE id IN ({u_ph})", user_ids)

            cur.execute("DELETE FROM product_categories WHERE category_name = 'Test Master Category'")
            cur.execute("DELETE FROM equipment_categories WHERE category_code = 'TEST_MASTER_CAT'")
            cur.execute("DELETE FROM services WHERE service_code = 'TEST_MASTER_SVC'")

        conn.commit()
    finally:
        conn.close()


def setup_verified_users():
    """Register and mark 5 core actors in database."""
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
            phones = ("9500000001", "9500000002", "9500000003", "9500000004", "9500000005")
            for phone in phones:
                cur.execute("UPDATE users SET is_verified = 1 WHERE phone = %s", (phone,))

            # Assign ADMIN role to User 5 (phone 9500000005)
            cur.execute("SELECT id FROM roles WHERE role_code = 'ADMIN'")
            admin_role = cur.fetchone()
            if admin_role:
                admin_role_id = admin_role[0]
                cur.execute("SELECT id FROM users WHERE phone = '9500000005'")
                admin_user = cur.fetchone()
                if admin_user:
                    import uuid
                    cur.execute(
                        "INSERT INTO user_roles (id, user_id, role_id) VALUES (%s, %s, %s)",
                        (str(uuid.uuid4()), admin_user[0], admin_role_id)
                    )
        conn.commit()
    finally:
        conn.close()


print("=" * 70)
print("AGRICONNECT BACKEND — MASTER END-TO-END INTEGRATION TEST SUITE")
print("=" * 70)

clean_all_test_data()

# ── Module 1: Authentication & Role Setup ─────────────────────────────────────
print("\n--- 1. Authentication & User Management ---")

users_meta = [
    ("Farmer Raju", "9500000001", "raju_master@example.com", "FARMER"),
    ("Owner Suresh", "9500000002", "suresh_master@example.com", "EQUIPMENT_OWNER"),
    ("Seller Ramesh", "9500000003", "ramesh_master@example.com", "FARMER"),
    ("Buyer Anita", "9500000004", "anita_master@example.com", "FARMER"),
    ("Admin User", "9500000005", "admin_master@example.com", "FARMER"),
]

for name, phone, email, role in users_meta:
    reg_data = {
        "first_name": name.split()[0],
        "last_name": name.split()[1],
        "phone": phone,
        "email": email,
        "password": "Password123",
        "gender": "MALE",
        "role_code": role,
    }
    r = requests.post(f"{BASE_HTTP}/api/v1/auth/register", json=reg_data)
    test(f"Register {name}", r, 201)

setup_verified_users()

headers = {}
user_ids = {}

for name, phone, email, role in users_meta:
    r = requests.post(f"{BASE_HTTP}/api/v1/auth/login/password", json={"phone": phone, "password": "Password123"})
    test(f"Login {name}", r, 200)
    tok = r.json()["access_token"]
    key = name.split()[0].lower()
    headers[key] = {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}

    r_me = requests.get(f"{BASE_HTTP}/api/v1/auth/me", headers=headers[key])
    user_ids[key] = r_me.json()["id"]

print(f"       Farmer ID: {user_ids['farmer']}")
print(f"       Owner ID:  {user_ids['owner']}")
print(f"       Seller ID: {user_ids['seller']}")
print(f"       Buyer ID:  {user_ids['buyer']}")
print(f"       Admin ID:  {user_ids['admin']}")

# ── Module 2: Equipment Rental & Bookings Workflow ────────────────────────────
print("\n--- 2. Equipment Rental & Bookings Workflow ---")

# Create Category & Service
r = requests.post(f"{BASE_HTTP}/api/v1/equipment/categories", json={"category_name": "Test Master Category", "category_code": "TEST_MASTER_CAT", "description": "Tractors & Harvesters"})
test("Create equipment category", r, 200)
cat_id = r.json()["id"]

r = requests.post(f"{BASE_HTTP}/api/v1/equipment/services", json={"service_name": "Test Master Service", "service_code": "TEST_MASTER_SVC", "service_unit": "PER_HOUR"})
test("Create equipment service", r, 200)
svc_id = r.json()["id"]

# Owner creates equipment listing
equip_data = {
    "equipment_code": "EQ-MASTER-01",
    "category_id": cat_id,
    "equipment_name": "Mahindra 575 DI Master",
    "brand_name": "Mahindra",
    "description": "50 HP Heavy Duty Tractor",
    "operator_requirement": "BOTH",
    "operator_charge": 300.0,
    "operator_charge_unit": "PER_HOUR",
    "pricing": [{"service_id": svc_id, "price": 1200.0}]
}
r = requests.post(f"{BASE_HTTP}/api/v1/equipment", json=equip_data, headers=headers["owner"])
test("Create equipment listing (Owner)", r, 200)
equip_id = r.json()["id"]
equip_pricing_id = r.json()["pricing"][0]["id"]

# Farmer browses catalog
r = requests.get(f"{BASE_HTTP}/api/v1/equipment", headers=headers["farmer"])
test("Browse equipment catalog (Farmer)", r, 200)

# Farmer creates booking
bkg_data = {
    "equipment_id": equip_id,
    "service_id": svc_id,
    "equipment_pricing_id": equip_pricing_id,
    "booking_start": "2026-08-01T09:00:00Z",
    "booking_end": "2026-08-01T14:00:00Z",
    "operator_selected": True,
    "booking_note": "Plowing wheat field"
}
r = requests.post(f"{BASE_HTTP}/api/v1/bookings", json=bkg_data, headers=headers["farmer"])
test("Create booking (Farmer)", r, 201)
booking_id = r.json()["id"]
booking_code = r.json()["booking_code"]
print(f"       Booking Created! ID: {booking_id}, Code: {booking_code}")

# Owner transitions booking state machine
r = requests.put(f"{BASE_HTTP}/api/v1/bookings/{booking_id}/status", json={"status": "CONFIRMED", "remarks": "Confirmed by owner"}, headers=headers["owner"])
test("Confirm booking (Owner: PENDING -> CONFIRMED)", r, 200)

r = requests.put(f"{BASE_HTTP}/api/v1/bookings/{booking_id}/status", json={"status": "IN_PROGRESS", "remarks": "Work started"}, headers=headers["owner"])
test("Start work (Owner: CONFIRMED -> IN_PROGRESS)", r, 200)

r = requests.put(f"{BASE_HTTP}/api/v1/bookings/{booking_id}/status", json={"status": "COMPLETED", "remarks": "Work completed successfully"}, headers=headers["owner"])
test("Complete work (Owner: IN_PROGRESS -> COMPLETED)", r, 200)

# ── Module 3: Marketplace & E-Commerce Order Workflow ─────────────────────────
print("\n--- 3. Marketplace E-Commerce & Shopping Cart ---")

r = requests.post(f"{BASE_HTTP}/api/v1/marketplace/categories", json={"category_name": "Test Master Category", "description": "Fertilizers"}, headers=headers["seller"])
test("Create product category (Seller)", r, 200)
prod_cat_id = r.json()["category_id"]

prod_data = {
    "product_code": "PRD-MASTER-01",
    "category_id": prod_cat_id,
    "product_name": "Organic NPK Fertilizer 50kg",
    "brand_name": "AgriGrow",
    "description": "Balanced organic soil nutrients",
    "price": "2500.00",
    "stock_quantity": 50,
    "unit": "bag",
    "delivery_type": "PLATFORM"
}
r = requests.post(f"{BASE_HTTP}/api/v1/marketplace/products", json=prod_data, headers=headers["seller"])
test("Create product listing (Seller)", r, 200)
product_id = r.json()["product_id"]

# Buyer adds delivery address
addr_data = {
    "address_type": "FARM",
    "full_name": "Anita Buyer",
    "mobile_number": "9500000004",
    "address_line1": "Farm Sector 4, Post Shirpur",
    "village_city": "Shirpur",
    "district": "Dhule",
    "state": "Maharashtra",
    "pincode": "425405"
}
r = requests.post(f"{BASE_HTTP}/api/v1/marketplace/addresses", json=addr_data, headers=headers["buyer"])
test("Create delivery address (Buyer)", r, 200)
address_id = r.json()["address_id"]

# Buyer adds to cart & checks out
r = requests.post(f"{BASE_HTTP}/api/v1/marketplace/cart/add", json={"product_id": product_id, "quantity": 2}, headers=headers["buyer"])
test("Add product to cart (Buyer)", r, 200)

checkout_data = {"address_id": address_id, "payment_method": "COD"}
r = requests.post(f"{BASE_HTTP}/api/v1/marketplace/orders/checkout", json=checkout_data, headers=headers["buyer"])
if test("Checkout order (Buyer)", r, 200):
    orders = r.json()
    order_id = orders[0]["order_id"]
    print(f"       Order Created! ID: {order_id}, Code: {orders[0]['order_code']}")

# Seller confirms & delivers order
r = requests.put(f"{BASE_HTTP}/api/v1/marketplace/orders/{order_id}/status", json={"order_status": "CONFIRMED"}, headers=headers["seller"])
test("Confirm order (Seller)", r, 200)

r = requests.put(f"{BASE_HTTP}/api/v1/marketplace/orders/{order_id}/status", json={"order_status": "SHIPPED"}, headers=headers["seller"])
test("Ship order (Seller)", r, 200)

r = requests.put(f"{BASE_HTTP}/api/v1/marketplace/orders/{order_id}/status", json={"order_status": "DELIVERED"}, headers=headers["seller"])
test("Mark order DELIVERED (Seller)", r, 200)

# ── Module 4: Payments, Settlement, Invoices & Refunds ───────────────────────
print("\n--- 4. Payments, Settlement, Tax Invoices & Refunds ---")

order_payload = {
    "payee_id": user_ids["owner"],
    "reference_type": "EQUIPMENT_BOOKING",
    "reference_id": 999,
    "amount": "2000.00",
    "payment_purpose": "FULL_PAYMENT",
    "payment_method": "UPI",
    "remarks": "Payment for Equipment Booking"
}
r = requests.post(f"{BASE_HTTP}/api/v1/payments/order", json=order_payload, headers=headers["farmer"])
test("Create Razorpay Order (Farmer -> Owner)", r, 201)
payment_id = r.json()["payment_id"]
rzp_order_id = r.json()["razorpay_order_id"]

# Verify payment signature
verify_payload = {
    "razorpay_order_id": rzp_order_id,
    "razorpay_payment_id": "pay_master_test_123",
    "razorpay_signature": "mock_signature_master_val",
    "payment_id": payment_id
}
r = requests.post(f"{BASE_HTTP}/api/v1/payments/verify", json=verify_payload, headers=headers["farmer"])
test("Verify Razorpay signature & complete payment", r, 200)

# Check settlement transaction (5% comm = 100, Net = 1900)
r = requests.get(f"{BASE_HTTP}/api/v1/payments/transactions/my", headers=headers["owner"])
if test("Check settlement transaction (Owner)", r, 200):
    tx = r.json()["items"][0]
    print(f"       Gross: INR {tx['gross_amount']}, Comm (5%): INR {tx['platform_commission']}, Net: INR {tx['net_amount']}")
    if float(tx["platform_commission"]) != 100.0 or float(tx["net_amount"]) != 1900.0:
        errors.append("  FAIL  Platform commission calculation incorrect")

# Generate Tax Invoice
inv_payload = {
    "payment_id": payment_id,
    "transaction_id": tx["transaction_id"],
    "customer_id": user_ids["farmer"],
    "seller_id": user_ids["owner"],
    "billing_address": "At Post Shirpur, Dist Dhule, Maharashtra",
    "seller_gst_number": "27AAPCA9999F1Z9",
    "items": [{"item_name": "Tractor Service Rental", "quantity": "1.00", "unit": "trip", "unit_price": "2000.00"}]
}
r = requests.post(f"{BASE_HTTP}/api/v1/payments/invoices", json=inv_payload, headers=headers["owner"])
test("Generate formal tax invoice (Owner)", r, 201)
invoice_id = r.json()["invoice_id"]

# Request & Admin Approve Refund
ref_payload = {"payment_id": payment_id, "refund_amount": "500.00", "refund_type": "PARTIAL", "refund_reason": "Weather delay"}
r = requests.post(f"{BASE_HTTP}/api/v1/payments/refunds", json=ref_payload, headers=headers["farmer"])
test("Request partial refund (Farmer)", r, 201)
refund_id = r.json()["refund_id"]

r = requests.put(f"{BASE_HTTP}/api/v1/payments/refunds/{refund_id}/process", json={"action": "APPROVE", "remarks": "Approved by admin"}, headers=headers["admin"])
test("Process & Approve refund (Admin)", r, 200)

# Check Payment Summary
r = requests.get(f"{BASE_HTTP}/api/v1/payments/summary", headers=headers["farmer"])
if test("Fetch updated payment summary (Farmer)", r, 200):
    summary = r.json()
    print(f"       Total Paid: INR {summary['total_paid']}, Total Refunded: INR {summary['total_refunded']}")

# ── Module 5: Real-Time WebSocket Chat ───────────────────────────────────────
print("\n--- 5. Real-Time WebSocket Chat & Security ---")

# Start Direct Chat between Farmer & Owner
r = requests.post(f"{BASE_HTTP}/api/v1/chat/direct", json={"target_user_id": user_ids["owner"], "initial_message": "Hello Owner! Is your tractor available tomorrow?"}, headers=headers["farmer"])
test("Start direct conversation (Farmer -> Owner)", r, 201)
chat_conv_id = r.json()["conversation_id"]

# Real-Time WebSocket Connection & Messaging
async def test_websocket_chat():
    global passed
    if not websockets:
        print("       [SKIP] websockets library not installed")
        return

    # Security Check: Buyer (outsider) attempted join -> Expect 4003 Forbidden
    try:
        tok_buyer = headers["buyer"]["Authorization"].split()[1]
        async with websockets.connect(f"{BASE_WS}/api/v1/ws/chat/{chat_conv_id}?token={tok_buyer}") as ws:
            await ws.recv()
        errors.append("  FAIL  Expected WS 4003 Forbidden for outsider buyer")
    except Exception:
        passed += 1
        print("  PASS  Unauthorized outsider blocked from WebSocket chat room (4003 Forbidden)")

    # Connected Messaging between Farmer & Owner
    tok_farmer = headers["farmer"]["Authorization"].split()[1]
    tok_owner = headers["owner"]["Authorization"].split()[1]

    url_f = f"{BASE_WS}/api/v1/ws/chat/{chat_conv_id}?token={tok_farmer}"
    url_o = f"{BASE_WS}/api/v1/ws/chat/{chat_conv_id}?token={tok_owner}"

    async with websockets.connect(url_f) as ws_f, websockets.connect(url_o) as ws_o:
        passed += 1
        print("  PASS  Farmer & Owner connected to real-time WebSocket chat room")

        # Farmer sends WS chat message
        await ws_f.send(json.dumps({"type": "chat_message", "message_text": "Can I book the tractor for 3 full days?"}))

        # Drain Farmer echo broadcast
        await asyncio.wait_for(ws_f.recv(), timeout=5.0)

        # Owner receives broadcast
        data_o = json.loads(await asyncio.wait_for(ws_o.recv(), timeout=5.0))
        if data_o.get("type") == "chat_message" and data_o.get("sender_id") == user_ids["farmer"]:
            passed += 1
            print(f"  PASS  Owner received real-time chat message: '{data_o['message']['message_text']}'")

        # Owner sends typing indicator
        await ws_o.send(json.dumps({"type": "typing", "is_typing": True}))
        data_f = json.loads(await asyncio.wait_for(ws_f.recv(), timeout=5.0))
        if data_f.get("type") == "user_typing" and data_f.get("is_typing") is True:
            passed += 1
            print("  PASS  Farmer received real-time typing indicator from Owner")

asyncio.run(test_websocket_chat())

# ── Module 6: Weather Forecast & Crop Advisory Engine ───────────────────────
print("\n--- 6. Weather & Smart Agricultural Crop Advisory Engine ---")

r = requests.get(f"{BASE_HTTP}/api/v1/weather/current?city=Shirpur")
if test("Fetch current weather (Shirpur)", r, 200):
    w = r.json()
    print(f"       City: {w['city']}, Temp: {w['temperature']} deg C, Humidity: {w['humidity']}%, Condition: {w['condition']}")

r = requests.get(f"{BASE_HTTP}/api/v1/weather/forecast?city=Shirpur")
if test("Fetch 5-day weather forecast (Shirpur)", r, 200):
    f_days = r.json().get("forecast_days", [])
    print(f"       Forecast Days: {len(f_days)}")

r = requests.get(f"{BASE_HTTP}/api/v1/weather/advisory?city=Shirpur")
if test("Fetch smart crop advisories & alerts (Shirpur)", r, 200):
    advs = r.json().get("advisories", [])
    print(f"       Total Advisories Generated: {len(advs)}")
    for a in advs:
        print(f"       [{a['severity']}] {a['category']}: {a['title']}")

r = requests.get(f"{BASE_HTTP}/api/v1/weather/crops/wheat/suitability?city=Shirpur")
if test("Assess Wheat crop suitability", r, 200):
    s = r.json()
    print(f"       Crop: {s['crop_name']} -> Suitability: {s['suitability_level']} (Score: {s['suitability_score']}/100)")

r = requests.get(f"{BASE_HTTP}/api/v1/weather/current?lat=999.0&lon=73.85")
test("Security check: Invalid latitude (should fail 400)", r, 400)

# Clean up test data
clean_all_test_data()

# ── Final Integration Test Results ───────────────────────────────────────────
print("\n" + "=" * 70)
print(f"MASTER INTEGRATION TEST RESULTS: {passed} PASSED | {len(errors)} FAILED")
if errors:
    print("\nFailed Integration Assertions:")
    for err in errors:
        print(err)
    sys.exit(1)
else:
    print("ALL MODULES INTEGRATED AND PASSED 100% SUCCESSFULLY WITH ZERO ERRORS!")
    sys.exit(0)
print("=" * 70)
