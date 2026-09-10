"""
SQLAlchemy models — generated from AgriConnect MySQL schema.
Every table, column name, and type matches the database exactly.
"""
import uuid
from sqlalchemy import (
    Column, String, Integer, BigInteger, Text, DateTime,
    Date, Enum, Boolean, DECIMAL, ForeignKey, TIMESTAMP,
    func, UniqueConstraint
)
from sqlalchemy.orm import relationship
from app.core.database import Base

# ── helpers ──────────────────────────────────────────────────────────────────

def new_uuid():
    return str(uuid.uuid4())


# ── users ─────────────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id                  = Column(String(36), primary_key=True, default=new_uuid)
    first_name          = Column(String(75), nullable=False)
    last_name           = Column(String(75), nullable=False)
    email               = Column(String(150), nullable=False, unique=True)
    phone               = Column(String(20), unique=True, nullable=True)
    password_hash       = Column(String(255), nullable=True)
    google_id           = Column(String(100), unique=True, index=True, nullable=True)
    profile_image_url   = Column(String(500))
    gender              = Column(Enum("MALE", "FEMALE", "OTHER"), nullable=False, default="OTHER")
    date_of_birth       = Column(Date)
    preferred_language  = Column(Enum("en", "hi", "mr"), nullable=False, default="en")
    is_active           = Column(Boolean, nullable=False, default=True)
    is_verified         = Column(Boolean, nullable=False, default=False)
    verification_status = Column(Enum("pending", "verified", "rejected"), nullable=False, default="pending")
    latitude            = Column(DECIMAL(9, 6))
    longitude           = Column(DECIMAL(9, 6))
    village             = Column(String(100))
    taluka              = Column(String(100))
    district            = Column(String(100))
    state               = Column(String(100))
    pincode             = Column(String(10))
    created_at          = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    updated_at          = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now(), nullable=False)
    deleted_at          = Column(TIMESTAMP)

    # relationships
    roles               = relationship("UserRole", back_populates="user")
    # `UserDocument` declares the actual foreign key column (`user_id`). The
    # previous code used a quoted string including brackets which raises an
    # import/runtime error. Keep the child-side foreign_keys and keep this side
    # a normal relationship reference.
    documents           = relationship("UserDocument", back_populates="user", foreign_keys="[UserDocument.user_id]")


# ── roles & permissions ───────────────────────────────────────────────────────

class Role(Base):
    __tablename__ = "roles"

    id          = Column(String(36), primary_key=True, default=new_uuid)
    role_name   = Column(String(100), nullable=False)
    role_code   = Column(String(50), nullable=False, unique=True)
    description = Column(Text)
    is_active   = Column(Boolean, nullable=False, default=True)
    created_at  = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    updated_at  = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now(), nullable=False)

    permissions = relationship("RolePermission", back_populates="role")


class Permission(Base):
    __tablename__ = "permissions"

    id              = Column(String(36), primary_key=True, default=new_uuid)
    permission_name = Column(String(100), nullable=False)
    permission_code = Column(String(100), nullable=False, unique=True)
    description     = Column(Text)
    is_active       = Column(Boolean, nullable=False, default=True)
    created_at      = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    updated_at      = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now(), nullable=False)


class RolePermission(Base):
    __tablename__ = "role_permissions"

    id            = Column(String(36), primary_key=True, default=new_uuid)
    role_id       = Column(String(36), ForeignKey("roles.id"), nullable=False)
    permission_id = Column(String(36), ForeignKey("permissions.id"), nullable=False)
    created_at    = Column(TIMESTAMP, server_default=func.now(), nullable=False)

    role          = relationship("Role", back_populates="permissions")


class UserRole(Base):
    __tablename__ = "user_roles"

    id         = Column(String(36), primary_key=True, default=new_uuid)
    user_id    = Column(String(36), ForeignKey("users.id"), nullable=False)
    role_id    = Column(String(36), ForeignKey("roles.id"), nullable=False)
    created_at = Column(TIMESTAMP, server_default=func.now(), nullable=False)

    user       = relationship("User", back_populates="roles")
    role       = relationship("Role")


# ── documents ─────────────────────────────────────────────────────────────────

class DocumentType(Base):
    __tablename__ = "document_types"

    id            = Column(String(36), primary_key=True, default=new_uuid)
    document_name = Column(String(100), nullable=False)
    document_code = Column(String(50), nullable=False, unique=True)
    description   = Column(Text)
    is_active     = Column(Boolean, nullable=False, default=True)
    created_at    = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    updated_at    = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now(), nullable=False)


class UserDocument(Base):
    __tablename__ = "user_documents"

    id                  = Column(String(36), primary_key=True, default=new_uuid)
    user_id             = Column(String(36), ForeignKey("users.id"), nullable=False)
    document_type_id    = Column(String(36), ForeignKey("document_types.id"), nullable=False)
    document_number     = Column(String(100), nullable=False)
    file_url            = Column(String(500), nullable=False)
    verification_status = Column(Enum("PENDING", "VERIFIED", "REJECTED"), nullable=False, default="PENDING")
    verified_by         = Column(String(36), ForeignKey("users.id"))
    verified_at         = Column(TIMESTAMP)
    rejection_reason    = Column(Text)
    created_at          = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    updated_at          = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now(), nullable=False)

    user                = relationship("User", back_populates="documents", foreign_keys=[user_id])


class VerificationRequest(Base):
    __tablename__ = "verification_requests"

    verification_id     = Column(Integer, primary_key=True, autoincrement=True)
    user_id             = Column(String(36), ForeignKey("users.id"), nullable=False)
    verification_type   = Column(Enum("IDENTITY", "EQUIPMENT", "PRODUCT"), nullable=False)
    reference_id        = Column(Integer)
    document_name       = Column(String(255), nullable=False)
    document_url        = Column(String(500), nullable=False)
    document_hash       = Column(String(64))
    verification_status = Column(Enum("PENDING", "APPROVED", "REJECTED"), nullable=False, default="PENDING")
    verified_by         = Column(String(36), ForeignKey("users.id"))
    verification_notes  = Column(Text)
    rejection_reason    = Column(Text)
    requested_at        = Column(DateTime, nullable=False)
    verified_at         = Column(DateTime)
    expiry_date         = Column(Date)
    created_at          = Column(TIMESTAMP, server_default=func.now())
    updated_at          = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())


# ── equipment ─────────────────────────────────────────────────────────────────

class EquipmentCategory(Base):
    __tablename__ = "equipment_categories"

    id            = Column(String(36), primary_key=True, default=new_uuid)
    category_name = Column(String(100), nullable=False)
    category_code = Column(String(50), nullable=False, unique=True)
    description   = Column(Text)
    is_active     = Column(Boolean, nullable=False, default=True)
    created_at    = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    updated_at    = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now(), nullable=False)

    equipment     = relationship("Equipment", back_populates="category")


class Service(Base):
    __tablename__ = "services"

    id           = Column(String(36), primary_key=True, default=new_uuid)
    service_name = Column(String(100), nullable=False)
    service_code = Column(String(50), nullable=False, unique=True)
    service_unit = Column(Enum("PER_ACRE", "PER_HOUR", "PER_DAY", "PER_TRIP"), nullable=False)
    description  = Column(Text)
    is_active    = Column(Boolean, nullable=False, default=True)
    created_at   = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    updated_at   = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now(), nullable=False)


class Equipment(Base):
    __tablename__ = "equipment"

    id                    = Column(String(36), primary_key=True, default=new_uuid)
    equipment_code        = Column(String(20), nullable=False, unique=True)
    owner_id              = Column(String(36), ForeignKey("users.id"), nullable=False)
    category_id           = Column(String(36), ForeignKey("equipment_categories.id"), nullable=False)
    equipment_name        = Column(String(150), nullable=False)
    brand_name            = Column(String(100), nullable=False)
    description           = Column(Text)
    operator_requirement  = Column(Enum("WITH_OPERATOR_ONLY", "WITHOUT_OPERATOR_ONLY", "BOTH"), nullable=False)
    operator_charge       = Column(DECIMAL(10, 2))
    operator_charge_unit  = Column(Enum("PER_HOUR", "PER_ACRE", "PER_DAY"))
    status                = Column(Enum("AVAILABLE", "BOOKED", "MAINTENANCE", "INACTIVE"), nullable=False, default="AVAILABLE")
    is_active             = Column(Boolean, nullable=False, default=True)
    created_at            = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    updated_at            = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now(), nullable=False)

    category              = relationship("EquipmentCategory", back_populates="equipment")
    images                = relationship("EquipmentImage", back_populates="equipment")
    pricing               = relationship("EquipmentPricing", back_populates="equipment")
    availability          = relationship("EquipmentAvailability", back_populates="equipment")


class EquipmentImage(Base):
    __tablename__ = "equipment_images"

    id           = Column(String(36), primary_key=True, default=new_uuid)
    equipment_id = Column(String(36), ForeignKey("equipment.id"), nullable=False)
    image_url    = Column(String(500), nullable=False)
    display_order= Column(Integer, nullable=False, default=1)
    is_active    = Column(Boolean, nullable=False, default=True)
    created_at   = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    updated_at   = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now(), nullable=False)

    equipment    = relationship("Equipment", back_populates="images")


class EquipmentPricing(Base):
    __tablename__ = "equipment_pricing"

    id           = Column(String(36), primary_key=True, default=new_uuid)
    equipment_id = Column(String(36), ForeignKey("equipment.id"), nullable=False)
    service_id   = Column(String(36), ForeignKey("services.id"), nullable=False)
    price        = Column(DECIMAL(10, 2), nullable=False)
    is_active    = Column(Boolean, nullable=False, default=True)
    created_at   = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    updated_at   = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now(), nullable=False)

    equipment    = relationship("Equipment", back_populates="pricing")
    service      = relationship("Service")


class EquipmentAvailability(Base):
    __tablename__ = "equipment_availability"

    id           = Column(String(36), primary_key=True, default=new_uuid)
    equipment_id = Column(String(36), ForeignKey("equipment.id"), nullable=False)
    available_from = Column(DateTime, nullable=False)
    available_to = Column(DateTime, nullable=False)
    status       = Column(Enum("AVAILABLE", "BLOCKED", "BOOKED"), nullable=False, default="AVAILABLE")
    reason       = Column(String(255))
    created_at   = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    updated_at   = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now(), nullable=False)

    equipment    = relationship("Equipment", back_populates="availability")


# ── bookings ──────────────────────────────────────────────────────────────────

class Booking(Base):
    __tablename__ = "bookings"

    id                  = Column(String(36), primary_key=True, default=new_uuid)
    booking_code        = Column(String(20), nullable=False, unique=True)
    user_id             = Column(String(36), ForeignKey("users.id"), nullable=False)
    equipment_id        = Column(String(36), ForeignKey("equipment.id"), nullable=False)
    service_id          = Column(String(36), ForeignKey("services.id"), nullable=False)
    equipment_pricing_id= Column(String(36), ForeignKey("equipment_pricing.id"), nullable=False)
    booking_start       = Column(DateTime, nullable=False)
    booking_end         = Column(DateTime, nullable=False)
    booked_price        = Column(DECIMAL(10, 2), nullable=False)
    pricing_unit        = Column(Enum("PER_ACRE", "PER_HOUR", "PER_DAY", "PER_TRIP", "FIXED"), nullable=False)
    booking_status      = Column(Enum("PENDING", "CONFIRMED", "ACCEPTED", "IN_PROGRESS", "COMPLETED", "CANCELLED", "REJECTED", "NO_SHOW"), nullable=False, default="PENDING")
    operator_selected   = Column(Boolean, nullable=False, default=False)
    operator_charge     = Column(DECIMAL(10, 2), nullable=False, default=0)
    booking_note        = Column(String(500))
    created_at          = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    updated_at          = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now(), nullable=False)

    status_history      = relationship("BookingStatusHistory", back_populates="booking")
    equipment           = relationship("Equipment", foreign_keys=[equipment_id])


class BookingStatusHistory(Base):
    __tablename__ = "booking_status_history"

    id                = Column(String(36), primary_key=True, default=new_uuid)
    booking_id        = Column(String(36), ForeignKey("bookings.id"), nullable=False)
    previous_status   = Column(Enum("PENDING", "CONFIRMED", "ACCEPTED", "IN_PROGRESS", "COMPLETED", "CANCELLED", "REJECTED", "NO_SHOW"))
    current_status    = Column(Enum("PENDING", "CONFIRMED", "ACCEPTED", "IN_PROGRESS", "COMPLETED", "CANCELLED", "REJECTED", "NO_SHOW"), nullable=False)
    changed_by_role   = Column(Enum("USER", "OWNER", "ADMIN", "SYSTEM"), nullable=False)
    changed_by_user_id= Column(String(36), ForeignKey("users.id"))
    reason_code       = Column(Enum("OWNER_UNAVAILABLE", "USER_CANCELLED", "ADMIN_ACTION", "COMPLETED", "WEATHER", "EQUIPMENT_BREAKDOWN", "PAYMENT_FAILED", "OTHER"))
    remarks           = Column(String(500))
    created_at        = Column(TIMESTAMP, server_default=func.now(), nullable=False)

    booking           = relationship("Booking", back_populates="status_history")


# ── products & marketplace ────────────────────────────────────────────────────

class ProductCategory(Base):
    __tablename__ = "product_categories"

    category_id   = Column(Integer, primary_key=True, autoincrement=True)
    category_name = Column(String(100), nullable=False)
    description   = Column(Text)
    is_active     = Column(Boolean, nullable=False, default=True)
    created_at    = Column(TIMESTAMP, server_default=func.now())
    updated_at    = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    products      = relationship("Product", back_populates="category")


class Product(Base):
    __tablename__ = "products"

    product_id      = Column(Integer, primary_key=True, autoincrement=True)
    product_code    = Column(String(20), nullable=False, unique=True)
    seller_id       = Column(String(36), ForeignKey("users.id"), nullable=False)
    category_id     = Column(Integer, ForeignKey("product_categories.category_id"), nullable=False)
    product_name    = Column(String(150), nullable=False)
    brand_name      = Column(String(100))
    description     = Column(Text)
    price           = Column(DECIMAL(10, 2), nullable=False)
    stock_quantity  = Column(Integer, nullable=False, default=0)
    unit            = Column(String(30), nullable=False)
    delivery_type   = Column(Enum("SELLER", "PLATFORM", "PICKUP"), nullable=False)
    product_status  = Column(Enum("AVAILABLE", "OUT_OF_STOCK", "INACTIVE"), nullable=False, default="AVAILABLE")
    created_at      = Column(TIMESTAMP, server_default=func.now())
    updated_at      = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    category        = relationship("ProductCategory", back_populates="products")
    images          = relationship("ProductImage", back_populates="product")


class ProductImage(Base):
    __tablename__ = "product_images"

    image_id      = Column(Integer, primary_key=True, autoincrement=True)
    product_id    = Column(Integer, ForeignKey("products.product_id"), nullable=False)
    image_url     = Column(String(500), nullable=False)
    is_primary    = Column(Boolean, nullable=False, default=False)
    display_order = Column(Integer, nullable=False, default=1)
    created_at    = Column(TIMESTAMP, server_default=func.now())

    product       = relationship("Product", back_populates="images")


# ── cart & orders ─────────────────────────────────────────────────────────────

class Cart(Base):
    __tablename__ = "cart"

    cart_id    = Column(Integer, primary_key=True, autoincrement=True)
    user_id    = Column(String(36), ForeignKey("users.id"), nullable=False)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    items      = relationship("CartItem", back_populates="cart")


class CartItem(Base):
    __tablename__ = "cart_items"

    cart_item_id = Column(Integer, primary_key=True, autoincrement=True)
    cart_id      = Column(Integer, ForeignKey("cart.cart_id"), nullable=False)
    product_id   = Column(Integer, ForeignKey("products.product_id"), nullable=False)
    quantity     = Column(Integer, nullable=False)
    unit_price   = Column(DECIMAL(10, 2), nullable=False)
    total_price  = Column(DECIMAL(10, 2), nullable=False)
    created_at   = Column(TIMESTAMP, server_default=func.now())
    updated_at   = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    cart         = relationship("Cart", back_populates="items")
    product      = relationship("Product")


class DeliveryAddress(Base):
    __tablename__ = "delivery_addresses"

    address_id    = Column(Integer, primary_key=True, autoincrement=True)
    user_id       = Column(String(36), ForeignKey("users.id"), nullable=False)
    address_type  = Column(Enum("HOME", "FARM", "OTHER"), nullable=False)
    full_name     = Column(String(100), nullable=False)
    mobile_number = Column(String(15), nullable=False)
    address_line1 = Column(String(255), nullable=False)
    address_line2 = Column(String(255))
    village_city  = Column(String(100), nullable=False)
    taluka        = Column(String(100))
    district      = Column(String(100), nullable=False)
    state         = Column(String(100), nullable=False)
    pincode       = Column(String(10), nullable=False)
    country       = Column(String(100), nullable=False, default="India")
    is_default    = Column(Boolean, nullable=False, default=False)
    created_at    = Column(TIMESTAMP, server_default=func.now())
    updated_at    = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())


class Order(Base):
    __tablename__ = "orders"

    order_id       = Column(Integer, primary_key=True, autoincrement=True)
    order_code     = Column(String(20), nullable=False, unique=True)
    buyer_id       = Column(String(36), ForeignKey("users.id"), nullable=False)
    seller_id      = Column(String(36), ForeignKey("users.id"), nullable=False)
    address_id     = Column(Integer, ForeignKey("delivery_addresses.address_id"), nullable=False)
    total_amount   = Column(DECIMAL(10, 2), nullable=False)
    payment_method = Column(Enum("COD", "ONLINE"), nullable=False)
    payment_status = Column(Enum("PENDING", "PAID", "REFUNDED"), nullable=False, default="PENDING")
    order_status   = Column(Enum("PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"), nullable=False, default="PENDING")
    ordered_at     = Column(TIMESTAMP, server_default=func.now())
    updated_at     = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    items          = relationship("OrderItem", back_populates="order")


class OrderItem(Base):
    __tablename__ = "order_items"

    order_item_id  = Column(Integer, primary_key=True, autoincrement=True)
    order_id       = Column(Integer, ForeignKey("orders.order_id"), nullable=False)
    product_id     = Column(Integer, ForeignKey("products.product_id"), nullable=False)
    product_code   = Column(String(20), nullable=False)
    product_name   = Column(String(150), nullable=False)
    brand_name     = Column(String(100))
    unit           = Column(String(30), nullable=False)
    unit_price     = Column(DECIMAL(10, 2), nullable=False)
    quantity       = Column(Integer, nullable=False)
    discount_amount= Column(DECIMAL(10, 2), nullable=False, default=0)
    total_price    = Column(DECIMAL(10, 2), nullable=False)
    created_at     = Column(TIMESTAMP, server_default=func.now())

    order          = relationship("Order", back_populates="items")


# ── payments ──────────────────────────────────────────────────────────────────

class Payment(Base):
    __tablename__ = "payments"

    payment_id             = Column(Integer, primary_key=True, autoincrement=True)
    payer_id               = Column(String(36), ForeignKey("users.id"), nullable=False)
    payee_id               = Column(String(36), ForeignKey("users.id"), nullable=False)
    reference_type         = Column(Enum("EQUIPMENT_BOOKING", "MARKETPLACE_ORDER", "CROP_TRANSACTION", "SERVICE_BOOKING"), nullable=False)
    reference_id           = Column(Integer, nullable=False)
    amount                 = Column(DECIMAL(12, 2), nullable=False)
    currency               = Column(String(3), nullable=False, default="INR")
    payment_purpose        = Column(Enum("FULL_PAYMENT", "ADVANCE_PAYMENT", "BALANCE_PAYMENT", "SECURITY_DEPOSIT", "PLATFORM_COMMISSION", "REFUND"), nullable=False)
    payment_method         = Column(Enum("UPI", "CARD", "NET_BANKING", "BANK_TRANSFER", "CASH", "WALLET"), nullable=False)
    payment_status         = Column(Enum("PENDING", "PROCESSING", "SUCCESS", "FAILED", "CANCELLED", "REFUNDED"), nullable=False, default="PENDING")
    gateway_name           = Column(String(100))
    gateway_order_id       = Column(String(255))
    gateway_transaction_id = Column(String(255))
    payment_date           = Column(DateTime)
    remarks                = Column(Text)
    created_at             = Column(TIMESTAMP, server_default=func.now())
    updated_at             = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())


class Transaction(Base):
    __tablename__ = "transactions"

    transaction_id      = Column(Integer, primary_key=True, autoincrement=True)
    payment_id          = Column(Integer, ForeignKey("payments.payment_id"), nullable=False)
    payer_id            = Column(String(36), ForeignKey("users.id"), nullable=False)
    receiver_id         = Column(String(36), ForeignKey("users.id"), nullable=False)
    gross_amount        = Column(DECIMAL(12, 2), nullable=False)
    commission_percentage = Column(DECIMAL(5, 2), nullable=False)
    platform_commission = Column(DECIMAL(12, 2), nullable=False)
    net_amount          = Column(DECIMAL(12, 2), nullable=False)
    currency            = Column(String(3), nullable=False, default="INR")
    transaction_status  = Column(Enum("PENDING", "PROCESSING", "SETTLED", "FAILED", "CANCELLED"), nullable=False, default="PENDING")
    settlement_date     = Column(DateTime)
    remarks             = Column(Text)
    created_at          = Column(TIMESTAMP, server_default=func.now())
    updated_at          = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())


class Invoice(Base):
    __tablename__ = "invoices"

    invoice_id       = Column(Integer, primary_key=True, autoincrement=True)
    invoice_number   = Column(String(30), nullable=False, unique=True)
    payment_id       = Column(Integer, ForeignKey("payments.payment_id"), nullable=False)
    transaction_id   = Column(Integer, ForeignKey("transactions.transaction_id"), nullable=False)
    customer_id      = Column(String(36), ForeignKey("users.id"), nullable=False)
    seller_id        = Column(String(36), ForeignKey("users.id"), nullable=False)
    billing_address  = Column(Text, nullable=False)
    seller_gst_number= Column(String(20))
    subtotal         = Column(DECIMAL(12, 2), nullable=False)
    tax_amount       = Column(DECIMAL(12, 2), nullable=False, default=0)
    discount_amount  = Column(DECIMAL(12, 2), nullable=False, default=0)
    total_amount     = Column(DECIMAL(12, 2), nullable=False)
    currency         = Column(String(3), nullable=False, default="INR")
    payment_date     = Column(DateTime)
    invoice_date     = Column(DateTime, nullable=False)
    due_date         = Column(DateTime)
    invoice_status   = Column(Enum("GENERATED", "SENT", "PAID", "CANCELLED"), nullable=False, default="GENERATED")
    pdf_url          = Column(String(255))
    notes            = Column(Text)
    created_at       = Column(TIMESTAMP, server_default=func.now())
    updated_at       = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    items            = relationship("InvoiceItem", back_populates="invoice")


class InvoiceItem(Base):
    __tablename__ = "invoice_items"

    invoice_item_id  = Column(Integer, primary_key=True, autoincrement=True)
    invoice_id       = Column(Integer, ForeignKey("invoices.invoice_id"), nullable=False)
    item_name        = Column(String(255), nullable=False)
    item_description = Column(Text)
    quantity         = Column(DECIMAL(10, 2), nullable=False)
    unit             = Column(String(20))
    unit_price       = Column(DECIMAL(12, 2), nullable=False)
    discount_amount  = Column(DECIMAL(12, 2), nullable=False, default=0)
    tax_percentage   = Column(DECIMAL(5, 2), nullable=False, default=0)
    tax_amount       = Column(DECIMAL(12, 2), nullable=False, default=0)
    line_total       = Column(DECIMAL(12, 2), nullable=False)
    created_at       = Column(TIMESTAMP, server_default=func.now())
    updated_at       = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    invoice          = relationship("Invoice", back_populates="items")


class Refund(Base):
    __tablename__ = "refunds"

    refund_id         = Column(Integer, primary_key=True, autoincrement=True)
    payment_id        = Column(Integer, ForeignKey("payments.payment_id"), nullable=False)
    transaction_id    = Column(Integer, ForeignKey("transactions.transaction_id"), nullable=False)
    refund_amount     = Column(DECIMAL(12, 2), nullable=False)
    currency          = Column(String(3), nullable=False, default="INR")
    refund_type       = Column(Enum("FULL", "PARTIAL"), nullable=False)
    refund_reason     = Column(String(255), nullable=False)
    refund_status     = Column(Enum("REQUESTED", "APPROVED", "PROCESSING", "COMPLETED", "REJECTED", "FAILED"), nullable=False, default="REQUESTED")
    gateway_refund_id = Column(String(100))
    approved_by       = Column(String(36), ForeignKey("users.id"))
    requested_at      = Column(DateTime, nullable=False)
    refund_date       = Column(DateTime)
    remarks           = Column(Text)
    created_at        = Column(TIMESTAMP, server_default=func.now())
    updated_at        = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())


# ── crop marketplace ──────────────────────────────────────────────────────────

class CropCategory(Base):
    __tablename__ = "crop_categories"

    category_id   = Column(Integer, primary_key=True, autoincrement=True)
    category_name = Column(String(100), nullable=False)
    description   = Column(String(255))
    is_active     = Column(Boolean, nullable=False, default=True)
    created_at    = Column(TIMESTAMP, server_default=func.now())
    updated_at    = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    listings      = relationship("CropListing", back_populates="category")


class CropListing(Base):
    __tablename__ = "crop_listings"

    listing_id            = Column(Integer, primary_key=True, autoincrement=True)
    user_id               = Column(String(36), ForeignKey("users.id"), nullable=False)
    category_id           = Column(Integer, ForeignKey("crop_categories.category_id"), nullable=False)
    crop_name             = Column(String(100), nullable=False)
    description           = Column(Text)
    quantity              = Column(DECIMAL(10, 2), nullable=False)
    minimum_order_quantity= Column(DECIMAL(10, 2), nullable=False)
    unit                  = Column(Enum("KG", "QUINTAL", "TON"), nullable=False)
    price_per_unit        = Column(DECIMAL(10, 2), nullable=False)
    market_price          = Column(DECIMAL(10, 2))
    is_negotiable         = Column(Boolean, nullable=False, default=False)
    quality_grade         = Column(Enum("A", "B", "C"), nullable=False)
    harvest_date          = Column(Date, nullable=False)
    moisture_percentage   = Column(DECIMAL(5, 2))
    inspection_preference = Column(Enum("FARM_VISIT", "SAMPLE", "NONE"), nullable=False)
    village_city          = Column(String(100), nullable=False)
    taluka                = Column(String(100), nullable=False)
    district              = Column(String(100), nullable=False)
    state                 = Column(String(100), nullable=False)
    pincode               = Column(String(10), nullable=False)
    listing_status        = Column(Enum("AVAILABLE", "SOLD", "EXPIRED", "INACTIVE"), nullable=False, default="AVAILABLE")
    created_at            = Column(TIMESTAMP, server_default=func.now())
    updated_at            = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    category              = relationship("CropCategory", back_populates="listings")
    media                 = relationship("CropMedia", back_populates="listing")
    inquiries             = relationship("CropInquiry", back_populates="listing")


class CropMedia(Base):
    __tablename__ = "crop_media"

    media_id      = Column(Integer, primary_key=True, autoincrement=True)
    listing_id    = Column(Integer, ForeignKey("crop_listings.listing_id"), nullable=False)
    media_type    = Column(Enum("IMAGE", "VIDEO"), nullable=False)
    media_url     = Column(String(500), nullable=False)
    is_primary    = Column(Boolean, nullable=False, default=False)
    display_order = Column(Integer, nullable=False, default=1)
    created_at    = Column(TIMESTAMP, server_default=func.now())

    listing       = relationship("CropListing", back_populates="media")


class CropInquiry(Base):
    __tablename__ = "crop_inquiries"

    inquiry_id         = Column(Integer, primary_key=True, autoincrement=True)
    listing_id         = Column(Integer, ForeignKey("crop_listings.listing_id"), nullable=False)
    buyer_id           = Column(String(36), ForeignKey("users.id"), nullable=False)
    requested_quantity = Column(DECIMAL(10, 2), nullable=False)
    inquiry_status     = Column(Enum("PENDING", "ACCEPTED", "REJECTED", "COMPLETED"), nullable=False, default="PENDING")
    buyer_message      = Column(Text)
    farmer_response    = Column(Text)
    inspection_date    = Column(DateTime)
    inspection_notes   = Column(Text)
    created_at         = Column(TIMESTAMP, server_default=func.now())
    updated_at         = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    listing            = relationship("CropListing", back_populates="inquiries")


class CropTransaction(Base):
    __tablename__ = "crop_transactions"

    transaction_id     = Column(Integer, primary_key=True, autoincrement=True)
    inquiry_id         = Column(Integer, ForeignKey("crop_inquiries.inquiry_id"), nullable=False)
    listing_id         = Column(Integer, ForeignKey("crop_listings.listing_id"), nullable=False)
    buyer_id           = Column(String(36), ForeignKey("users.id"), nullable=False)
    farmer_id          = Column(String(36), ForeignKey("users.id"), nullable=False)
    final_price_per_unit = Column(DECIMAL(10, 2), nullable=False)
    final_quantity     = Column(DECIMAL(10, 2), nullable=False)
    total_amount       = Column(DECIMAL(12, 2), nullable=False)
    payment_method     = Column(Enum("CASH", "ONLINE", "BANK_TRANSFER"), nullable=False)
    payment_status     = Column(Enum("PENDING", "PARTIALLY_PAID", "PAID", "FAILED"), nullable=False, default="PENDING")
    transaction_status = Column(Enum("PENDING", "COMPLETED", "DISPUTED", "CANCELLED"), nullable=False, default="PENDING")
    transaction_date   = Column(DateTime)
    notes              = Column(Text)
    created_at         = Column(TIMESTAMP, server_default=func.now())
    updated_at         = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    listing            = relationship("CropListing", foreign_keys=[listing_id])


# ── chat ──────────────────────────────────────────────────────────────────────

class Conversation(Base):
    __tablename__ = "conversations"

    conversation_id   = Column(Integer, primary_key=True, autoincrement=True)
    conversation_type = Column(Enum("DIRECT", "GROUP"), nullable=False, default="DIRECT")
    title             = Column(String(150))
    created_by        = Column(String(36), ForeignKey("users.id"), nullable=False)
    last_message_at   = Column(DateTime)
    is_active         = Column(Boolean, nullable=False, default=True)
    created_at        = Column(TIMESTAMP, server_default=func.now())
    updated_at        = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())
    last_message_id   = Column(Integer)

    participants      = relationship("ConversationParticipant", back_populates="conversation")
    messages          = relationship("Message", back_populates="conversation")


class ConversationParticipant(Base):
    __tablename__ = "conversation_participants"

    participant_id        = Column(Integer, primary_key=True, autoincrement=True)
    conversation_id       = Column(Integer, ForeignKey("conversations.conversation_id"), nullable=False)
    user_id               = Column(String(36), ForeignKey("users.id"), nullable=False)
    participant_role      = Column(Enum("MEMBER", "ADMIN"), nullable=False, default="MEMBER")
    joined_at             = Column(DateTime, nullable=False)
    left_at               = Column(DateTime)
    last_read_message_id  = Column(Integer)
    is_muted              = Column(Boolean, nullable=False, default=False)
    is_archived           = Column(Boolean, nullable=False, default=False)
    created_at            = Column(TIMESTAMP, server_default=func.now())
    updated_at            = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    conversation          = relationship("Conversation", back_populates="participants")


class Message(Base):
    __tablename__ = "messages"

    message_id        = Column(Integer, primary_key=True, autoincrement=True)
    conversation_id   = Column(Integer, ForeignKey("conversations.conversation_id"), nullable=False)
    sender_id         = Column(String(36), ForeignKey("users.id"), nullable=False)
    message_type      = Column(Enum("TEXT", "IMAGE", "DOCUMENT", "SYSTEM"), nullable=False, default="TEXT")
    message_text      = Column(Text)
    reply_to_message_id = Column(Integer, ForeignKey("messages.message_id"))
    is_edited         = Column(Boolean, nullable=False, default=False)
    edited_at         = Column(DateTime)
    is_deleted        = Column(Boolean, nullable=False, default=False)
    deleted_at        = Column(DateTime)
    sent_at           = Column(DateTime, nullable=False)
    delivered_at      = Column(DateTime)
    read_at           = Column(DateTime)
    created_at        = Column(TIMESTAMP, server_default=func.now())
    updated_at        = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    conversation      = relationship("Conversation", back_populates="messages")
    attachments       = relationship("MessageAttachment", back_populates="message")


class MessageAttachment(Base):
    __tablename__ = "message_attachments"

    attachment_id      = Column(Integer, primary_key=True, autoincrement=True)
    message_id         = Column(Integer, ForeignKey("messages.message_id"), nullable=False)
    original_file_name = Column(String(255), nullable=False)
    stored_file_name   = Column(String(255), nullable=False)
    file_url           = Column(String(500), nullable=False)
    file_type          = Column(Enum("IMAGE", "DOCUMENT", "VIDEO"), nullable=False)
    mime_type          = Column(String(100), nullable=False)
    file_size_bytes    = Column(BigInteger, nullable=False)
    file_hash          = Column(String(64))
    attachment_status  = Column(Enum("UPLOADING", "READY", "FAILED"), nullable=False, default="UPLOADING")
    uploaded_by        = Column(String(36), ForeignKey("users.id"), nullable=False)
    uploaded_at        = Column(DateTime, nullable=False)
    created_at         = Column(TIMESTAMP, server_default=func.now())
    updated_at         = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    message            = relationship("Message", back_populates="attachments")


# ── reviews ───────────────────────────────────────────────────────────────────

class Review(Base):
    __tablename__ = "reviews"

    review_id        = Column(Integer, primary_key=True, autoincrement=True)
    reviewer_id      = Column(String(36), ForeignKey("users.id"), nullable=False)
    reviewed_user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    review_type      = Column(Enum("PRODUCT", "EQUIPMENT", "SELLER", "CROP"), nullable=False)
    reference_id     = Column(Integer, nullable=False)
    rating           = Column(Integer, nullable=False)
    review_title     = Column(String(255))
    review_text      = Column(Text)
    helpful_count    = Column(Integer, nullable=False, default=0)
    is_verified      = Column(Boolean, nullable=False, default=False)
    is_anonymous     = Column(Boolean, nullable=False, default=False)
    review_status    = Column(Enum("ACTIVE", "HIDDEN", "REPORTED"), nullable=False, default="ACTIVE")
    admin_notes      = Column(Text)
    created_at       = Column(TIMESTAMP, server_default=func.now())
    updated_at       = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    replies          = relationship("ReviewReply", back_populates="review")
    reviewer         = relationship("User", foreign_keys=[reviewer_id])
    reviewed_user    = relationship("User", foreign_keys=[reviewed_user_id])


class ReviewReply(Base):
    __tablename__ = "review_replies"

    reply_id        = Column(Integer, primary_key=True, autoincrement=True)
    review_id       = Column(Integer, ForeignKey("reviews.review_id"), nullable=False)
    parent_reply_id = Column(Integer, ForeignKey("review_replies.reply_id"))
    replied_by      = Column(String(36), ForeignKey("users.id"), nullable=False)
    reply_text      = Column(Text, nullable=False)
    likes_count     = Column(Integer, nullable=False, default=0)
    is_edited       = Column(Boolean, nullable=False, default=False)
    edited_at       = Column(DateTime)
    reply_status    = Column(Enum("ACTIVE", "HIDDEN", "DELETED"), nullable=False, default="ACTIVE")
    admin_notes     = Column(Text)
    created_at      = Column(TIMESTAMP, server_default=func.now())
    updated_at      = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    review          = relationship("Review", back_populates="replies")
    replier         = relationship("User", foreign_keys=[replied_by])


class ReviewHelpfulVote(Base):
    """
    VULN-07 Fix: Tracks per-user helpful votes on reviews.
    Unique constraint on (review_id, user_id) prevents vote-bombing by a single user.
    """
    __tablename__ = "review_helpful_votes"

    id          = Column(Integer, primary_key=True, autoincrement=True)
    review_id   = Column(Integer, ForeignKey("reviews.review_id"), nullable=False, index=True)
    user_id     = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    created_at  = Column(TIMESTAMP, server_default=func.now())

    review      = relationship("Review")
    user        = relationship("User")

    __table_args__ = (
        UniqueConstraint("review_id", "user_id", name="uq_review_helpful_vote"),
    )


# ── notifications ─────────────────────────────────────────────────────────────

class Notification(Base):
    __tablename__ = "notifications"

    notification_id = Column(Integer, primary_key=True, autoincrement=True)
    user_id         = Column(String(36), ForeignKey("users.id"), nullable=False)
    created_by      = Column(String(36), ForeignKey("users.id"))
    reference_type  = Column(Enum("BOOKING", "ORDER", "PAYMENT", "CROP", "CHAT", "SYSTEM"), nullable=False)
    reference_id    = Column(Integer)
    notification_type = Column(Enum("INFO", "WARNING", "SUCCESS", "ERROR"), nullable=False)
    priority        = Column(Enum("LOW", "MEDIUM", "HIGH"), nullable=False, default="LOW")
    title           = Column(String(255), nullable=False)
    message         = Column(Text, nullable=False)
    action_url      = Column(String(500))
    is_read         = Column(Boolean, nullable=False, default=False)
    read_at         = Column(DateTime)
    delivery_status = Column(Enum("PENDING", "SENT", "FAILED"), nullable=False, default="PENDING")
    expires_at      = Column(DateTime)
    created_at      = Column(TIMESTAMP, server_default=func.now())
    updated_at      = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())


# ── disputes ──────────────────────────────────────────────────────────────────

class Dispute(Base):
    __tablename__ = "disputes"

    dispute_id          = Column(Integer, primary_key=True, autoincrement=True)
    raised_by           = Column(String(36), ForeignKey("users.id"), nullable=False)
    against_user_id     = Column(String(36), ForeignKey("users.id"), nullable=False)
    dispute_type        = Column(Enum("BOOKING", "ORDER", "PAYMENT", "CROP"), nullable=False)
    reference_id        = Column(Integer, nullable=False)
    dispute_title       = Column(String(255), nullable=False)
    dispute_description = Column(Text, nullable=False)
    evidence_url        = Column(String(500))
    dispute_status      = Column(Enum("OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"), nullable=False, default="OPEN")
    priority            = Column(Enum("LOW", "MEDIUM", "HIGH"), nullable=False, default="LOW")
    assigned_admin      = Column(String(36), ForeignKey("users.id"))
    resolution_type     = Column(Enum("REFUND", "NO_ACTION", "WARNING", "BAN"))
    resolution          = Column(Text)
    resolved_at         = Column(DateTime)
    created_at          = Column(TIMESTAMP, server_default=func.now())
    updated_at          = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    complainant         = relationship("User", foreign_keys=[raised_by], lazy="joined")
    defendant           = relationship("User", foreign_keys=[against_user_id], lazy="joined")
    admin_handler       = relationship("User", foreign_keys=[assigned_admin], lazy="joined")



# ── OTP verification ─────────────────────────────────────────────────────────

class OTPVerification(Base):
    __tablename__ = "otp_verifications"

    id          = Column(Integer, primary_key=True, autoincrement=True)
    phone       = Column(String(20), nullable=False, index=True)
    otp         = Column(String(64), nullable=False)
    purpose     = Column(Enum("REGISTER", "LOGIN", "RESET_PASSWORD"), nullable=False, default="LOGIN")
    is_used     = Column(Boolean, nullable=False, default=False)
    attempts    = Column(Integer, nullable=False, default=0)
    expires_at  = Column(DateTime, nullable=False)
    created_at  = Column(TIMESTAMP, server_default=func.now())


# ── token blacklist (for logout) ──────────────────────────────────────────────

class TokenBlacklist(Base):
    __tablename__ = "token_blacklist"

    id           = Column(Integer, primary_key=True, autoincrement=True)
    token_jti    = Column(String(36), nullable=False, unique=True, index=True)
    user_id      = Column(String(36), ForeignKey("users.id"), nullable=False)
    token_type   = Column(Enum("ACCESS", "REFRESH"), nullable=False)
    expires_at   = Column(DateTime, nullable=False)
    blacklisted_at = Column(TIMESTAMP, server_default=func.now())


# ── Login attempts (brute-force & progressive lockout) ────────────────────────

class LoginAttempt(Base):
    __tablename__ = "login_attempts"

    id              = Column(String(36), primary_key=True, default=new_uuid)
    phone           = Column(String(20), nullable=False, index=True)
    ip_address      = Column(String(45), nullable=True)
    failed_attempts = Column(Integer, nullable=False, default=0)
    locked_until    = Column(TIMESTAMP, nullable=True)
    created_at      = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    updated_at      = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now(), nullable=False)


# ── AI Crop Doctor (Leaf Image Disease Diagnosis) ─────────────────────────────

class CropDiagnosis(Base):
    __tablename__ = "crop_diagnoses"

    id                      = Column(Integer, primary_key=True, autoincrement=True)
    user_id                 = Column(String(36), ForeignKey("users.id"), nullable=False)
    crop_name               = Column(String(100), nullable=False)
    image_url               = Column(String(500), nullable=False)
    disease_name            = Column(String(150), nullable=False)
    scientific_name         = Column(String(150))
    confidence              = Column(DECIMAL(5, 2), nullable=False, default=0.0)
    severity                = Column(Enum("LOW", "MEDIUM", "HIGH", "CRITICAL"), nullable=False, default="MEDIUM")
    symptoms                = Column(Text)
    organic_remedy          = Column(Text)
    chemical_remedy         = Column(Text)
    preventive_measures     = Column(Text)
    recommended_product_ids = Column(String(255))
    created_at              = Column(TIMESTAMP, server_default=func.now())
    updated_at              = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    user                    = relationship("User")


# ── Kisan Vedika (Farmer Social Discussion Community) ─────────────────────────

class VedikaPost(Base):
    __tablename__ = "vedika_posts"

    post_id             = Column(Integer, primary_key=True, autoincrement=True)
    user_id             = Column(String(36), ForeignKey("users.id"), nullable=False)
    title               = Column(String(255), nullable=False)
    content             = Column(Text, nullable=False)
    crop_tag            = Column(String(50))
    image_url           = Column(String(500))
    likes_count         = Column(Integer, nullable=False, default=0)
    comments_count      = Column(Integer, nullable=False, default=0)
    is_resolved         = Column(Boolean, nullable=False, default=False)
    is_expert_verified  = Column(Boolean, nullable=False, default=False)
    status              = Column(Enum("ACTIVE", "HIDDEN", "REPORTED"), nullable=False, default="ACTIVE")
    created_at          = Column(TIMESTAMP, server_default=func.now())
    updated_at          = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    user                = relationship("User")
    comments            = relationship("VedikaComment", back_populates="post", cascade="all, delete-orphan")
    likes               = relationship("VedikaLike", back_populates="post", cascade="all, delete-orphan")


class VedikaComment(Base):
    __tablename__ = "vedika_comments"

    comment_id          = Column(Integer, primary_key=True, autoincrement=True)
    post_id             = Column(Integer, ForeignKey("vedika_posts.post_id"), nullable=False)
    user_id             = Column(String(36), ForeignKey("users.id"), nullable=False)
    comment_text        = Column(Text, nullable=False)
    is_expert_answer    = Column(Boolean, nullable=False, default=False)
    likes_count         = Column(Integer, nullable=False, default=0)
    created_at          = Column(TIMESTAMP, server_default=func.now())
    updated_at          = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    post                = relationship("VedikaPost", back_populates="comments")
    user                = relationship("User")


class VedikaLike(Base):
    __tablename__ = "vedika_likes"

    like_id             = Column(Integer, primary_key=True, autoincrement=True)
    post_id             = Column(Integer, ForeignKey("vedika_posts.post_id"), nullable=False)
    user_id             = Column(String(36), ForeignKey("users.id"), nullable=False)
    created_at          = Column(TIMESTAMP, server_default=func.now())

    post                = relationship("VedikaPost", back_populates="likes")
    user                = relationship("User")


# ── Crop Stage Management & Advisory Spray Schedule ───────────────────────────

class UserCropSchedule(Base):
    __tablename__ = "user_crop_schedules"

    schedule_id           = Column(Integer, primary_key=True, autoincrement=True)
    user_id               = Column(String(36), ForeignKey("users.id"), nullable=False)
    crop_name             = Column(String(100), nullable=False)
    variety               = Column(String(100))
    sowing_date           = Column(Date, nullable=False)
    field_area_acres      = Column(DECIMAL(8, 2), nullable=False, default=1.0)
    stage                 = Column(Enum("SOWING", "GERMINATION", "VEGETATIVE", "FLOWERING", "HARVESTING", "COMPLETED"), nullable=False, default="SOWING")
    expected_harvest_date = Column(Date)
    status                = Column(Enum("ACTIVE", "COMPLETED", "ABANDONED"), nullable=False, default="ACTIVE")
    created_at            = Column(TIMESTAMP, server_default=func.now())
    updated_at            = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    user                  = relationship("User")
    tasks                 = relationship("CropStageTask", back_populates="schedule", cascade="all, delete-orphan")


class CropStageTask(Base):
    __tablename__ = "crop_stage_tasks"

    task_id                  = Column(Integer, primary_key=True, autoincrement=True)
    schedule_id              = Column(Integer, ForeignKey("user_crop_schedules.schedule_id"), nullable=False)
    day_offset               = Column(Integer, nullable=False)
    task_title               = Column(String(255), nullable=False)
    task_type                = Column(Enum("IRRIGATION", "FERTILIZER", "PESTICIDE", "WEEDING", "HARVESTING", "GENERAL"), nullable=False, default="GENERAL")
    description              = Column(Text)
    recommended_product_name = Column(String(150))
    recommended_product_id   = Column(Integer, ForeignKey("products.product_id"), nullable=True)
    dosage_instruction       = Column(String(255))
    is_completed             = Column(Boolean, nullable=False, default=False)
    completed_at             = Column(DateTime)
    due_date                 = Column(Date)
    created_at               = Column(TIMESTAMP, server_default=func.now())

    schedule                 = relationship("UserCropSchedule", back_populates="tasks")
    product                  = relationship("Product")


# ── Crop Solution Kits (Bundles) & Farm Services ──────────────────────────────

class ProductBundle(Base):
    __tablename__ = "product_bundles"

    bundle_id           = Column(Integer, primary_key=True, autoincrement=True)
    bundle_name         = Column(String(150), nullable=False)
    crop_name           = Column(String(100))
    purpose             = Column(String(255))
    description         = Column(Text)
    discount_percentage = Column(DECIMAL(5, 2), nullable=False, default=0.0)
    bundle_price        = Column(DECIMAL(10, 2), nullable=False)
    original_price      = Column(DECIMAL(10, 2), nullable=False)
    image_url           = Column(String(500))
    is_active           = Column(Boolean, nullable=False, default=True)
    created_at          = Column(TIMESTAMP, server_default=func.now())
    updated_at          = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    items               = relationship("BundleItem", back_populates="bundle", cascade="all, delete-orphan")


class BundleItem(Base):
    __tablename__ = "bundle_items"

    bundle_item_id      = Column(Integer, primary_key=True, autoincrement=True)
    bundle_id           = Column(Integer, ForeignKey("product_bundles.bundle_id"), nullable=False)
    product_id          = Column(Integer, ForeignKey("products.product_id"), nullable=False)
    quantity            = Column(Integer, nullable=False, default=1)
    created_at          = Column(TIMESTAMP, server_default=func.now())

    bundle              = relationship("ProductBundle", back_populates="items")
    product             = relationship("Product")


class FarmServiceBooking(Base):
    __tablename__ = "farm_service_bookings"

    booking_id          = Column(Integer, primary_key=True, autoincrement=True)
    user_id             = Column(String(36), ForeignKey("users.id"), nullable=False)
    service_type        = Column(Enum("SOIL_TESTING", "DRONE_SPRAYING", "CROP_INSURANCE", "AGRONOMIST_VISIT"), nullable=False)
    farm_area_acres     = Column(DECIMAL(8, 2), nullable=False)
    crop_type           = Column(String(100), nullable=False)
    preferred_date      = Column(Date, nullable=False)
    estimated_cost      = Column(DECIMAL(10, 2), nullable=False)
    village_address     = Column(Text, nullable=False)
    contact_number      = Column(String(20), nullable=False)
    booking_status      = Column(Enum("PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"), nullable=False, default="PENDING")
    notes               = Column(Text)
    created_at          = Column(TIMESTAMP, server_default=func.now())
    updated_at          = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

    user                = relationship("User")


