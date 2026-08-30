"""
End-to-end test script for the standalone Bookings module.
Tests: Booking CRUD, status transitions, role enforcement, dashboard stats, and date overlap prevention.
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


def verify_users_in_db(phones: list):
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
print("BOOKINGS MODULE — END-TO-END TESTS")
print("=" * 60)

# ── Step 0: Health check ──────────────────────────────────────────────────────
print("\n--- Health Check ---")
r = requests.get(f"{BASE}/health")
test("Health check", r)

# ── Step 1: Register two users (owner + renter) ──────────────────────────────
print("\n--- Register Users ---")

owner_data = {
    "first_name": "BookingOwner",
    "last_name": "Test",
    "email": "booking_owner@test.com",
    "phone": "9100000001",
    "password": "test1234",
    "gender": "MALE",
    "role_code": "EQUIPMENT_OWNER",
}
r = requests.post(f"{BASE}/api/v1/auth/register", json=owner_data)
test("Register owner", r, 201)

renter_data = {
    "first_name": "BookingRenter",
    "last_name": "Test",
    "email": "booking_renter@test.com",
    "phone": "9100000002",
    "password": "test1234",
    "gender": "MALE",
    "role_code": "FARMER",
}
r = requests.post(f"{BASE}/api/v1/auth/register", json=renter_data)
test("Register renter", r, 201)

verify_users_in_db(["9100000001", "9100000002"])

# ── Step 2: Login both users ──────────────────────────────────────────────────
print("\n--- Login Users ---")

r = requests.post(f"{BASE}/api/v1/auth/login/password", json={"phone": "9100000001", "password": "test1234"})
if test("Login owner", r):
    owner_token = r.json().get("access_token")
    owner_headers = {**HEADERS, "Authorization": f"Bearer {owner_token}"}
else:
    sys.exit(1)

r = requests.post(f"{BASE}/api/v1/auth/login/password", json={"phone": "9100000002", "password": "test1234"})
if test("Login renter", r):
    renter_token = r.json().get("access_token")
    renter_headers = {**HEADERS, "Authorization": f"Bearer {renter_token}"}
else:
    sys.exit(1)

# ── Step 3: Prerequisites (Category, Service, Equipment) ──────────────────────
print("\n--- Prerequisites (Equipment & Services) ---")

category_id, service_id, equipment_id = None, None, None

r = requests.post(
    f"{BASE}/api/v1/equipment/categories",
    json={"category_name": "Harvesters", "category_code": "HARVESTER", "description": "All harvesters"},
    headers=HEADERS,
)
if test("Create category", r):
    category_id = r.json()["id"]

r = requests.post(
    f"{BASE}/api/v1/equipment/services",
    json={
        "service_name": "Harvesting",
        "service_code": "HARVESTING",
        "service_unit": "PER_ACRE",
        "description": "Harvesting service",
    },
    headers=HEADERS,
)
if test("Create service", r):
    service_id = r.json()["id"]

if category_id and service_id:
    r = requests.post(
        f"{BASE}/api/v1/equipment",
        json={
            "category_id": category_id,
            "equipment_name": "John Deere 5310",
            "brand_name": "John Deere",
            "description": "Powerful harvester",
            "operator_requirement": "BOTH",
            "operator_charge": 800.00,
            "operator_charge_unit": "PER_DAY",
            "pricing": [{"service_id": service_id, "price": 2500.00}],
        },
        headers=owner_headers,
    )
    if test("Create equipment", r):
        equipment_id = r.json()["id"]

# ── Step 4: Standalone Bookings CRUD ──────────────────────────────────────────
print("\n--- Standalone Bookings CRUD ---")

booking_id = None

if equipment_id and service_id:
    # 1. Renter creates booking
    r = requests.post(
        f"{BASE}/api/v1/bookings",
        json={
            "equipment_id": equipment_id,
            "service_id": service_id,
            "booking_start": "2026-09-01T08:00:00",
            "booking_end": "2026-09-05T18:00:00",
            "operator_selected": True,
            "booking_note": "Harvesting 10 acres of wheat",
        },
        headers=renter_headers,
    )
    if test("Create booking via /api/v1/bookings (renter)", r, 201):
        booking_id = r.json()["id"]
        print(f"         Booking Code: {r.json()['booking_code']}")

    # 2. Owner attempts self-booking (should fail)
    r = requests.post(
        f"{BASE}/api/v1/bookings",
        json={
            "equipment_id": equipment_id,
            "service_id": service_id,
            "booking_start": "2026-09-10T08:00:00",
            "booking_end": "2026-09-12T18:00:00",
        },
        headers=owner_headers,
    )
    test("Owner self-book attempt (should 400)", r, 400)

    # 3. Date Overlap test (should fail 409)
    r = requests.post(
        f"{BASE}/api/v1/bookings",
        json={
            "equipment_id": equipment_id,
            "service_id": service_id,
            "booking_start": "2026-09-03T08:00:00",
            "booking_end": "2026-09-07T18:00:00",
        },
        headers=renter_headers,
    )
    test("Date overlap conflict prevention (should 409)", r, 409)

    # 4. List renter bookings
    r = requests.get(f"{BASE}/api/v1/bookings/my", headers=renter_headers)
    if test("List my bookings (renter)", r):
        print(f"         Total renter bookings: {r.json()['total']}")

    # 5. List owner received bookings
    r = requests.get(f"{BASE}/api/v1/bookings/received", headers=owner_headers)
    if test("List received bookings (owner)", r):
        print(f"         Total owner bookings received: {r.json()['total']}")

    # 6. Dashboard stats before completion
    r = requests.get(f"{BASE}/api/v1/bookings/dashboard", headers=owner_headers)
    if test("Owner dashboard stats (initial)", r):
        stats = r.json()
        print(f"         Pending: {stats['pending_count']}, Earnings: {stats['total_earnings']}")

# ── Step 5: Status Transitions & State Machine ───────────────────────────────
print("\n--- Status Transitions & State Machine ---")

if booking_id:
    # 1. Renter tries to confirm (should fail 403)
    r = requests.put(
        f"{BASE}/api/v1/bookings/{booking_id}/status",
        json={"status": "CONFIRMED", "remarks": "I want to confirm"},
        headers=renter_headers,
    )
    test("Renter attempts CONFIRMED transition (should 403)", r, 403)

    # 2. Owner confirms
    r = requests.put(
        f"{BASE}/api/v1/bookings/{booking_id}/status",
        json={"status": "CONFIRMED", "remarks": "Equipment ready", "reason_code": "OTHER"},
        headers=owner_headers,
    )
    test("Owner confirms booking (PENDING -> CONFIRMED)", r)

    # 3. Owner marks IN_PROGRESS
    r = requests.put(
        f"{BASE}/api/v1/bookings/{booking_id}/status",
        json={"status": "IN_PROGRESS", "remarks": "Harvesting started"},
        headers=owner_headers,
    )
    test("Owner marks IN_PROGRESS", r)

    # 4. Owner marks COMPLETED
    r = requests.put(
        f"{BASE}/api/v1/bookings/{booking_id}/status",
        json={"status": "COMPLETED", "remarks": "Work completed successfully", "reason_code": "COMPLETED"},
        headers=owner_headers,
    )
    test("Owner marks COMPLETED", r)

    # 5. Invalid transition (COMPLETED -> PENDING)
    r = requests.put(
        f"{BASE}/api/v1/bookings/{booking_id}/status",
        json={"status": "PENDING"},
        headers=owner_headers,
    )
    test("Invalid transition COMPLETED -> PENDING (should 400)", r, 400)

    # 6. Get booking details with full history
    r = requests.get(f"{BASE}/api/v1/bookings/{booking_id}", headers=renter_headers)
    if test("Get booking details with history", r):
        data = r.json()
        print(f"         Status history length: {len(data['status_history'])}")
        for entry in data["status_history"]:
            print(
                f"         -> {entry.get('previous_status', 'NONE')} => {entry['current_status']} (by {entry['changed_by_role']})"
            )

    # 7. Check dashboard stats after completion
    r = requests.get(f"{BASE}/api/v1/bookings/dashboard", headers=owner_headers)
    if test("Owner dashboard stats (after completion)", r):
        stats = r.json()
        print(
            f"         Completed: {stats['completed_count']}, Total Earnings: INR {stats['total_earnings']}"
        )

# ── Step 6: Cancellation Flow ────────────────────────────────────────────────
print("\n--- Cancellation Flow ---")

if equipment_id and service_id:
    # Create second booking for cancellation test
    r = requests.post(
        f"{BASE}/api/v1/bookings",
        json={
            "equipment_id": equipment_id,
            "service_id": service_id,
            "booking_start": "2026-10-01T08:00:00",
            "booking_end": "2026-10-02T18:00:00",
        },
        headers=renter_headers,
    )
    if test("Create second booking for cancellation", r, 201):
        cancel_booking_id = r.json()["id"]

        # Renter cancels their own booking
        r = requests.put(
            f"{BASE}/api/v1/bookings/{cancel_booking_id}/status",
            json={"status": "CANCELLED", "remarks": "Change of plans", "reason_code": "USER_CANCELLED"},
            headers=renter_headers,
        )
        test("Renter cancels booking (PENDING -> CANCELLED)", r)

# ── Step 7: Clean up equipment ───────────────────────────────────────────────
print("\n--- Clean up Equipment ---")
if equipment_id:
    r = requests.delete(f"{BASE}/api/v1/equipment/{equipment_id}", headers=owner_headers)
    test("Soft-delete equipment", r)

# ── Summary ───────────────────────────────────────────────────────────────────
print("\n" + "=" * 60)
print(f"RESULTS: {passed} passed, {len(errors)} failed")
if errors:
    print("\nFailed tests:")
    for e in errors:
        print(e)
else:
    print("ALL TESTS PASSED!")
print("=" * 60)
