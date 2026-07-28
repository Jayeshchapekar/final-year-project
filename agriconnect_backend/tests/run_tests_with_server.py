import subprocess
import time
import sys
import os

base_dir = os.path.dirname(__file__)

print("Cleaning up database before tests...")
subprocess.run([sys.executable, os.path.join(base_dir, "cleanup_test.py")])

print("Starting Uvicorn server...")
# Start server as subprocess
server_process = subprocess.Popen(
    [sys.executable, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000"],
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL
)

try:
    time.sleep(3)  # wait for server to start

    print("\n" + "="*50)
    print("RUNNING test_equipment.py")
    print("="*50)
    res_eq = subprocess.run([sys.executable, os.path.join(base_dir, "test_equipment.py")], capture_output=False)

    print("\n" + "="*50)
    print("RUNNING test_bookings.py")
    print("="*50)
    res_bk = subprocess.run([sys.executable, os.path.join(base_dir, "test_bookings.py")], capture_output=False)

    print("\n" + "="*50)
    print("RUNNING test_marketplace.py")
    print("="*50)
    res_mp = subprocess.run([sys.executable, os.path.join(base_dir, "test_marketplace.py")], capture_output=False)

    print("\n" + "="*50)
    print("RUNNING test_payments.py")
    print("="*50)
    res_pay = subprocess.run([sys.executable, os.path.join(base_dir, "test_payments.py")], capture_output=False)

    print("\n" + "="*50)
    print("RUNNING test_chat.py")
    print("="*50)
    res_chat = subprocess.run([sys.executable, os.path.join(base_dir, "test_chat.py")], capture_output=False)

    print("\n" + "="*50)
    print("RUNNING test_weather.py")
    print("="*50)
    res_weather = subprocess.run([sys.executable, os.path.join(base_dir, "test_weather.py")], capture_output=False)

    print("\n" + "="*50)
    print("RUNNING test_reviews.py")
    print("="*50)
    res_reviews = subprocess.run([sys.executable, os.path.join(base_dir, "test_reviews.py")], capture_output=False)

    print("\n" + "="*50)
    print("RUNNING MASTER INTEGRATION TEST: test_full_integration.py")
    print("="*50)
    res_integration = subprocess.run([sys.executable, os.path.join(base_dir, "test_full_integration.py")], capture_output=False)

    if (
        res_eq.returncode != 0 or
        res_bk.returncode != 0 or
        res_mp.returncode != 0 or
        res_pay.returncode != 0 or
        res_chat.returncode != 0 or
        res_weather.returncode != 0 or
        res_reviews.returncode != 0 or
        res_integration.returncode != 0
    ):
        print("\n[FAIL] Some tests failed!")
        sys.exit(1)
    else:
        print("\n[SUCCESS] All unit & integration tests passed successfully!")

finally:
    print("\nShutting down server...")
    server_process.terminate()
    server_process.wait()
