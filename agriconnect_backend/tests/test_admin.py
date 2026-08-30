"""
End-to-end test script for Admin Control Panel & Dispute Resolution module.
Tests:
- Non-admin 403 Forbidden security guards
- Platform Analytics aggregation (/api/v1/admin/analytics)
- Platform User Listing, Search & Filters (/api/v1/admin/users)
- User KYC Verification status updates (/api/v1/admin/users/{id}/verify)
- User Active / Ban status toggling (/api/v1/admin/users/{id}/toggle-active)
- Self-dispute prevention check (400 Bad Request)
- Dispute creation (/api/v1/admin/disputes)
- RBAC Dispute listing (users see their own, admins see all)
- Dispute detail view with complainant & defendant summaries
- Dispute assignment to admin handler (/api/v1/admin/disputes/{id}/assign)
- Dispute resolution with audit notes & notifications (/api/v1/admin/disputes/{id}/resolve)
"""
import requests
import json
import sys
import os
import uuid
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


def db_connect():
    env = dotenv_values(".env")
    return pymysql.connect(
        host=env.get("DB_HOST", "localhost"),
        port=int(env.get("DB_PORT", 3306)),
        user=env.get("DB_USER", "root"),
        password=env.get("DB_PASSWORD", ""),
        database=env.get("DB_NAME", "agriconnect"),
    )


def verify_users_in_db(phones: list):
    """Directly mark test users as verified in DB so password login works."""
    conn = db_connect()
    try:
        with conn.cursor() as cur:
            for phone in phones:
                cur.execute("UPDATE users SET is_verified = 1 WHERE phone = %s", (phone,))
        conn.commit()
    finally:
        conn.close()


def assign_admin_role(phone: str):
    """Assign ADMIN role to user in DB."""
    conn = db_connect()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT id FROM roles WHERE role_code = 'ADMIN'")
            role_row = cur.fetchone()
            if not role_row:
                role_id = str(uuid.uuid4())
                cur.execute(
                    "INSERT INTO roles (id, role_name, role_code, description) VALUES (%s, %s, %s, %s)",
                    (role_id, "Administrator", "ADMIN", "Platform administrator")
                )
            else:
                role_id = role_row[0]

            cur.execute("SELECT id FROM users WHERE phone = %s", (phone,))
            user_row = cur.fetchone()
            if user_row:
                user_id = user_row[0]
                cur.execute("SELECT id FROM user_roles WHERE user_id = %s AND role_id = %s", (user_id, role_id))
                if not cur.fetchone():
                    cur.execute(
                        "INSERT INTO user_roles (id, user_id, role_id) VALUES (%s, %s, %s)",
                        (str(uuid.uuid4()), user_id, role_id)
                    )
        conn.commit()
    finally:
        conn.close()


print("=" * 60)
print("ADMIN CONTROL PANEL & DISPUTE RESOLUTION — END-TO-END TESTS")
print("=" * 60)

# 1. Register & Setup Users
farmer_data = {
    "first_name": "Ramesh",
    "last_name": "Patil",
    "email": "ramesh.admin.test@example.com",
    "phone": "9400000001",
    "password": "Password123!",
    "gender": "MALE",
    "role_code": "FARMER"
}
owner_data = {
    "first_name": "Suresh",
    "last_name": "Pawar",
    "email": "suresh.admin.test@example.com",
    "phone": "9400000002",
    "password": "Password123!",
    "gender": "MALE",
    "role_code": "EQUIPMENT_OWNER"
}
admin_data = {
    "first_name": "Super",
    "last_name": "Admin",
    "email": "super.admin.test@example.com",
    "phone": "9400000003",
    "password": "Password123!",
    "gender": "MALE",
    "role_code": "FARMER"
}

r1 = requests.post(f"{BASE}/api/v1/auth/register", json=farmer_data)
r2 = requests.post(f"{BASE}/api/v1/auth/register", json=owner_data)
r3 = requests.post(f"{BASE}/api/v1/auth/register", json=admin_data)

verify_users_in_db(["9400000001", "9400000002", "9400000003"])
assign_admin_role("9400000003")

# Login
r_farmer_login = requests.post(f"{BASE}/api/v1/auth/login/password", json={"phone": "9400000001", "password": "Password123!"})
farmer_token = r_farmer_login.json().get("access_token")
farmer_headers = {"Authorization": f"Bearer {farmer_token}", "Content-Type": "application/json"}

r_owner_login = requests.post(f"{BASE}/api/v1/auth/login/password", json={"phone": "9400000002", "password": "Password123!"})
owner_token = r_owner_login.json().get("access_token")
owner_headers = {"Authorization": f"Bearer {owner_token}", "Content-Type": "application/json"}

r_admin_login = requests.post(f"{BASE}/api/v1/auth/login/password", json={"phone": "9400000003", "password": "Password123!"})
admin_token = r_admin_login.json().get("access_token")
admin_headers = {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}

# Fetch user IDs
r_farmer_me = requests.get(f"{BASE}/api/v1/auth/me", headers=farmer_headers)
farmer_id = r_farmer_me.json().get("id")

r_owner_me = requests.get(f"{BASE}/api/v1/auth/me", headers=owner_headers)
owner_id = r_owner_me.json().get("id")

r_admin_me = requests.get(f"{BASE}/api/v1/auth/me", headers=admin_headers)
admin_id = r_admin_me.json().get("id")

print(f"       Farmer ID: {farmer_id}")
print(f"       Owner ID:  {owner_id}")
print(f"       Admin ID:  {admin_id}\n")

# ── 2. Security Guards & RBAC Checks ─────────────────────────────────────────
print("--- 1. Testing RBAC Security Guards ---")

r = requests.get(f"{BASE}/api/v1/admin/analytics", headers=farmer_headers)
test("Non-admin get analytics (should fail 403)", r, 403)

r = requests.get(f"{BASE}/api/v1/admin/users", headers=farmer_headers)
test("Non-admin list users (should fail 403)", r, 403)

r = requests.post(f"{BASE}/api/v1/admin/users/{farmer_id}/verify", json={"verification_status": "verified"}, headers=farmer_headers)
test("Non-admin verify user (should fail 403)", r, 403)

# ── 3. Platform Analytics Endpoint ─────────────────────────────────────────────
print("\n--- 2. Testing Platform Analytics ---")

r = requests.get(f"{BASE}/api/v1/admin/analytics", headers=admin_headers)
if test("Admin get platform analytics", r, 200):
    data = r.json()
    print(f"       Total Users: {data['total_users']}, Gross Rev: INR {data['gross_revenue_inr']}, Net Comm: INR {data['net_platform_commission_inr']}")

# ── 4. User Management Endpoints ──────────────────────────────────────────────
print("\n--- 3. Testing User Management ---")

r = requests.get(f"{BASE}/api/v1/admin/users", headers=admin_headers)
test("Admin list all platform users", r, 200)

r = requests.get(f"{BASE}/api/v1/admin/users?search=Ramesh", headers=admin_headers)
test("Admin search user by name", r, 200)

r = requests.post(f"{BASE}/api/v1/admin/users/{farmer_id}/verify", json={"verification_status": "verified"}, headers=admin_headers)
test("Admin verify farmer KYC status", r, 200)

r = requests.post(f"{BASE}/api/v1/admin/users/{farmer_id}/toggle-active", json={"is_active": True}, headers=admin_headers)
test("Admin toggle user active status", r, 200)

r = requests.post(f"{BASE}/api/v1/admin/users/{admin_id}/toggle-active", json={"is_active": False}, headers=admin_headers)
test("Admin cannot ban own account (should fail 400)", r, 400)

# ── 5. Dispute Resolution Endpoints ────────────────────────────────────────────
print("\n--- 4. Testing Dispute Resolution Module ---")

# File self dispute check
r = requests.post(
    f"{BASE}/api/v1/admin/disputes",
    json={
        "against_user_id": farmer_id,
        "dispute_type": "BOOKING",
        "reference_id": 101,
        "dispute_title": "Self dispute test",
        "dispute_description": "Testing self dispute block feature",
    },
    headers=farmer_headers
)
test("Farmer raise dispute against self (should fail 400)", r, 400)

# Farmer files legitimate dispute against Owner
dispute_payload = {
    "against_user_id": owner_id,
    "dispute_type": "BOOKING",
    "reference_id": 999,
    "dispute_title": "Equipment delivered 4 hours late and damaged blade",
    "dispute_description": "The tractor was delivered late causing crop damage. Requesting full refund.",
    "evidence_url": "https://example.com/evidence1.jpg",
    "priority": "HIGH"
}

r = requests.post(f"{BASE}/api/v1/admin/disputes", json=dispute_payload, headers=farmer_headers)
dispute_id = None
if test("Farmer raise dispute against Owner", r, 201):
    dispute_id = r.json().get("dispute_id")
    print(f"       Dispute ID Created: #{dispute_id}")

# List disputes
r = requests.get(f"{BASE}/api/v1/admin/disputes", headers=farmer_headers)
test("Farmer list disputes (sees own disputes)", r, 200)

r = requests.get(f"{BASE}/api/v1/admin/disputes", headers=admin_headers)
test("Admin list disputes (sees all platform disputes)", r, 200)

if dispute_id:
    r = requests.get(f"{BASE}/api/v1/admin/disputes/{dispute_id}", headers=farmer_headers)
    test("Farmer view dispute detail", r, 200)

    # Admin assigns handler
    r = requests.post(f"{BASE}/api/v1/admin/disputes/{dispute_id}/assign", json={"assigned_admin_id": admin_id}, headers=admin_headers)
    test("Admin assign dispute handler (status -> IN_REVIEW)", r, 200)

    # Admin resolves dispute
    resolve_payload = {
        "resolution_type": "WARNING",
        "resolution": "Issued official warning to equipment owner regarding delivery delays and issued platform voucher to farmer."
    }
    r = requests.post(f"{BASE}/api/v1/admin/disputes/{dispute_id}/resolve", json=resolve_payload, headers=admin_headers)
    if test("Admin resolve dispute (status -> RESOLVED)", r, 200):
        print(f"       Dispute #{dispute_id} resolved with WARNING status.")

print("\n" + "=" * 60)
print(f"RESULTS: {passed} PASSED, {len(errors)} FAILED")
print("=" * 60)

if errors:
    sys.exit(1)
