"""
End-to-end test script for the AI Crop Doctor module.
Tests: Disease Catalog, Crop Filtering, Symptom Diagnosis, Image Diagnosis, File Upload, and Product Recommendations.
"""
import io
import os
import sys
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


print("=" * 60)
print("AI CROP DOCTOR MODULE - END-TO-END BACKEND TESTS")
print("=" * 60)

# ── Step 1: Disease Catalog & Encyclopedia ────────────────────────────────────
print("\n--- Step 1: Disease Encyclopedia Catalog ---")
r = client.get("/api/v1/crop-doctor/diseases")
if test("Get full disease catalog", r, 200):
    data = r.json()
    print(f"       Total Diseases: {data['total']}, Supported Crops: {len(data['crops'])}")
    if data["total"] < 10:
        errors.append("  FAIL  Expected at least 10 diseases in catalog")

r = client.get("/api/v1/crop-doctor/diseases?crop=cotton")
if test("Filter disease catalog by crop (cotton)", r, 200):
    data = r.json()
    print(f"       Cotton Diseases: {data['total']}")
    if data["total"] == 0:
        errors.append("  FAIL  Expected cotton diseases")

r = client.get("/api/v1/crop-doctor/diseases?search=blight")
if test("Search disease catalog by query (blight)", r, 200):
    data = r.json()
    print(f"       Blight Matches: {data['total']}")

r = client.get("/api/v1/crop-doctor/diseases/tomato_early_blight")
if test("Get single disease detail (tomato_early_blight)", r, 200):
    data = r.json()
    print(f"       Disease: {data['disease_name']} ({data['scientific_name']})")
    print(f"       Severity: {data['severity']}, Recommended Products: {len(data['recommended_products'])}")

r = client.get("/api/v1/crop-doctor/diseases/non_existent_disease_id_999")
test("Verify 404 for invalid disease ID", r, 404)


# ── Step 2: AI Leaf Diagnosis (JSON & Symptoms) ──────────────────────────────
print("\n--- Step 2: AI Diagnosis by Crop & Symptoms ---")
r = client.post(
    "/api/v1/crop-doctor/diagnose",
    json={
        "crop_name": "tomato",
        "image_url": "https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=600",
        "symptoms_text": "concentric black target rings on lower leaves turning yellow"
    }
)
if test("Diagnose tomato early blight with symptom matching", r, 200):
    data = r.json()
    print(f"       Detected: {data['disease_name']}")
    print(f"       Confidence: {data['confidence']}%, Severity: {data['severity']}")
    print(f"       Organic Remedy: {data['organic_remedy'][:60]}...")
    print(f"       Chemical Cure: {data['chemical_remedy'][:60]}...")
    print(f"       Remedy Products Attached: {len(data['recommended_products'])}")
    if "Early Blight" not in data["disease_name"]:
        errors.append(f"  FAIL  Expected Early Blight, got {data['disease_name']}")

r = client.post(
    "/api/v1/crop-doctor/diagnose",
    json={
        "crop_name": "cotton",
        "symptoms_text": "twisted rosette flowers with pink larva inside boll"
    }
)
if test("Diagnose cotton pink bollworm by pest symptoms", r, 200):
    data = r.json()
    print(f"       Detected: {data['disease_name']} ({data['pathogen_type']})")
    print(f"       Confidence: {data['confidence']}%")
    if "Pink Bollworm" not in data["disease_name"]:
        errors.append(f"  FAIL  Expected Pink Bollworm, got {data['disease_name']}")


# ── Step 3: Multipart File Upload Diagnosis ──────────────────────────────────
print("\n--- Step 3: Multipart Photo Upload Diagnosis ---")
dummy_image_data = io.BytesIO(b"fake image bytes for leaf diagnosis")
r = client.post(
    "/api/v1/crop-doctor/diagnose-file",
    files={"file": ("infected_leaf.jpg", dummy_image_data, "image/jpeg")},
    data={"crop_name": "wheat", "symptoms_text": "bright yellow powdery stripe pustules"}
)
if test("Diagnose wheat yellow rust via multipart file upload", r, 200):
    data = r.json()
    print(f"       Detected: {data['disease_name']}")
    print(f"       Confidence: {data['confidence']}%, Severity: {data['severity']}")
    if "Yellow" not in data["disease_name"] and "Rust" not in data["disease_name"]:
        errors.append(f"  FAIL  Expected Yellow Rust, got {data['disease_name']}")


# ── Final Test Summary ────────────────────────────────────────────────────────
print("\n" + "=" * 60)
print(f"TEST RESULTS: {passed} passed, {len(errors)} failed")
print("=" * 60)

if errors:
    print("\nErrors occurred:")
    for err in errors:
        print(err)
    sys.exit(1)
else:
    print("\nALL AI CROP DOCTOR END-TO-END TESTS PASSED SUCCESSFULLY!")

