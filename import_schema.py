"""
Import agriconnect.sql into Aiven MySQL (defaultdb).
Run: python import_schema.py
"""
import getpass
import pymysql
import re
import sys
import os

HOST = "mysql-1a926bf7-chapterjay88-edc5.b.aivencloud.com"
PORT = 24778
USER = "avnadmin"
DB   = "defaultdb"

# Read password from env or prompt
PASSWORD = os.environ.get("AIVEN_PASSWORD") or getpass.getpass("Aiven MySQL password: ")

SQL_FILE = os.path.join(os.path.dirname(__file__), "agriconnect.sql")

def split_statements(sql: str) -> list[str]:
    """Split SQL file into individual statements."""
    # Remove comments
    sql = re.sub(r'--[^\n]*', '', sql)
    sql = re.sub(r'/\*.*?\*/', '', sql, flags=re.DOTALL)
    statements = [s.strip() for s in sql.split(';') if s.strip()]
    return statements

def main():
    print(f"Connecting to {HOST}:{PORT} ...")
    conn = pymysql.connect(
        host=HOST,
        port=PORT,
        user=USER,
        password=PASSWORD,
        database=DB,
        ssl={"ssl_disabled": False},
        ssl_verify_cert=False,
        ssl_verify_identity=False,
        charset="utf8mb4",
        connect_timeout=15,
        autocommit=True,
    )
    cursor = conn.cursor()
    print(f"Connected. Reading {SQL_FILE} ...")
    
    with open(SQL_FILE, "r", encoding="utf-8") as f:
        sql = f.read()
    
    statements = split_statements(sql)
    total = len(statements)
    print(f"Found {total} SQL statements to execute ...\n")
    
    errors = 0
    for i, stmt in enumerate(statements, 1):
        try:
            cursor.execute(stmt)
            print(f"  [{i}/{total}] OK — {stmt[:60].replace(chr(10), ' ')}...")
        except pymysql.Error as e:
            print(f"  [{i}/{total}] SKIP/ERR — {e}")
            errors += 1
    
    cursor.close()
    conn.close()
    
    print(f"\n✅ Done! {total - errors} statements succeeded, {errors} skipped/errored.")
    print("Your Aiven database is ready.")

if __name__ == "__main__":
    main()
