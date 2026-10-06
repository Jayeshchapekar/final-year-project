from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from app.core.config import settings

# Aiven (and other managed MySQL providers) require SSL.
# When DB_SSL_REQUIRED=True, pass ssl={} to pymysql which enables SSL
# without needing a local CA certificate file.
_connect_args = {"ssl": {}} if settings.DB_SSL_REQUIRED else {}

engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,       # reconnect if connection dropped
    pool_size=10,
    max_overflow=20,
    connect_args=_connect_args,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

class Base(DeclarativeBase):
    pass

# Dependency — use this in every route
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
