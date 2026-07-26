"""Fix remaining MySQL enum columns for bookings and equipment status."""
import pymysql
from dotenv import dotenv_values

env = dotenv_values(".env")
conn = pymysql.connect(
    host=env["DB_HOST"],
    port=int(env["DB_PORT"]),
    user=env["DB_USER"],
    password=env["DB_PASSWORD"],
    database=env["DB_NAME"],
)
cur = conn.cursor()

# Fix equipment.status enum — add INACTIVE and MAINTENANCE
cur.execute("""
    ALTER TABLE equipment 
    MODIFY COLUMN status ENUM('AVAILABLE', 'BOOKED', 'MAINTENANCE', 'INACTIVE') NOT NULL DEFAULT 'AVAILABLE'
""")
print("Fixed equipment.status enum")

# Fix bookings.booking_status enum — ensure all statuses present
cur.execute("""
    ALTER TABLE bookings 
    MODIFY COLUMN booking_status ENUM('PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED') NOT NULL DEFAULT 'PENDING'
""")
print("Fixed bookings.booking_status enum")

# Fix booking_status_history enums
cur.execute("""
    ALTER TABLE booking_status_history 
    MODIFY COLUMN previous_status ENUM('PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED') NULL
""")
cur.execute("""
    ALTER TABLE booking_status_history 
    MODIFY COLUMN current_status ENUM('PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED') NOT NULL
""")
print("Fixed booking_status_history status enums")

conn.commit()
conn.close()
print("All remaining enum columns updated successfully!")
