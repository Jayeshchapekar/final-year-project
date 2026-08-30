"""
End-to-end test script for the Marketplace & E-Commerce module.
Tests: Categories, Products CRUD, Cart operations, Delivery Addresses, Checkout, and Order Status workflows.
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
            cur.execute("DELETE FROM order_items WHERE order_id IN (SELECT order_id FROM orders WHERE buyer_id IN (SELECT id FROM users WHERE phone IN ('9200000001', '9200000002')))")
            cur.execute("DELETE FROM orders WHERE buyer_id IN (SELECT id FROM users WHERE phone IN ('9200000001', '9200000002'))")
            cur.execute("DELETE FROM cart_items WHERE cart_id IN (SELECT cart_id FROM cart WHERE user_id IN (SELECT id FROM users WHERE phone IN ('9200000001', '9200000002')))")
            cur.execute("DELETE FROM cart WHERE user_id IN (SELECT id FROM users WHERE phone IN ('9200000001', '9200000002'))")
            cur.execute("DELETE FROM delivery_addresses WHERE user_id IN (SELECT id FROM users WHERE phone IN ('9200000001', '9200000002'))")
            cur.execute("DELETE FROM product_images WHERE product_id IN (SELECT product_id FROM products WHERE seller_id IN (SELECT id FROM users WHERE phone IN ('9200000001', '9200000002')))")
            cur.execute("DELETE FROM products WHERE seller_id IN (SELECT id FROM users WHERE phone IN ('9200000001', '9200000002'))")
            cur.execute("DELETE FROM product_categories WHERE category_name = 'Organic Fertilizers & Composts'")
            cur.execute("DELETE FROM otp_verifications WHERE phone IN ('9200000001', '9200000002')")
            cur.execute("DELETE FROM user_roles WHERE user_id IN (SELECT id FROM users WHERE phone IN ('9200000001', '9200000002'))")
            cur.execute("DELETE FROM users WHERE phone IN ('9200000001', '9200000002')")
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
print("MARKETPLACE MODULE — END-TO-END TESTS")
print("=" * 60)

# ── Step 0: Health check ──────────────────────────────────────────────────────
print("\n--- Health Check ---")
r = requests.get(f"{BASE}/health")
test("Health check", r)

# ── Step 1: Register two users (seller + buyer) ──────────────────────────────
print("\n--- Register Users ---")
clean_test_data()

seller_data = {
    "first_name": "TestSeller",
    "last_name": "AgriStore",
    "email": "testseller_mkt@test.com",
    "phone": "9200000001",
    "password": "test1234",
    "gender": "MALE",
    "role_code": "PRODUCT_SELLER"
}
r = requests.post(f"{BASE}/api/v1/auth/register", json=seller_data)
test("Register seller", r, 201)

buyer_data = {
    "first_name": "TestBuyer",
    "last_name": "Farmer",
    "email": "testbuyer_mkt@test.com",
    "phone": "9200000002",
    "password": "test1234",
    "gender": "MALE",
    "role_code": "FARMER"
}
r = requests.post(f"{BASE}/api/v1/auth/register", json=buyer_data)
test("Register buyer", r, 201)

# Mark test users as verified
verify_users_in_db(["9200000001", "9200000002"])

# ── Step 2: Login both users ──────────────────────────────────────────────────
print("\n--- Login Users ---")

r = requests.post(f"{BASE}/api/v1/auth/login/password", json={"phone": "9200000001", "password": "test1234"})
if test("Login seller", r):
    seller_token = r.json().get("access_token")
    seller_headers = {**HEADERS, "Authorization": f"Bearer {seller_token}"}
else:
    sys.exit(1)

r = requests.post(f"{BASE}/api/v1/auth/login/password", json={"phone": "9200000002", "password": "test1234"})
if test("Login buyer", r):
    buyer_token = r.json().get("access_token")
    buyer_headers = {**HEADERS, "Authorization": f"Bearer {buyer_token}"}
else:
    sys.exit(1)


# ── Step 3: Product Categories ────────────────────────────────────────────────
print("\n--- Product Categories ---")

cat_data = {
    "category_name": "Organic Fertilizers & Composts",
    "description": "Natural enrichment for soil health",
    "is_active": True
}
r = requests.post(f"{BASE}/api/v1/marketplace/categories", json=cat_data, headers=seller_headers)
if test("Create product category", r, 200):
    category_id = r.json().get("category_id")
else:
    category_id = 1

r = requests.get(f"{BASE}/api/v1/marketplace/categories")
test("List product categories", r)


# ── Step 4: Products CRUD ─────────────────────────────────────────────────────
print("\n--- Products CRUD ---")

prod_data = {
    "category_id": category_id,
    "product_name": "Premium Neem Cake Fertilizer",
    "brand_name": "AgriOrganic",
    "description": "100% pure cold-pressed neem cake for organic farming.",
    "price": 450.0,
    "stock_quantity": 100,
    "unit": "BAG",
    "delivery_type": "SELLER",
    "product_status": "AVAILABLE"
}
r = requests.post(f"{BASE}/api/v1/marketplace/products", json=prod_data, headers=seller_headers)
if test("Create product as seller", r, 200):
    product_id = r.json().get("product_id")
    product_code = r.json().get("product_code")
else:
    sys.exit(1)

r = requests.get(f"{BASE}/api/v1/marketplace/products")
test("List public products catalog", r)

r = requests.get(f"{BASE}/api/v1/marketplace/products/my", headers=seller_headers)
test("List seller's own products", r)

r = requests.get(f"{BASE}/api/v1/marketplace/products/{product_id}")
test("Get product details", r)

r = requests.put(f"{BASE}/api/v1/marketplace/products/{product_id}", json={"price": 425.0}, headers=seller_headers)
test("Update product price", r)


# ── Step 5: Delivery Addresses ────────────────────────────────────────────────
print("\n--- Delivery Addresses ---")

addr_data = {
    "address_type": "FARM",
    "full_name": "TestBuyer Farmer",
    "mobile_number": "9100000002",
    "address_line1": "Farm House #4, Green Valley Road",
    "village_city": "Khandala",
    "district": "Pune",
    "state": "Maharashtra",
    "pincode": "412802",
    "is_default": True
}
r = requests.post(f"{BASE}/api/v1/marketplace/addresses", json=addr_data, headers=buyer_headers)
if test("Create delivery address for buyer", r, 200):
    address_id = r.json().get("address_id")
else:
    sys.exit(1)

r = requests.get(f"{BASE}/api/v1/marketplace/addresses", headers=buyer_headers)
test("List buyer delivery addresses", r)


# ── Step 6: Shopping Cart Operations ──────────────────────────────────────────
print("\n--- Shopping Cart ---")

r = requests.get(f"{BASE}/api/v1/marketplace/cart", headers=buyer_headers)
test("Get initial empty cart", r)

cart_item_data = {
    "product_id": product_id,
    "quantity": 10
}
r = requests.post(f"{BASE}/api/v1/marketplace/cart/add", json=cart_item_data, headers=buyer_headers)
if test("Add product to cart (Qty: 10)", r, 200):
    cart_items = r.json().get("items", [])
    cart_item_id = cart_items[0]["cart_item_id"] if cart_items else None
    print(f"       Cart Total: Rs. {r.json().get('total_cart_amount')}")
else:
    sys.exit(1)

if cart_item_id:
    r = requests.put(f"{BASE}/api/v1/marketplace/cart/items/{cart_item_id}", json={"quantity": 5}, headers=buyer_headers)
    test("Update cart item quantity to 5", r)
    print(f"       Updated Total: Rs. {r.json().get('total_cart_amount')}")


# ── Step 7: Checkout & Order Processing ───────────────────────────────────────
print("\n--- Checkout & Orders ---")

checkout_data = {
    "address_id": address_id,
    "payment_method": "COD"
}
r = requests.post(f"{BASE}/api/v1/marketplace/orders/checkout", json=checkout_data, headers=buyer_headers)
if test("Checkout order from cart", r, 200):
    orders = r.json()
    order_id = orders[0]["order_id"]
    print(f"       Order Created! Code: {orders[0]['order_code']}, Amount: Rs. {orders[0]['total_amount']}")
else:
    sys.exit(1)

# Verify stock was deducted (100 - 5 = 95)
r = requests.get(f"{BASE}/api/v1/marketplace/products/{product_id}")
if r.status_code == 200:
    rem_stock = r.json().get("stock_quantity")
    print(f"       Verified Remaining Stock: {rem_stock} (expected 95)")
    if rem_stock == 95:
        passed += 1
        print("  PASS  Stock reduction verification")
    else:
        errors.append(f"  FAIL  Stock reduction verification: expected 95, got {rem_stock}")

r = requests.get(f"{BASE}/api/v1/marketplace/cart", headers=buyer_headers)
if r.status_code == 200 and len(r.json().get("items", [])) == 0:
    passed += 1
    print("  PASS  Cart emptied after checkout")
else:
    errors.append("  FAIL  Cart was not emptied after checkout")

r = requests.get(f"{BASE}/api/v1/marketplace/orders/my", headers=buyer_headers)
test("List buyer's orders", r)

r = requests.get(f"{BASE}/api/v1/marketplace/orders/received", headers=seller_headers)
test("List seller's received orders", r)

r = requests.get(f"{BASE}/api/v1/marketplace/orders/{order_id}", headers=buyer_headers)
test("Get order details", r)


# ── Step 8: Order Status Workflow ─────────────────────────────────────────────
print("\n--- Order Status Workflow ---")

r = requests.put(f"{BASE}/api/v1/marketplace/orders/{order_id}/status", json={"order_status": "CONFIRMED"}, headers=seller_headers)
test("Seller confirms order", r)

r = requests.put(f"{BASE}/api/v1/marketplace/orders/{order_id}/status", json={"order_status": "SHIPPED"}, headers=seller_headers)
test("Seller ships order", r)

r = requests.put(f"{BASE}/api/v1/marketplace/orders/{order_id}/status", json={"order_status": "DELIVERED"}, headers=seller_headers)
if test("Seller marks order as DELIVERED", r):
    pay_status = r.json().get("payment_status")
    print(f"       Auto Payment Status: {pay_status}")
    if pay_status == "PAID":
        passed += 1
        print("  PASS  Automatic COD payment marking to PAID")
    else:
        errors.append(f"  FAIL  Expected payment_status PAID, got {pay_status}")


# ── Step 9: Test Order Cancellation & Stock Restoration ───────────────────────
print("\n--- Order Cancellation & Stock Restoration ---")

# Add 10 items to cart and check out again
requests.post(f"{BASE}/api/v1/marketplace/cart/add", json={"product_id": product_id, "quantity": 10}, headers=buyer_headers)
r = requests.post(f"{BASE}/api/v1/marketplace/orders/checkout", json={"address_id": address_id, "payment_method": "COD"}, headers=buyer_headers)
if r.status_code == 200:
    cancel_order_id = r.json()[0]["order_id"]
    r_prod = requests.get(f"{BASE}/api/v1/marketplace/products/{product_id}")
    print(f"       Stock after 2nd checkout: {r_prod.json().get('stock_quantity')} (expected 85)")

    r_cancel = requests.put(f"{BASE}/api/v1/marketplace/orders/{cancel_order_id}/status", json={"order_status": "CANCELLED"}, headers=buyer_headers)
    test("Buyer cancels order", r_cancel)

    r_prod2 = requests.get(f"{BASE}/api/v1/marketplace/products/{product_id}")
    restored_stock = r_prod2.json().get("stock_quantity")
    print(f"       Stock after cancellation: {restored_stock} (expected 95)")
    if restored_stock == 95:
        passed += 1
        print("  PASS  Stock restoration on cancellation")
    else:
        errors.append(f"  FAIL  Stock restoration: expected 95, got {restored_stock}")


# ── Step 10: Clean up test users ──────────────────────────────────────────────
print("\n--- Clean Up ---")
clean_test_data()
print("  INFO  Test data cleaned from database")

print("\n" + "=" * 60)
print(f"RESULTS: {passed} PASSED | {len(errors)} FAILED")
if errors:
    print("\nErrors:")
    for e in errors:
        print(e)
    sys.exit(1)
else:
    print("\nALL MARKETPLACE TESTS PASSED SUCCESSFULLY!")
    sys.exit(0)
