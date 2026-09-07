"""
Database migration script: Creates login_attempts table in MySQL if not exists.
"""
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy import text
from app.core.database import engine, Base
from app.models.models import LoginAttempt

def migrate():
    print("[*] Verifying/Creating login_attempts table...")
    # Using SQLAlchemy Base.metadata to create tables that don't exist
    Base.metadata.create_all(bind=engine, tables=[LoginAttempt.__table__])
    
    with engine.connect() as conn:
        result = conn.execute(text("SHOW TABLES LIKE 'login_attempts'"))
        row = result.fetchone()
        if row:
            print("[+] Successfully verified 'login_attempts' table exists in database.")
        else:
            print("[-] Warning: Table 'login_attempts' was not found.")

if __name__ == "__main__":
    migrate()
