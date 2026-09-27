from app.core.database import SessionLocal
from sqlalchemy import text

db = SessionLocal()
try:
    db.execute(text("ALTER TABLE orders MODIFY COLUMN payment_method ENUM('COD', 'ONLINE', 'UPI', 'CARD', 'NET_BANKING') NOT NULL;"))
    db.commit()
    print("SUCCESSFULLY ALTERED orders.payment_method COLUMN!")
finally:
    db.close()
