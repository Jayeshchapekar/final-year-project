"""
Import agriconnect.sql into Aiven MySQL using mysql-connector-python.
Run: python import_schema2.py
"""
import os
import re
import mysql.connector

HOST     = "mysql-1a926bf7-chapterjay88-edc5.b.aivencloud.com"
PORT     = 24778
USER     = "avnadmin"
DB       = "defaultdb"
PASSWORD = os.environ.get("AIVEN_PASSWORD", "")
SQL_FILE = os.path.join(os.path.dirname(__file__), "agriconnect.sql")


def split_statements(sql: str) -> list:
    sql = re.sub(r'--[^\n]*', '', sql)
    sql = re.sub(r'/\*.*?\*/', '', sql, flags=re.DOTALL)
    return [s.strip() for s in sql.split(';') if s.strip()]


def main():
    print(f"Connecting to {HOST}:{PORT} ...")
    conn = mysql.connector.connect(
        host=HOST,
        port=PORT,
        user=USER,
        password=PASSWORD,
        database=DB,
        ssl_disabled=False,
        connection_timeout=15,
    )
    cursor = conn.cursor()
    print("Connected!")

    with open(SQL_FILE, "r", encoding="utf-8") as f:
        sql = f.read()

    statements = split_statements(sql)
    total = len(statements)
    print(f"Found {total} statements ...\n")

    # Disable FK checks so table creation order does not matter
    cursor.execute("SET FOREIGN_KEY_CHECKS=0")

    errors = 0
    for i, stmt in enumerate(statements, 1):
        try:
            cursor.execute(stmt)
            conn.commit()
            print(f"  [{i}/{total}] OK")
        except mysql.connector.Error as e:
            print(f"  [{i}/{total}] SKIP -- {e}")
            errors += 1

    cursor.execute("SET FOREIGN_KEY_CHECKS=1")
    cursor.close()
    conn.close()
    print(f"\nDone! {total-errors} OK, {errors} skipped.")


if __name__ == "__main__":
    main()
