"""
End-to-end test script for the Equipment Rental module.
Tests: Categories, Services, Equipment CRUD, Availability, Bookings, Status Updates.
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
print("EQUIPMENT MODULE — END-TO-END TESTS")
print("=" * 60)

# ── Step 0: Health check ──────────────────────────────────────────────────────
print("\n--- Health Check ---")
r = requests.get(f"{BASE}/health")
test("Health check", r)

# ── Step 1: Register two users (owner + renter) ──────────────────────────────
print("\n--- Register Users ---")

owner_data = {
    "first_name": "TestOwner",
    "last_name": "Equipment",
    "email": "testowner_equip@test.com",
    "phone": "9000000001",
    "password": "test1234",
    "gender": "MALE",
    "role_code": "EQUIPMENT_OWNER"
}
r = requests.post(f"{BASE}/api/v1/auth/register", json=owner_data)
test("Register owner", r, 201)

renter_data = {
    "first_name": "TestRenter",
    "last_name": "Farmer",
    "email": "testrenter_equip@test.com",
    "phone": "9000000002",
    "password": "test1234",
    "gender": "MALE",
    "role_code": "FARMER"
}
r = requests.post(f"{BASE}/api/v1/auth/register", json=renter_data)
test("Register renter", r, 201)

# Mark test users as verified (login requires phone verification)
verify_users_in_db(["9000000001", "9000000002"])

# ── Step 2: Login both users via password ─────────────────────────────────────
print("\n--- Login Users ---")

r = requests.post(f"{BASE}/api/v1/auth/login/password", json={"phone": "9000000001", "password": "test1234"})
if test("Login owner", r):
    owner_token = r.json().get("access_token")
    owner_headers = {**HEADERS, "Authorization": f"Bearer {owner_token}"}
else:
    print("Cannot proceed without owner login. Exiting.")
    sys.exit(1)

r = requests.post(f"{BASE}/api/v1/auth/login/password", json={"phone": "9000000002", "password": "test1234"})
if test("Login renter", r):
    renter_token = r.json().get("access_token")
    renter_headers = {**HEADERS, "Authorization": f"Bearer {renter_token}"}
else:
    print("Cannot proceed without renter login. Exiting.")
    sys.exit(1)

# ── Step 3: Categories ────────────────────────────────────────────────────────
print("\n--- Categories ---")

category_id = None
service_id = None
equipment_id = None
availability_id = None
booking_id = None

r = requests.post(f"{BASE}/api/v1/equipment/categories", json={
    "category_name": "Tractors",
    "category_code": "TRACTOR",
    "description": "All types of tractors"
}, headers=HEADERS)
if test("Create category", r):
    category_id = r.json()["id"]
else:
    category_id = None

r = requests.get(f"{BASE}/api/v1/equipment/categories")
test("List categories", r)

# ── Step 4: Services ──────────────────────────────────────────────────────────
print("\n--- Services ---")

r = requests.post(f"{BASE}/api/v1/equipment/services", json={
    "service_name": "Plowing",
    "service_code": "PLOWING",
    "service_unit": "PER_ACRE",
    "description": "Plowing service"
}, headers=HEADERS)
if test("Create service", r):
    service_id = r.json()["id"]
else:
    service_id = None

r = requests.get(f"{BASE}/api/v1/equipment/services")
test("List services", r)

# ── Step 5: Equipment CRUD ────────────────────────────────────────────────────
print("\n--- Equipment CRUD ---")

if category_id and service_id:
    r = requests.post(f"{BASE}/api/v1/equipment", json={
        "category_id": category_id,
        "equipment_name": "Mahindra 575 DI",
        "brand_name": "Mahindra",
        "description": "45 HP tractor in excellent condition",
        "operator_requirement": "BOTH",
        "operator_charge": 500.00,
        "operator_charge_unit": "PER_DAY",
        "pricing": [{"service_id": service_id, "price": 1200.00}]
    }, headers=owner_headers)
    if test("Create equipment", r):
        equipment_id = r.json()["id"]
    else:
        equipment_id = None

    # List all equipment
    r = requests.get(f"{BASE}/api/v1/equipment")
    test("List all equipment", r)

    # List my equipment (owner)
    r = requests.get(f"{BASE}/api/v1/equipment/my", headers=owner_headers)
    test("List my equipment", r)

    # Get equipment by ID
    if equipment_id:
        r = requests.get(f"{BASE}/api/v1/equipment/{equipment_id}")
        test("Get equipment by ID", r)

        # Update equipment
        r = requests.put(f"{BASE}/api/v1/equipment/{equipment_id}", json={
            "description": "Updated: 45 HP tractor, recently serviced"
        }, headers=owner_headers)
        test("Update equipment", r)

        # Update by non-owner should fail
        r = requests.put(f"{BASE}/api/v1/equipment/{equipment_id}", json={
            "description": "Hacked!"
        }, headers=renter_headers)
        test("Update by non-owner (should 403)", r, 403)

    # ── Step 6: Availability ──────────────────────────────────────────────────
    print("\n--- Availability ---")

    if equipment_id:
        r = requests.post(f"{BASE}/api/v1/equipment/{equipment_id}/availability", json={
            "available_from": "2026-08-01T08:00:00",
            "available_to": "2026-08-15T18:00:00",
            "status": "AVAILABLE"
        }, headers=owner_headers)
        if test("Add availability", r):
            availability_id = r.json()["id"]
        else:
            availability_id = None

        r = requests.get(f"{BASE}/api/v1/equipment/{equipment_id}/availability")
        test("Get availability", r)

        # Add by non-owner should fail
        r = requests.post(f"{BASE}/api/v1/equipment/{equipment_id}/availability", json={
            "available_from": "2026-09-01T08:00:00",
            "available_to": "2026-09-15T18:00:00"
        }, headers=renter_headers)
        test("Add availability by non-owner (should 403)", r, 403)

    # ── Step 7: Bookings ──────────────────────────────────────────────────────
    print("\n--- Bookings ---")

    if equipment_id and service_id:
        # Renter books equipment
        r = requests.post(f"{BASE}/api/v1/equipment/{equipment_id}/book", json={
            "equipment_id": equipment_id,
            "service_id": service_id,
            "booking_start": "2026-08-05T08:00:00",
            "booking_end": "2026-08-05T18:00:00",
            "operator_selected": True,
            "booking_note": "Need for paddy field"
        }, headers=renter_headers)
        if test("Create booking (renter)", r):
            booking_id = r.json()["id"]
        else:
            booking_id = None

        # Owner should not book own equipment
        r = requests.post(f"{BASE}/api/v1/equipment/{equipment_id}/book", json={
            "equipment_id": equipment_id,
            "service_id": service_id,
            "booking_start": "2026-08-10T08:00:00",
            "booking_end": "2026-08-10T18:00:00"
        }, headers=owner_headers)
        test("Owner self-book (should 400)", r, 400)

        # List my bookings (renter)
        r = requests.get(f"{BASE}/api/v1/equipment/bookings/my", headers=renter_headers)
        test("List my bookings (renter)", r)

        # List received bookings (owner)
        r = requests.get(f"{BASE}/api/v1/equipment/bookings/received", headers=owner_headers)
        test("List received bookings (owner)", r)

    # ── Step 8: Booking Status Updates ────────────────────────────────────────
    print("\n--- Booking Status Updates ---")

    if booking_id:
        # Get booking details
        r = requests.get(f"{BASE}/api/v1/equipment/bookings/{booking_id}", headers=owner_headers)
        test("Get booking details (owner)", r)

        # Owner confirms booking
        r = requests.put(f"{BASE}/api/v1/equipment/bookings/{booking_id}/status", json={
            "status": "CONFIRMED",
            "remarks": "Equipment is available, confirmed"
        }, headers=owner_headers)
        test("Owner confirms booking", r)

        # Renter tries to confirm (should fail)
        r = requests.put(f"{BASE}/api/v1/equipment/bookings/{booking_id}/status", json={
            "status": "IN_PROGRESS"
        }, headers=renter_headers)
        test("Renter tries IN_PROGRESS (should 403)", r, 403)

        # Owner marks in-progress
        r = requests.put(f"{BASE}/api/v1/equipment/bookings/{booking_id}/status", json={
            "status": "IN_PROGRESS",
            "remarks": "Work started"
        }, headers=owner_headers)
        test("Owner marks IN_PROGRESS", r)

        # Owner marks completed
        r = requests.put(f"{BASE}/api/v1/equipment/bookings/{booking_id}/status", json={
            "status": "COMPLETED",
            "remarks": "Work finished successfully"
        }, headers=owner_headers)
        test("Owner marks COMPLETED", r)

        # Invalid transition (COMPLETED -> PENDING)
        r = requests.put(f"{BASE}/api/v1/equipment/bookings/{booking_id}/status", json={
            "status": "PENDING"
        }, headers=owner_headers)
        test("Invalid transition (should 400)", r, 400)

        # Check full history
        r = requests.get(f"{BASE}/api/v1/equipment/bookings/{booking_id}", headers=owner_headers)
        if test("Booking detail with history", r):
            history = r.json().get("status_history", [])
            print(f"         Status history entries: {len(history)}")

    # ── Step 9: Delete equipment ──────────────────────────────────────────────
    print("\n--- Delete Equipment ---")

    if equipment_id:
        r = requests.delete(f"{BASE}/api/v1/equipment/{equipment_id}", headers=renter_headers)
        test("Delete by non-owner (should 403)", r, 403)

        r = requests.delete(f"{BASE}/api/v1/equipment/{equipment_id}", headers=owner_headers)
        test("Delete equipment (owner)", r)

        # Verify it's soft-deleted (still accessible but inactive)
        r = requests.get(f"{BASE}/api/v1/equipment/{equipment_id}")
        if test("Get deleted equipment", r):
            data = r.json()
            print(f"         is_active={data['is_active']}, status={data['status']}")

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
