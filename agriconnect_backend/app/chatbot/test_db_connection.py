"""
Step 2: Test DB connection to the agriconnect database.
Run this after seeding test data to confirm everything works.
"""

import os
import mysql.connector
from dotenv import load_dotenv

load_dotenv()  # reads variables from .env file

def get_connection():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME")
    )

def test_connection():
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)  # dictionary=True -> rows come back as dicts

        print("Γ£à Connected to database successfully!\n")

        # Test 1: fetch equipment categories (should show 10 pre-seeded rows)
        cursor.execute("SELECT category_name, category_code FROM equipment_categories")
        categories = cursor.fetchall()
        print(f"Equipment categories found: {len(categories)}")
        for c in categories:
            print(f"  - {c['category_name']} ({c['category_code']})")

        # Test 2: fetch equipment (should show the dummy data you seeded)
        cursor.execute("""
            SELECT equipment_name, brand_name, status
            FROM equipment
        """)
        equipment = cursor.fetchall()
        print(f"\nEquipment found: {len(equipment)}")
        for e in equipment:
            print(f"  - {e['equipment_name']} ({e['brand_name']}) - {e['status']}")

        # Test 3: fetch services
        cursor.execute("SELECT service_name, service_unit FROM services")
        services = cursor.fetchall()
        print(f"\nServices found: {len(services)}")
        for s in services:
            print(f"  - {s['service_name']} ({s['service_unit']})")

        cursor.close()
        conn.close()
        print("\nΓ£à All queries ran fine. Connection is working correctly.")

    except mysql.connector.Error as err:
        print(f"Γ¥î Database connection failed: {err}")

if __name__ == "__main__":
    test_connection()
