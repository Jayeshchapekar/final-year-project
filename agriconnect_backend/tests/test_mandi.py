"""
Unit and Integration Tests for APMC Mandi Price Arbitrage & Profit Maximizer Module
"""
import os
import sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient

from main import app
from app.services.mandi_service import haversine_distance, compute_arbitrage
from app.schemas.mandi import MandiArbitrageRequest

client = TestClient(app)

errors = []
passed = 0

def test(name, condition):
    global passed
    if condition:
        passed += 1
        print(f"  PASS  {name}")
    else:
        errors.append(f"  FAIL  {name}")
        print(f"  FAIL  {name}")

print("=" * 60)
print("APMC MANDI ARBITRAGE & PROFIT MAXIMIZER — MODULE TESTS")
print("=" * 60)

# 1. Geodesic distance test
dist = haversine_distance(18.5204, 73.8567, 20.1472, 74.2307)
test("Haversine distance (Pune to Lasalgaon)", 150.0 < dist < 300.0)

# 2. Service level arbitrage calculation
req = MandiArbitrageRequest(
    commodity="Onion",
    quantity_quintals=50.0,
    user_latitude=18.5204,
    user_longitude=73.8567,
    transport_cost_per_km=18.0,
    mandi_cess_percent=1.0
)
res = compute_arbitrage(req)
test("Service: Commodity matches Onion", res.commodity == "Onion")
test("Service: Best option identified", res.best_option is not None)
test("Service: Candidate mandis > 0", res.candidate_mandis_count > 0)
test("Service: Recommendation flag set", res.best_option.is_recommended is True)

# 3. GET /api/v1/mandi/commodities endpoint
r = client.get("/api/v1/mandi/commodities")
test("API: GET /commodities status 200", r.status_code == 200)
if r.status_code == 200:
    data = r.json()
    commodity_names = [c["name"] for c in data.get("commodities", [])]
    test("API: Onion in commodities list", "Onion" in commodity_names)
    test("API: Wheat in commodities list", "Wheat" in commodity_names)

# 4. POST /api/v1/mandi/arbitrage endpoint
payload = {
    "commodity": "Onion",
    "quantity_quintals": 50,
    "user_latitude": 18.5204,
    "user_longitude": 73.8567,
    "max_radius_km": 300,
    "transport_cost_per_km": 18.0,
    "mandi_cess_percent": 1.0
}
r = client.post("/api/v1/mandi/arbitrage", json=payload)
test("API: POST /arbitrage status 200", r.status_code == 200)
if r.status_code == 200:
    data = r.json()
    test("API: Response commodity Onion", data["commodity"] == "Onion")
    test("API: Best option contains net_profit", "net_profit" in data.get("best_option", {}))
    test("API: Candidate mandis count > 0", data.get("candidate_mandis_count", 0) > 0)

# 5. GET /api/v1/mandi/prices endpoint
r = client.get("/api/v1/mandi/prices?commodity=Onion")
test("API: GET /prices status 200", r.status_code == 200)

print("=" * 60)
print(f"RESULTS: {passed} passed, {len(errors)} failed")
if errors:
    sys.exit(1)
else:
    print("ALL MANDI ARBITRAGE TESTS PASSED SUCCESSFULLY!")
    sys.exit(0)
