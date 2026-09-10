from app.core.database import engine
from sqlalchemy import text, inspect

def run_migration():
    inspector = inspect(engine)
    cols = [c['name'] for c in inspector.get_columns('users')]
    with engine.connect() as conn:
        print('Updating users table columns...')
        conn.execute(text("ALTER TABLE users MODIFY phone VARCHAR(20) NULL"))
        conn.execute(text("ALTER TABLE users MODIFY password_hash VARCHAR(255) NULL"))
        conn.execute(text("ALTER TABLE users MODIFY gender ENUM('MALE', 'FEMALE', 'OTHER') NOT NULL DEFAULT 'OTHER'"))
        if 'google_id' not in cols:
            conn.execute(text("ALTER TABLE users ADD COLUMN google_id VARCHAR(100) NULL UNIQUE"))
            print('Added google_id column.')
        else:
            print('google_id column already exists.')
        conn.commit()
    print('Migration completed successfully!')

if __name__ == '__main__':
    run_migration()
