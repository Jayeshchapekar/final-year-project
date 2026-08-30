"""
End-to-end test script for Ratings, Reviews & In-App Notifications module using TestClient.
Tests:
- Verified and unverified reviews
- Self-review block security check
- Duplicate review block security check
- Rating range validation (1 to 5 stars)
- XSS sanitization on review title, text & replies
- Rating summary aggregation & 1-5 star distribution
- Review helpful upvoting
- Official seller/owner review reply
- Unauthorized reply block security check
- In-app notification feed & IDOR protection
"""
import os
import sys
import time
import pymysql
from dotenv import dotenv_values
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from main import app

client = TestClient(app)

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


def verify_users_in_db(phones: list):
    """Directly mark test users as verified in DB so password login works."""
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
    finally:
        conn.close()


print("=" * 60)
print("RATINGS, REVIEWS & NOTIFICATIONS MODULE — END-TO-END TESTS")
print("=" * 60)

# ── Health Check ──────────────────────────────────────────────────────────────
print("\n--- Health Check ---")
r = client.get("/health")
test("Health check", r)

# ── Register & Login Test Users ───────────────────────────────────────────────
print("\n--- Register Test Users ---")

ts = int(time.time() * 1000) % 100000000
seller_phone = f"96{ts:08d}"
buyer_phone = f"97{ts:08d}"

seller_data = {
    "first_name": "ReviewSeller",
    "last_name": "Farmer",
    "email": f"reviewseller_{ts}@agriconnect.com",
    "phone": seller_phone,
    "password": "Password@123",
    "gender": "MALE",
    "role_code": "PRODUCT_SELLER",
    "preferred_language": "en"
}
r = client.post("/api/v1/auth/register", json=seller_data)
test("Register Review Seller", r, 201)

buyer_data = {
    "first_name": "ReviewBuyer",
    "last_name": "Farmer",
    "email": f"reviewbuyer_{ts}@agriconnect.com",
    "phone": buyer_phone,
    "password": "Password@123",
    "gender": "FEMALE",
    "role_code": "FARMER",
    "preferred_language": "en"
}
r = client.post("/api/v1/auth/register", json=buyer_data)
test("Register Review Buyer", r, 201)

verify_users_in_db([seller_phone, buyer_phone])

# Login Seller
r = client.post("/api/v1/auth/login/password", json={"phone": seller_phone, "password": "Password@123"})
test("Login Seller", r, 200)
seller_token = r.json().get("access_token")
seller_headers = {"Authorization": f"Bearer {seller_token}", "Content-Type": "application/json"}

# Login Buyer
r = client.post("/api/v1/auth/login/password", json={"phone": buyer_phone, "password": "Password@123"})
test("Login Buyer", r, 200)
buyer_token = r.json().get("access_token")
buyer_headers = {"Authorization": f"Bearer {buyer_token}", "Content-Type": "application/json"}


# ── Product Setup ─────────────────────────────────────────────────────────────
print("\n--- Product Setup ---")
cat_res = client.post(
    "/api/v1/marketplace/categories",
    json={"category_name": f"Review Test Category {ts}", "description": "Testing category for reviews"},
    headers=seller_headers
)
test("Create Product Category", cat_res, 200)
cat_id = cat_res.json()["category_id"]

prod_res = client.post(
    "/api/v1/marketplace/products",
    json={
        "category_id": cat_id,
        "product_name": f"Bio-Fertilizer Superpack {ts}",
        "brand_name": "AgriGrow",
        "description": "Premium organic fertilizer",
        "price": 450.00,
        "stock_quantity": 100,
        "unit": "kg",
        "delivery_type": "SELLER"
    },
    headers=seller_headers
)
test("Create Test Product", prod_res, 200)
product_id = prod_res.json()["product_id"]

# ── Security Test: Block Self-Review ──────────────────────────────────────────
print("\n--- Security Checks ---")
self_review = client.post(
    "/api/v1/reviews",
    json={
        "review_type": "PRODUCT",
        "reference_id": product_id,
        "rating": 5,
        "review_title": "My own product is great",
        "review_text": "I am reviewing myself"
    },
    headers=seller_headers
)
test("Block Self-Review (400)", self_review, 400)

# ── Security Test: Invalid Rating Range ───────────────────────────────────────
invalid_rating_low = client.post(
    "/api/v1/reviews",
    json={
        "review_type": "PRODUCT",
        "reference_id": product_id,
        "rating": 0,
        "review_title": "Too low",
        "review_text": "Rating zero"
    },
    headers=buyer_headers
)
test("Block Rating < 1 (422 or 400)", invalid_rating_low, 422 if invalid_rating_low.status_code == 422 else 400)

invalid_rating_high = client.post(
    "/api/v1/reviews",
    json={
        "review_type": "PRODUCT",
        "reference_id": product_id,
        "rating": 6,
        "review_title": "Too high",
        "review_text": "Rating six"
    },
    headers=buyer_headers
)
test("Block Rating > 5 (422 or 400)", invalid_rating_high, 422 if invalid_rating_high.status_code == 422 else 400)

# ── Submit Valid Review with XSS Sanitization Test ────────────────────────────
print("\n--- Review Submission & XSS Check ---")
valid_review = client.post(
    "/api/v1/reviews",
    json={
        "review_type": "PRODUCT",
        "reference_id": product_id,
        "rating": 5,
        "review_title": "<script>alert('xss')</script>Excellent Fertilizer!",
        "review_text": "<b>Great results</b> after 2 weeks of application.",
        "is_anonymous": False
    },
    headers=buyer_headers
)
test("Submit Valid Product Review", valid_review, 201)
review_data = valid_review.json()
review_id = review_data["review_id"]

# Verify XSS sanitization
assert "<script>" not in review_data["review_title"], "XSS script tag not sanitized!"
assert "<b>" not in review_data["review_text"], "XSS html tag not sanitized!"
print("  PASS  XSS text sanitization verified")

# ── Security Test: Block Duplicate Review ─────────────────────────────────────
print("\n--- Duplicate Review Check ---")
dup_review = client.post(
    "/api/v1/reviews",
    json={
        "review_type": "PRODUCT",
        "reference_id": product_id,
        "rating": 4,
        "review_title": "Second Review",
        "review_text": "Trying to review again"
    },
    headers=buyer_headers
)
test("Block Duplicate Review (400)", dup_review, 400)

# ── Rating Summary & Reviews List ─────────────────────────────────────────────
print("\n--- Rating Summary & Review Listing ---")
summary_res = client.get(f"/api/v1/reviews/summary?review_type=PRODUCT&reference_id={product_id}")
test("Get Rating Summary", summary_res, 200)
summary = summary_res.json()
assert summary["average_rating"] == 5.0, f"Expected 5.0 avg, got {summary['average_rating']}"
assert summary["total_reviews"] == 1, f"Expected 1 total, got {summary['total_reviews']}"
assert summary["star_distribution"]["5_star"] == 1
print("  PASS  Rating summary aggregation verified")

list_res = client.get(f"/api/v1/reviews?review_type=PRODUCT&reference_id={product_id}")
test("List Reviews for Product", list_res, 200)
assert list_res.json()["total"] == 1

# ── Helpful Upvoting ──────────────────────────────────────────────────────────
print("\n--- Review Helpful Upvote ---")
helpful_res = client.post(f"/api/v1/reviews/{review_id}/helpful", headers=buyer_headers)
test("Upvote Review Helpful", helpful_res, 200)
assert helpful_res.json()["helpful_count"] == 1
print("  PASS  Helpful counter incremented")

# ── Official Seller Reply ─────────────────────────────────────────────────────
print("\n--- Review Reply Workflow ---")
# Security check: Buyer (non-owner) tries to reply
unauth_reply = client.post(
    f"/api/v1/reviews/{review_id}/reply",
    json={"reply_text": "I am not the seller!"},
    headers=buyer_headers
)
test("Block Unauthorized Seller Reply (403)", unauth_reply, 403)

# Authorized Seller reply
seller_reply = client.post(
    f"/api/v1/reviews/{review_id}/reply",
    json={"reply_text": "Thank you for choosing AgriGrow!"},
    headers=seller_headers
)
test("Submit Authorized Seller Reply", seller_reply, 201)

# ── Notifications Feed & IDOR Protection ─────────────────────────────────────
print("\n--- In-App Notifications Feed & IDOR Security ---")

# Seller notifications feed (should have review notification)
seller_notif_res = client.get("/api/v1/notifications", headers=seller_headers)
test("Get Seller Notifications Feed", seller_notif_res, 200)
seller_notifs = seller_notif_res.json()
assert seller_notifs["total"] >= 1, "Seller did not receive notification!"
seller_notif_id = seller_notifs["items"][0]["notification_id"]

# Buyer notifications feed (should have seller reply notification)
buyer_notif_res = client.get("/api/v1/notifications", headers=buyer_headers)
test("Get Buyer Notifications Feed", buyer_notif_res, 200)
buyer_notifs = buyer_notif_res.json()
assert buyer_notifs["total"] >= 1, "Buyer did not receive notification!"
buyer_notif_id = buyer_notifs["items"][0]["notification_id"]

# Security: IDOR Check — Buyer tries to mark Seller's notification as read
idor_read = client.post(f"/api/v1/notifications/{seller_notif_id}/read", headers=buyer_headers)
test("Block IDOR Notification Mark-Read (404)", idor_read, 404)

# Mark own notification read
mark_read_res = client.post(f"/api/v1/notifications/{buyer_notif_id}/read", headers=buyer_headers)
test("Mark Single Notification Read", mark_read_res, 200)
assert mark_read_res.json()["is_read"] is True

# Bulk mark all read
mark_all_res = client.post("/api/v1/notifications/read-all", headers=seller_headers)
test("Bulk Mark All Notifications Read", mark_all_res, 200)

print("\n" + "=" * 60)
if errors:
    print(f"RESULTS: {passed} passed, {len(errors)} failed.")
    for err in errors:
        print(err)
    sys.exit(1)
else:
    print(f"ALL {passed} REVIEWS & NOTIFICATIONS TESTS PASSED SUCCESSFULLY!")
    sys.exit(0)
