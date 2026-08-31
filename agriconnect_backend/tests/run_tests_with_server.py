import subprocess
import time
import sys
import os
import urllib.request
import json

base_dir = os.path.dirname(__file__)

print("=" * 60)
print("AGRICONNECT BACKEND — COMPLETE TEST SUITE RUNNER")
print("=" * 60)

print("\n1. Cleaning up database before tests...")
subprocess.run([sys.executable, os.path.join(base_dir, "cleanup_test.py")])

print("\n2. Checking / Starting Uvicorn server...")
server_process = None

# Check if server is already running
server_running = False
try:
    with urllib.request.urlopen("http://127.0.0.1:8000/health", timeout=2) as resp:
        if resp.status == 200:
            server_running = True
            print("   [OK] Live server already detected on http://127.0.0.1:8000")
except Exception:
    pass

if not server_running:
    print("   Starting local Uvicorn server process...")
    server_process = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000"],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL
    )
    # Poll until ready
    for attempt in range(20):
        time.sleep(1)
        try:
            with urllib.request.urlopen("http://127.0.0.1:8000/health", timeout=1) as resp:
                if resp.status == 200:
                    print(f"   [OK] Server ready after {attempt + 1}s.")
                    server_running = True
                    break
        except Exception:
            pass

    if not server_running:
        print("   [FAIL] ERROR: Server failed to start within 20 seconds.")
        if server_process:
            server_process.terminate()
        sys.exit(1)


test_files = [
    ("Equipment Module", "test_equipment.py"),
    ("Bookings Module", "test_bookings.py"),
    ("Marketplace Module", "test_marketplace.py"),
    ("Payments Module", "test_payments.py"),
    ("Chat & WebSocket Module", "test_chat.py"),
    ("Weather & Crop Advisory", "test_weather.py"),
    ("Ratings, Reviews & Notifications", "test_reviews.py"),
    ("Admin & Dispute Resolution", "test_admin.py"),
    ("AI Crop Doctor Module", "test_crop_doctor.py"),
    ("Crop Calendar & Scheduler", "test_crop_calendar.py"),
    ("APMC Mandi Arbitrage", "test_mandi.py"),
    ("White-box Unit Tests", "test_whitebox.py"),
    ("Master Full Integration Test", "test_full_integration.py"),
    ("Architectural E2E System Test", "test_e2e_architecture.py"),
]

failed_suites = []
passed_count = 0

try:
    for name, filename in test_files:
        print("\n" + "=" * 60)
        print(f"RUNNING: {name} ({filename})")
        print("=" * 60)
        res = subprocess.run([sys.executable, os.path.join(base_dir, filename)])
        if res.returncode == 0:
            passed_count += 1
        else:
            failed_suites.append(filename)

    print("\n" + "=" * 60)
    print("TEST EXECUTION SUMMARY")
    print("=" * 60)
    print(f"Suites Executed: {len(test_files)}")
    print(f"Suites Passed:   {passed_count}")
    print(f"Suites Failed:   {len(failed_suites)}")

    if failed_suites:
        print(f"\n[FAIL] Failed test suites: {', '.join(failed_suites)}")
        sys.exit(1)
    else:
        print("\n[SUCCESS] ALL BACKEND UNIT & INTEGRATION TEST SUITES PASSED (100% GREEN)!")

finally:
    if server_process:
        print("\nShutting down spawned test server...")
        server_process.terminate()
        server_process.wait()

