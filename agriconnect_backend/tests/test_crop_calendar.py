"""
End-to-end test script for the Crop Calendar & Seasonal Scheduler module using TestClient.
Tests:
- Get supported crop templates & stage blueprints (/api/v1/crop-calendar/templates)
- Unauthorized 401/403 guard on protected calendar endpoints
- Create new crop schedule (/api/v1/crop-calendar/schedules)
- List farmer's crop schedules
- Get detailed schedule with stage milestones & task timeline (/api/v1/crop-calendar/schedules/{id})
- Mark task completed / pending toggle (/api/v1/crop-calendar/tasks/{id}/toggle)
- Add custom farm task (/api/v1/crop-calendar/schedules/{id}/tasks)
- Update schedule variety and status
- Delete schedule
"""
import os
import sys
import time
import pymysql
from datetime import date, timedelta
from dotenv import dotenv_values

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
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
print("CROP CALENDAR & SEASONAL SCHEDULER - END-TO-END TESTS")
print("=" * 60)

# Register & Login real test farmer
ts = int(time.time() * 1000) % 100000000
farmer_phone = f"95{ts:08d}"
farmer_data = {
    "first_name": "Harish",
    "last_name": "Verma",
    "email": f"farmer_cal_{ts}@agriconnect.com",
    "phone": farmer_phone,
    "password": "Password@123",
    "gender": "MALE",
    "role_code": "FARMER",
    "preferred_language": "en",
}
r = client.post("/api/v1/auth/register", json=farmer_data)
test("Register Test Farmer for Calendar", r, 201)

verify_users_in_db([farmer_phone])

r = client.post("/api/v1/auth/login/password", json={"phone": farmer_phone, "password": "Password@123"})
test("Login Test Farmer", r, 200)
token = r.json()["access_token"]
auth_headers = {"Authorization": f"Bearer {token}"}

# ── 1. Templates Endpoint ─────────────────────────────────────────────────────
print("\n--- Step 1: Crop Templates & Blueprints ---")
r = client.get("/api/v1/crop-calendar/templates")
if test("Get all crop templates", r, 200):
    templates = r.json()
    print(f"       Loaded {len(templates)} Indian crop blueprints")
    crop_keys = [t["crop_key"] for t in templates]
    assert "wheat" in crop_keys
    assert "rice" in crop_keys
    assert "cotton" in crop_keys
    assert "soybean" in crop_keys
    assert "tomato" in crop_keys

# ── 2. Security Auth Guards ───────────────────────────────────────────────────
print("\n--- Step 2: Authentication Security ---")
r = client.get("/api/v1/crop-calendar/schedules")
test("Unauthorized request rejected", r, 403)

# ── 3. Create Schedule & Auto-generate Tasks ──────────────────────────────────
print("\n--- Step 3: Create Wheat Crop Schedule ---")
sow_date = date.today() - timedelta(days=25)  # 25 days ago -> should be in Tillering stage
create_payload = {
    "crop_name": "Wheat (गेहूं)",
    "variety": "HD-2967",
    "sowing_date": sow_date.isoformat(),
    "field_area_acres": 4.5,
}

r = client.post("/api/v1/crop-calendar/schedules", json=create_payload, headers=auth_headers)
schedule_id = None
if test("Create crop schedule with auto-generated timeline", r, 201):
    data = r.json()
    schedule_id = data["schedule_id"]
    print(f"       Created Schedule #{schedule_id}: {data['crop_name']} ({data['variety']})")
    print(f"       Current Biological Stage: {data['stage']}")
    print(f"       Total Tasks Generated: {len(data['tasks'])}, Days Elapsed: {data['days_since_sowing']}")
    assert len(data["tasks"]) >= 8
    assert len(data["stages"]) == 5

# ── 4. List Schedules ─────────────────────────────────────────────────────────
print("\n--- Step 4: List Farmer Schedules ---")
r = client.get("/api/v1/crop-calendar/schedules", headers=auth_headers)
if test("List schedules for authenticated farmer", r, 200):
    schedules = r.json()
    print(f"       Active Schedules: {len(schedules)}")
    assert any(s["schedule_id"] == schedule_id for s in schedules)

# ── 5. Get Schedule Detail ───────────────────────────────────────────────────
print("\n--- Step 5: Get Schedule Detail ---")
r = client.get(f"/api/v1/crop-calendar/schedules/{schedule_id}", headers=auth_headers)
first_task_id = None
if test("Get full schedule detail with stages and tasks", r, 200):
    data = r.json()
    first_task = data["tasks"][0]
    first_task_id = first_task["task_id"]
    print(f"       First Task #{first_task_id}: {first_task['task_title']} (Day {first_task['day_offset']})")
    assert data["field_area_acres"] == 4.5
    assert len(data["stages"]) > 0

# ── 6. Toggle Task Completion ────────────────────────────────────────────────
print("\n--- Step 6: Toggle Task Completion ---")
r = client.post(
    f"/api/v1/crop-calendar/tasks/{first_task_id}/toggle",
    json={"is_completed": True},
    headers=auth_headers,
)
if test("Mark first task completed", r, 200):
    task_data = r.json()
    assert task_data["is_completed"] is True
    assert task_data["completed_at"] is not None

# Recheck schedule progress
r = client.get(f"/api/v1/crop-calendar/schedules/{schedule_id}", headers=auth_headers)
if test("Verify schedule progress percentage increased", r, 200):
    data = r.json()
    print(f"       Updated Progress: {data['progress_pct']}% ({data['completed_tasks']}/{data['total_tasks']} tasks)")
    assert data["completed_tasks"] >= 1

# ── 7. Add Custom Task ───────────────────────────────────────────────────────
print("\n--- Step 7: Add Custom Task ---")
custom_payload = {
    "task_title": "Soil Moisture Sensor Battery Check",
    "task_type": "GENERAL",
    "day_offset": 30,
    "description": "Replace 9V battery in IoT soil capacitance probe in Sector B.",
    "dosage_instruction": "Routine maintenance",
}
r = client.post(f"/api/v1/crop-calendar/schedules/{schedule_id}/tasks", json=custom_payload, headers=auth_headers)
if test("Add custom task to schedule", r, 201):
    task_res = r.json()
    print(f"       Created Custom Task #{task_res['task_id']}: {task_res['task_title']}")
    assert task_res["day_offset"] == 30

# ── 8. Update Schedule ───────────────────────────────────────────────────────
print("\n--- Step 8: Update Schedule ---")
r = client.put(
    f"/api/v1/crop-calendar/schedules/{schedule_id}",
    json={"variety": "PBW-343 (Updated)"},
    headers=auth_headers,
)
if test("Update crop variety", r, 200):
    data = r.json()
    assert data["variety"] == "PBW-343 (Updated)"

# ── 9. Delete Schedule ───────────────────────────────────────────────────────
print("\n--- Step 9: Clean Up & Delete Schedule ---")
r = client.delete(f"/api/v1/crop-calendar/schedules/{schedule_id}", headers=auth_headers)
test("Delete crop schedule", r, 200)

print("\n" + "=" * 60)
print(f"RESULTS: {passed} PASSED, {len(errors)} FAILED")
print("=" * 60)
if errors:
    sys.exit(1)
