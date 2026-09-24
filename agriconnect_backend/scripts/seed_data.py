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

from app.core.database import SessionLocal
from app.models.models import (
    User, Role, UserRole,
    EquipmentCategory, Service, Equipment, EquipmentPricing, EquipmentImage, EquipmentAvailability,
    ProductCategory, Product, ProductImage
)

def hash_pw(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def seed():
    db = SessionLocal()
    try:
        print("🌱 Seeding AgriConnect demo data...")

        # ── 1. Roles ──────────────────────────────────────────────────────────
        roles_data = [
            ("FARMER", "Farmer", "Standard farmer user who books equipment and buys agri products"),
            ("OWNER", "Equipment Owner", "Equipment owner who rents out machinery"),
            ("SELLER", "Agri Seller", "Vendor selling seeds, fertilizers, and tools"),
            ("ADMIN", "Administrator", "System Administrator with full platform controls"),
        ]
        roles_map = {}
        for code, name, desc in roles_data:
            role = db.query(Role).filter(Role.role_code == code).first()
            if not role:
                role = Role(
                    id=str(uuid.uuid4()),
                    role_code=code,
                    role_name=name,
                    description=desc,
                    is_active=True
                )
                db.add(role)
                db.flush()
            roles_map[code] = role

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
                "role": "FARMER"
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
                "role": "OWNER"
            },
            {
                "email": "seller@agriconnect.com",
                "phone": "+919876543212",
                "first_name": "Kisan",
                "last_name": "Agro Supplies",
                "gender": "OTHER",
                "village": "Hadapsar",
                "taluka": "Haveli",
                "district": "Pune",
                "state": "Maharashtra",
                "pincode": "411028",
                "role": "SELLER"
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
                # assign role
                user_role = UserRole(user_id=user.id, role_id=roles_map[u["role"]].id)
                db.add(user_role)
            users_map[u["role"]] = user

        # ── 3. Services ───────────────────────────────────────────────────────
        services_data = [
            ("PLOWING", "Deep Field Plowing", "PER_ACRE", "Primary soil preparation and deep tillage"),
            ("HARVESTING", "Combine Harvesting", "PER_ACRE", "Rapid crop harvesting and threshing"),
            ("SPRAYING", "Pesticide / Micronutrient Spraying", "PER_ACRE", "Precision spray for pest control and crop health"),
            ("SEEDING", "Direct Seed Drilling", "PER_ACRE", "Uniform seed placement with optimal depth"),
            ("TILLAGE", "Rotavator Soil Tilling", "PER_ACRE", "Fine seedbed preparation and clod breaking"),
            ("TRANSPORT", "Crop Transport / Haulage", "PER_TRIP", "Tractor trolley farm-to-mandi transport"),
        ]
        services_map = {}
        for code, name, unit, desc in services_data:
            svc = db.query(Service).filter(Service.service_code == code).first()
            if not svc:
                svc = Service(
                    id=str(uuid.uuid4()),
                    service_code=code,
                    service_name=name,
                    service_unit=unit,
                    description=desc,
                    is_active=True
                )
                db.add(svc)
                db.flush()
            services_map[code] = svc

        # ── 4. Equipment Categories ───────────────────────────────────────────
        eq_cats_data = [
            ("TRACTOR", "Tractor", "50+ HP 4WD and 2WD Agricultural Tractors"),
            ("HARVESTER", "Combine Harvester", "Multi-crop combine harvesters for wheat, paddy, soybean"),
            ("ROTAVATOR", "Rotavator & Tillers", "Heavy-duty rotary tillers for field preparation"),
            ("SPRAYER", "Boom & Drone Sprayers", "High-capacity automated tractor sprayers"),
            ("SEED_DRILL", "Automatic Seed Drills", "Pneumatic and mechanical precision seed drills"),
        ]
        eq_cats_map = {}
        for code, name, desc in eq_cats_data:
            cat = db.query(EquipmentCategory).filter(EquipmentCategory.category_code == code).first()
            if not cat:
                cat = EquipmentCategory(
                    id=str(uuid.uuid4()),
                    category_code=code,
                    category_name=name,
                    description=desc,
                    is_active=True
                )
                db.add(cat)
                db.flush()
            eq_cats_map[code] = cat

        # ── 5. Equipment Listings ─────────────────────────────────────────────
        owner = users_map["OWNER"]
        equipments_seed = [
            {
                "code": "EQ-MAH-575",
                "name": "Mahindra 575 DI 45HP Tractor",
                "brand": "Mahindra",
                "cat": "TRACTOR",
                "desc": "Heavy-duty 45HP tractor equipped with hydraulic power steering, excellent fuel efficiency for plowing, haulage, and rotavating.",
                "op_req": "BOTH",
                "op_charge": 150.00,
                "op_unit": "PER_ACRE",
                "price": 850.00,
                "service": "PLOWING",
                "image": "https://images.unsplash.com/photo-1592878904946-b3cd8ae243d0?w=800&auto=format&fit=crop"
            },
            {
                "code": "EQ-JD-5310",
                "name": "John Deere 5310 55HP 4WD",
                "brand": "John Deere",
                "cat": "TRACTOR",
                "desc": "Top-of-the-line 55HP 4-wheel drive tractor, perfect for heavy black soil preparation, laser leveling, and deep subsoiling.",
                "op_req": "WITH_OPERATOR_ONLY",
                "op_charge": 200.00,
                "op_unit": "PER_ACRE",
                "price": 1100.00,
                "service": "PLOWING",
                "image": "https://images.unsplash.com/photo-1589830501170-c0cb4cb941e7?w=800&auto=format&fit=crop"
            },
            {
                "code": "EQ-CL-760",
                "name": "Claas Crop Tiger 40 Harvester",
                "brand": "Claas",
                "cat": "HARVESTER",
                "desc": "Compact track combine harvester with minimal grain loss, ideal for wet paddy fields and wheat harvesting.",
                "op_req": "WITH_OPERATOR_ONLY",
                "op_charge": 300.00,
                "op_unit": "PER_ACRE",
                "price": 2400.00,
                "service": "HARVESTING",
                "image": "https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?w=800&auto=format&fit=crop"
            },
            {
                "code": "EQ-SH-7FT",
                "name": "Shaktiman 7-Feet Semi-Champion Rotavator",
                "brand": "Shaktiman",
                "cat": "ROTAVATOR",
                "desc": "High tensile boron steel blades providing superior pulverization in both wet and dry soil conditions.",
                "op_req": "WITHOUT_OPERATOR_ONLY",
                "op_charge": 0.00,
                "op_unit": "PER_ACRE",
                "price": 600.00,
                "service": "TILLAGE",
                "image": "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800&auto=format&fit=crop"
            },
            {
                "code": "EQ-AS-600",
                "name": "Aspee HTP Tractor Mounted 600L Sprayer",
                "brand": "Aspee",
                "cat": "SPRAYER",
                "desc": "600-liter capacity boom sprayer with adjustable misting nozzles, covers up to 15 acres per hour.",
                "op_req": "BOTH",
                "op_charge": 100.00,
                "op_unit": "PER_ACRE",
                "price": 450.00,
                "service": "SPRAYING",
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
                    category_id=eq_cats_map[eq_data["cat"]].id,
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
                    service_id=services_map[eq_data["service"]].id,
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

        # ── 6. Product Categories ─────────────────────────────────────────────
        prod_cats_data = [
            ("Seeds", "High-yield hybrid and certified crop seeds"),
            ("Fertilizers", "Organic compost, NPK, and bio-nutrients"),
            ("Pesticides", "Biological and chemical insecticides and fungicides"),
            ("Irrigation Products", "Drip emitters, sprinkler sets, and PVC fittings"),
            ("Farming Accessories", "Tarpaulins, spray nozzles, protective gear, and crates"),
        ]
        prod_cats_map = {}
        for name, desc in prod_cats_data:
            cat = db.query(ProductCategory).filter(ProductCategory.category_name == name).first()
            if not cat:
                cat = ProductCategory(
                    category_name=name,
                    description=desc,
                    is_active=True
                )
                db.add(cat)
                db.flush()
            prod_cats_map[name] = cat

        # ── 7. Products ───────────────────────────────────────────────────────
        seller = users_map["SELLER"]
        products_seed = [
            {
                "code": "PRD-SOY-JS335",
                "name": "Certified JS-335 Soybean Seeds (30 Kg)",
                "brand": "Mahabeej",
                "cat": "Seeds",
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
                "cat": "Seeds",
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
                "cat": "Fertilizers",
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
                "cat": "Pesticides",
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
                "cat": "Irrigation Products",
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
                    category_id=prod_cats_map[p_data["cat"]].category_id,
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
        print(f"   - {len(equipments_seed)} Equipment listings")
        print(f"   - {len(products_seed)} Marketplace products")
    except Exception as e:
        db.rollback()
        print(f"❌ Error seeding data: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed()
