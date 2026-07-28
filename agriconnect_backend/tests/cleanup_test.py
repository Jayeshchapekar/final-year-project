"""Clean up test data before running test suites."""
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

phones = (
    "9000000001", "9000000002", "9100000001", "9100000002",
    "9200000001", "9200000002", "9300000001", "9300000002", "9300000003",
    "9400000001", "9400000002", "9400000003", "9600000001", "9600000002"
)
placeholders_phones = ",".join(["%s"] * len(phones))
cur.execute(f"DELETE FROM otp_verifications WHERE phone IN ({placeholders_phones})", phones)

# Get user IDs
cur.execute(f"SELECT id FROM users WHERE phone IN ({placeholders_phones})", phones)
user_ids = [row[0] for row in cur.fetchall()]

if user_ids:
    placeholders = ",".join(["%s"] * len(user_ids))

    # Delete reviews & notifications module data
    cur.execute(f"DELETE FROM review_replies WHERE replied_by IN ({placeholders})", user_ids)
    cur.execute(f"DELETE FROM reviews WHERE reviewer_id IN ({placeholders}) OR reviewed_user_id IN ({placeholders})", user_ids + user_ids)
    cur.execute(f"DELETE FROM notifications WHERE user_id IN ({placeholders}) OR created_by IN ({placeholders})", user_ids + user_ids)

    # Delete chat module data
    cur.execute(f"DELETE FROM message_attachments WHERE uploaded_by IN ({placeholders})", user_ids)
    cur.execute(f"DELETE FROM messages WHERE sender_id IN ({placeholders})", user_ids)
    cur.execute(f"DELETE FROM conversation_participants WHERE user_id IN ({placeholders})", user_ids)
    cur.execute(f"DELETE FROM conversations WHERE created_by IN ({placeholders})", user_ids)

    # Delete payment module data
    cur.execute(f"DELETE FROM refunds WHERE payment_id IN (SELECT payment_id FROM payments WHERE payer_id IN ({placeholders}) OR payee_id IN ({placeholders}))", user_ids + user_ids)
    cur.execute(f"DELETE FROM invoice_items WHERE invoice_id IN (SELECT invoice_id FROM invoices WHERE customer_id IN ({placeholders}) OR seller_id IN ({placeholders}))", user_ids + user_ids)
    cur.execute(f"DELETE FROM invoices WHERE customer_id IN ({placeholders}) OR seller_id IN ({placeholders})", user_ids + user_ids)
    cur.execute(f"DELETE FROM transactions WHERE payer_id IN ({placeholders}) OR receiver_id IN ({placeholders})", user_ids + user_ids)
    cur.execute(f"DELETE FROM payments WHERE payer_id IN ({placeholders}) OR payee_id IN ({placeholders})", user_ids + user_ids)

    # Delete booking status history
    cur.execute(f"DELETE FROM booking_status_history WHERE booking_id IN (SELECT id FROM bookings WHERE user_id IN ({placeholders}))", user_ids)

    # Delete bookings by these users
    cur.execute(f"DELETE FROM bookings WHERE user_id IN ({placeholders})", user_ids)

    # Delete equipment-related data for owner
    cur.execute(f"SELECT id FROM equipment WHERE owner_id IN ({placeholders})", user_ids)
    equip_ids = [row[0] for row in cur.fetchall()]

    if equip_ids:
        ep = ",".join(["%s"] * len(equip_ids))
        cur.execute(f"DELETE FROM booking_status_history WHERE booking_id IN (SELECT id FROM bookings WHERE equipment_id IN ({ep}))", equip_ids)
        cur.execute(f"DELETE FROM bookings WHERE equipment_id IN ({ep})", equip_ids)
        cur.execute(f"DELETE FROM equipment_availability WHERE equipment_id IN ({ep})", equip_ids)
        cur.execute(f"DELETE FROM equipment_images WHERE equipment_id IN ({ep})", equip_ids)
        cur.execute(f"DELETE FROM equipment_pricing WHERE equipment_id IN ({ep})", equip_ids)
        cur.execute(f"DELETE FROM equipment WHERE id IN ({ep})", equip_ids)

    # Delete user roles and users
    cur.execute(f"DELETE FROM user_roles WHERE user_id IN ({placeholders})", user_ids)
    cur.execute(f"DELETE FROM users WHERE id IN ({placeholders})", user_ids)

# Also clean up test categories and services
cur.execute("DELETE FROM equipment_pricing WHERE equipment_id IN (SELECT id FROM equipment WHERE equipment_name IN ('Mahindra 575 DI', 'John Deere 5310'))")
cur.execute("DELETE FROM equipment WHERE equipment_name IN ('Mahindra 575 DI', 'John Deere 5310')")
cur.execute("DELETE FROM equipment_categories WHERE category_code IN ('TRACTOR', 'HARVESTER')")
cur.execute("DELETE FROM services WHERE service_code IN ('PLOWING', 'HARVESTING')")
cur.execute("DELETE FROM product_categories WHERE category_name = 'Review Test Category'")

conn.commit()
print(f"Cleaned up {len(user_ids)} test users and related data")
conn.close()
