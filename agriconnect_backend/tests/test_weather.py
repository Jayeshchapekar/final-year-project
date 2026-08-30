"""
End-to-end test script for the Weather & Smart Crop Advisory module.
Tests: Current Weather, 5-Day Forecast, Crop Advisories, Crop Suitability, and Security Boundary Sanitization.
"""
import os
import sys
import json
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


print("=" * 60)
print("WEATHER & SMART CROP ADVISORY MODULE — END-TO-END TESTS")
print("=" * 60)

# ── Step 1: Current Weather Endpoint Tests ────────────────────────────────────
print("\n--- Step 1: Current Weather Endpoints ---")
r = client.get("/api/v1/weather/current")
if test("Get default current weather (Shirpur)", r, 200):
    data = r.json()
    print(f"       City: {data['city']}, Temp: {data['temperature']}°C, Humidity: {data['humidity']}%, Condition: {data['condition']}")

r = client.get("/api/v1/weather/current?city=Pune")
if test("Get current weather by city (Pune)", r, 200):
    data = r.json()
    print(f"       City: {data['city']}, Temp: {data['temperature']}°C")

r = client.get("/api/v1/weather/current?lat=18.5204&lon=73.8567")
if test("Get current weather by GPS coordinates (lat, lon)", r, 200):
    data = r.json()
    print(f"       Coords: ({data['latitude']}, {data['longitude']}), Temp: {data['temperature']}°C")

# ── Step 2: 5-Day Forecast Endpoint Tests ─────────────────────────────────────
print("\n--- Step 2: 5-Day Weather Forecast Endpoints ---")
r = client.get("/api/v1/weather/forecast?city=Delhi")
if test("Get 5-day forecast (Delhi)", r, 200):
    data = r.json()
    days = data.get("forecast_days", [])
    print(f"       Forecast Days Received: {len(days)}")
    if len(days) != 5:
        errors.append(f"  FAIL  Expected 5 forecast days, got {len(days)}")
    else:
        print(f"       Day 1: {days[0]['date']} -> {days[0]['temp_day']}°C ({days[0]['condition']})")

# ── Step 3: Smart Agricultural Crop Advisory Engine Tests ─────────────────────
print("\n--- Step 3: Smart Agricultural Crop Advisory Engine ---")
r = client.get("/api/v1/weather/advisory?city=Shirpur")
if test("Get smart crop advisories (Shirpur)", r, 200):
    data = r.json()
    advisories = data.get("advisories", [])
    print(f"       City: {data['city']}, Total Advisories Generated: {len(advisories)}")
    for adv in advisories:
        print(f"       [{adv['severity']}] {adv['category']}: {adv['title']}")

# ── Step 4: Crop Suitability Evaluator Tests ─────────────────────────────────
print("\n--- Step 4: Crop Suitability Evaluator ---")
for crop in ["wheat", "rice", "cotton", "tomato"]:
    r = client.get(f"/api/v1/weather/crops/{crop}/suitability?city=Shirpur")
    if test(f"Check suitability for {crop.capitalize()}", r, 200):
        data = r.json()
        print(f"       Crop: {data['crop_name']} -> Suitability: {data['suitability_level']} (Score: {data['suitability_score']}/100)")

# ── Step 5: Security Boundary & Validation Tests ──────────────────────────────
print("\n--- Step 5: Security Boundary & Injection Validation ---")

# Invalid latitude out of range
r = client.get("/api/v1/weather/current?lat=999.0&lon=73.85")
test("Invalid latitude > 90° (should fail 400)", r, 400)

# Invalid longitude out of range
r = client.get("/api/v1/weather/current?lat=18.52&lon=999.0")
test("Invalid longitude > 180° (should fail 400)", r, 400)

# Non-existent crop suitability
r = client.get("/api/v1/weather/crops/unknown_crop_xyz/suitability")
test("Non-existent crop suitability (should fail 404)", r, 404)

# Parameter Injection / XSS in city name
r = client.get("/api/v1/weather/current?city=<script>alert('xss')</script>Shirpur")
if test("City parameter XSS injection attempt (sanitized)", r, 200):
    clean_city = r.json()["city"]
    print(f"       Sanitized city result: '{clean_city}'")
    if "<script>" in clean_city:
        errors.append("  FAIL  City parameter XSS was not sanitized!")

# ── Summary ───────────────────────────────────────────────────────────────────
print("\n" + "=" * 60)
print(f"RESULTS: {passed} passed, {len(errors)} failed")
if errors:
    print("\nFailed tests:")
    for e in errors:
        print(e)
    sys.exit(1)
else:
    print("ALL WEATHER & CROP ADVISORY TESTS PASSED SUCCESSFULLY!")
    sys.exit(0)
print("=" * 60)
