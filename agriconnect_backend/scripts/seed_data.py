"""
AgriConnect Seed Script — Populates realistic initial demo data
Usage: python scripts/seed_data.py
"""
import sys
import os
import uuid
import bcrypt
from datetime import datetime, date

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text, inspect
from app.core.database import SessionLocal, engine
from app.models.models import (
    User, Role, UserRole,
    EquipmentCategory, Service, Equipment, EquipmentPricing, EquipmentImage, EquipmentAvailability,
    ProductCategory, Product, ProductImage
)

def hash_pw(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def seed():
    # Auto-migrate missing columns in users table if needed
    try:
        inspector = inspect(engine)
        cols = [c['name'] for c in inspector.get_columns('users')]
        with engine.connect() as conn:
            if 'google_id' not in cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN google_id VARCHAR(100) NULL UNIQUE"))
            conn.execute(text("ALTER TABLE users MODIFY phone VARCHAR(20) NULL"))
            conn.execute(text("ALTER TABLE users MODIFY password_hash VARCHAR(255) NULL"))
            conn.execute(text("ALTER TABLE users MODIFY gender ENUM('MALE', 'FEMALE', 'OTHER') NOT NULL DEFAULT 'MALE'"))
            conn.commit()
    except Exception as e:
        print(f"Note: table migration skipped: {e}")

    db = SessionLocal()
    try:
        print("🌱 Seeding AgriConnect demo data...")

        # ── 1. Fetch Existing Roles ───────────────────────────────────────────
        farmer_role = db.query(Role).filter(Role.role_code == "FARMER").first()
        owner_role = db.query(Role).filter(Role.role_code.in_(["EQUIPMENT_OWNER", "OWNER"])).first()
        seller_role = db.query(Role).filter(Role.role_code.in_(["PRODUCT_SELLER", "SELLER"])).first()
        admin_role = db.query(Role).filter(Role.role_code == "ADMIN").first()

        # ── 2. Demo Users ─────────────────────────────────────────────────────
        default_pwd = hash_pw("Demo@1234")
        users_data = [
            {
                "email": "farmer@agriconnect.com",
                "phone": "+919876543210",
                "first_name": "Ramesh",
                "last_name": "Patil",
                "gender": "MALE",
                "village": "Baramati",
                "taluka": "Baramati",
                "district": "Pune",
                "state": "Maharashtra",
                "pincode": "413102",
                "role_id": farmer_role.id if farmer_role else None,
                "role_code": "FARMER"
            },
            {
                "email": "owner@agriconnect.com",
                "phone": "+919876543211",
                "first_name": "Suresh",
                "last_name": "Deshmukh",
                "gender": "MALE",
                "village": "Manchar",
                "taluka": "Ambegaon",
                "district": "Pune",
                "state": "Maharashtra",
                "pincode": "410503",
                "role_id": owner_role.id if owner_role else None,
                "role_code": "OWNER"
            },
            {
                "email": "seller@agriconnect.com",
                "phone": "+919876543212",
                "first_name": "Kisan",
                "last_name": "Agro",
                "gender": "MALE",
                "village": "Hadapsar",
                "taluka": "Haveli",
                "district": "Pune",
                "state": "Maharashtra",
                "pincode": "411028",
                "role_id": seller_role.id if seller_role else None,
                "role_code": "SELLER"
            },
        ]
        users_map = {}
        for u in users_data:
            user = db.query(User).filter(User.email == u["email"]).first()
            if not user:
                user = User(
                    id=str(uuid.uuid4()),
                    email=u["email"],
                    phone=u["phone"],
                    first_name=u["first_name"],
                    last_name=u["last_name"],
                    password_hash=default_pwd,
                    gender=u["gender"],
                    village=u["village"],
                    taluka=u["taluka"],
                    district=u["district"],
                    state=u["state"],
                    pincode=u["pincode"],
                    is_active=True,
                    is_verified=True,
                    verification_status="verified"
                )
                db.add(user)
                db.flush()
                if u["role_id"]:
                    user_role = UserRole(user_id=user.id, role_id=u["role_id"])
                    db.add(user_role)
            users_map[u["role_code"]] = user

        # ── 3. Fetch Categories & Services ───────────────────────────────────
        tractor_cat = db.query(EquipmentCategory).filter(EquipmentCategory.category_code == "TRACTOR").first()
        harvester_cat = db.query(EquipmentCategory).filter(EquipmentCategory.category_code == "HARVESTER").first()
        rotavator_cat = db.query(EquipmentCategory).filter(EquipmentCategory.category_code == "ROTAVATOR").first()
        sprayer_cat = db.query(EquipmentCategory).filter(EquipmentCategory.category_code == "SPRAYER").first()

        plough_svc = db.query(Service).filter(Service.service_code.in_(["PLOUGHING", "PLOWING"])).first()
        harvest_svc = db.query(Service).filter(Service.service_code == "HARVESTING").first()
        spray_svc = db.query(Service).filter(Service.service_code == "SPRAYING").first()
        rotavator_svc = db.query(Service).filter(Service.service_code == "ROTAVATOR").first()

        # Fallbacks if any category missing
        if not tractor_cat:
            tractor_cat = db.query(EquipmentCategory).first()
        if not plough_svc:
            plough_svc = db.query(Service).first()

        # ── 4. Equipment Listings ─────────────────────────────────────────────
        owner = users_map.get("OWNER")
        if owner and tractor_cat and plough_svc:
            equipments_seed = [
                {
                    "code": "EQ-MAH-575",
                    "name": "Mahindra 575 DI 45HP Tractor",
                    "brand": "Mahindra",
                    "cat_id": tractor_cat.id,
                    "desc": "Heavy-duty 45HP tractor with hydraulic power steering, excellent fuel efficiency for plowing and haulage.",
                    "op_req": "BOTH",
                    "op_charge": 150.00,
                    "op_unit": "PER_ACRE",
                    "price": 850.00,
                    "svc_id": plough_svc.id,
                    "image": "https://images.unsplash.com/photo-1592878904946-b3cd8ae243d0?w=800&auto=format&fit=crop"
                },
                {
                    "code": "EQ-JD-5310",
                    "name": "John Deere 5310 55HP 4WD",
                    "brand": "John Deere",
                    "cat_id": tractor_cat.id,
                    "desc": "Top-of-the-line 55HP 4-wheel drive tractor, perfect for heavy black soil preparation and subsoiling.",
                    "op_req": "WITH_OPERATOR_ONLY",
                    "op_charge": 200.00,
                    "op_unit": "PER_ACRE",
                    "price": 1100.00,
                    "svc_id": plough_svc.id,
                    "image": "https://images.unsplash.com/photo-1589830501170-c0cb4cb941e7?w=800&auto=format&fit=crop"
                },
                {
                    "code": "EQ-CL-760",
                    "name": "Claas Crop Tiger 40 Harvester",
                    "brand": "Claas",
                    "cat_id": harvester_cat.id if harvester_cat else tractor_cat.id,
                    "desc": "Compact track combine harvester with minimal grain loss, ideal for wet paddy fields and wheat.",
                    "op_req": "WITH_OPERATOR_ONLY",
                    "op_charge": 300.00,
                    "op_unit": "PER_ACRE",
                    "price": 2400.00,
                    "svc_id": harvest_svc.id if harvest_svc else plough_svc.id,
                    "image": "https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?w=800&auto=format&fit=crop"
                },
                {
                    "code": "EQ-SH-7FT",
                    "name": "Shaktiman 7-Feet Semi-Champion Rotavator",
                    "brand": "Shaktiman",
                    "cat_id": rotavator_cat.id if rotavator_cat else tractor_cat.id,
                    "desc": "High tensile boron steel blades providing superior pulverization in both wet and dry soil conditions.",
                    "op_req": "WITHOUT_OPERATOR_ONLY",
                    "op_charge": 0.00,
                    "op_unit": "PER_ACRE",
                    "price": 600.00,
                    "svc_id": rotavator_svc.id if rotavator_svc else plough_svc.id,
                    "image": "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800&auto=format&fit=crop"
                },
                {
                    "code": "EQ-AS-600",
                    "name": "Aspee HTP Tractor Mounted 600L Sprayer",
                    "brand": "Aspee",
                    "cat_id": sprayer_cat.id if sprayer_cat else tractor_cat.id,
                    "desc": "600-liter capacity boom sprayer with adjustable misting nozzles, covers up to 15 acres per hour.",
                    "op_req": "BOTH",
                    "op_charge": 100.00,
                    "op_unit": "PER_ACRE",
                    "price": 450.00,
                    "svc_id": spray_svc.id if spray_svc else plough_svc.id,
                    "image": "https://images.unsplash.com/photo-1586771107445-d3ca888129ff?w=800&auto=format&fit=crop"
                },
            ]

            for eq_data in equipments_seed:
                eq = db.query(Equipment).filter(Equipment.equipment_code == eq_data["code"]).first()
                if not eq:
                    eq = Equipment(
                        id=str(uuid.uuid4()),
                        equipment_code=eq_data["code"],
                        owner_id=owner.id,
                        category_id=eq_data["cat_id"],
                        equipment_name=eq_data["name"],
                        brand_name=eq_data["brand"],
                        description=eq_data["desc"],
                        operator_requirement=eq_data["op_req"],
                        operator_charge=eq_data["op_charge"],
                        operator_charge_unit=eq_data["op_unit"],
                        status="AVAILABLE",
                        is_active=True
                    )
                    db.add(eq)
                    db.flush()

                    # Pricing
                    pricing = EquipmentPricing(
                        id=str(uuid.uuid4()),
                        equipment_id=eq.id,
                        service_id=eq_data["svc_id"],
                        price=eq_data["price"],
                        is_active=True
                    )
                    db.add(pricing)

                    # Image
                    img = EquipmentImage(
                        id=str(uuid.uuid4()),
                        equipment_id=eq.id,
                        image_url=eq_data["image"],
                        display_order=1,
                        is_active=True
                    )
                    db.add(img)

        # ── 5. Product Categories & Products ──────────────────────────────────
        seeds_cat = db.query(ProductCategory).filter(ProductCategory.category_name.like("%Seed%")).first()
        fert_cat = db.query(ProductCategory).filter(ProductCategory.category_name.like("%Fertilizer%")).first()
        pest_cat = db.query(ProductCategory).filter(ProductCategory.category_name.like("%Pesticide%")).first()
        irrig_cat = db.query(ProductCategory).filter(ProductCategory.category_name.like("%Irrigation%")).first()

        if not seeds_cat:
            seeds_cat = db.query(ProductCategory).first()

        seller = users_map.get("SELLER")
        if seller and seeds_cat:
            products_seed = [
                {
                    "code": "PRD-SOY-JS335",
                    "name": "Certified JS-335 Soybean Seeds (30 Kg)",
                    "brand": "Mahabeej",
                    "cat_id": seeds_cat.category_id,
                    "desc": "High germination (95%+) certified soybean seed variety with excellent resistance to yellow mosaic virus.",
                    "price": 2850.00,
                    "stock": 150,
                    "unit": "Bag",
                    "image": "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=800&auto=format&fit=crop"
                },
                {
                    "code": "PRD-WHT-GW322",
                    "name": "GW-322 Sharbati Wheat Seeds (40 Kg)",
                    "brand": "National Seeds Corp",
                    "cat_id": seeds_cat.category_id,
                    "desc": "Premium grain quality high-yielding wheat seed suitable for irrigated conditions across western India.",
                    "price": 2100.00,
                    "stock": 80,
                    "unit": "Bag",
                    "image": "https://images.unsplash.com/photo-1509358271058-acd22cc93898?w=800&auto=format&fit=crop"
                },
                {
                    "code": "PRD-NPK-191919",
                    "name": "IFFCO 100% Water Soluble NPK 19:19:19 (1 Kg)",
                    "brand": "IFFCO",
                    "cat_id": fert_cat.category_id if fert_cat else seeds_cat.category_id,
                    "desc": "Balanced foliar fertilizer suitable for drip fertigation and foliar spray at vegetative and flowering stages.",
                    "price": 185.00,
                    "stock": 300,
                    "unit": "Packet",
                    "image": "https://images.unsplash.com/photo-1628352081506-83c43123ed6d?w=800&auto=format&fit=crop"
                },
                {
                    "code": "PRD-BIO-NEEM",
                    "name": "Pure Cold Pressed Neem Oil 10000 PPM (1 Litre)",
                    "brand": "AgroCare Bio",
                    "cat_id": pest_cat.category_id if pest_cat else seeds_cat.category_id,
                    "desc": "100% organic broad-spectrum botanical insecticide and pest repellent for aphids, mites, and whiteflies.",
                    "price": 450.00,
                    "stock": 120,
                    "unit": "Bottle",
                    "image": "https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=800&auto=format&fit=crop"
                },
                {
                    "code": "PRD-DRIP-KIT",
                    "name": "Inline Drip Lateral Pipe 16mm (400m Roll)",
                    "brand": "Jain Irrigation",
                    "cat_id": irrig_cat.category_id if irrig_cat else seeds_cat.category_id,
                    "desc": "UV stabilized cylindrical dripline with 40cm emitter spacing (2.4 LPH flow rate) for row crops and orchards.",
                    "price": 3200.00,
                    "stock": 45,
                    "unit": "Roll",
                    "image": "https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?w=800&auto=format&fit=crop"
                },
            ]

            for p_data in products_seed:
                prod = db.query(Product).filter(Product.product_code == p_data["code"]).first()
                if not prod:
                    prod = Product(
                        product_code=p_data["code"],
                        seller_id=seller.id,
                        category_id=p_data["cat_id"],
                        product_name=p_data["name"],
                        brand_name=p_data["brand"],
                        description=p_data["desc"],
                        price=p_data["price"],
                        stock_quantity=p_data["stock"],
                        unit=p_data["unit"],
                        delivery_type="PLATFORM",
                        product_status="AVAILABLE"
                    )
                    db.add(prod)
                    db.flush()

                    p_img = ProductImage(
                        product_id=prod.product_id,
                        image_url=p_data["image"],
                        is_primary=True,
                        display_order=1
                    )
                    db.add(p_img)

        db.commit()
        print("✅ Demo data seeded successfully!")
        print("   - 3 Demo Users: farmer@agriconnect.com, owner@agriconnect.com, seller@agriconnect.com (Password: Demo@1234)")
        print("   - 5 Equipment listings with images & pricing")
        print("   - 5 Marketplace products with images & stock")
    except Exception as e:
        db.rollback()
        print(f"❌ Error seeding data: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed()
