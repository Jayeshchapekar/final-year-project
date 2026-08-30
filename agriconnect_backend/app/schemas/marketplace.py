from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

# ── Product Categories ────────────────────────────────────────────────────────
class ProductCategoryBase(BaseModel):
    category_name: str = Field(..., max_length=100)
    description: Optional[str] = None
    is_active: bool = True

class ProductCategoryCreate(ProductCategoryBase):
    pass

class ProductCategoryResponse(ProductCategoryBase):
    category_id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── Product Images ────────────────────────────────────────────────────────────
class ProductImageResponse(BaseModel):
    image_id: int
    product_id: int
    image_url: str
    is_primary: bool
    display_order: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── Products ──────────────────────────────────────────────────────────────────
class ProductBase(BaseModel):
    category_id: int
    product_name: str = Field(..., max_length=150)
    brand_name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    price: float = Field(..., gt=0)
    stock_quantity: int = Field(0, ge=0)
    unit: str = Field(..., max_length=30, description="KG, BAG, LITER, BOTTLE, PIECE")
    delivery_type: str = Field("SELLER", description="SELLER, PLATFORM, PICKUP")
    product_status: str = Field("AVAILABLE", description="AVAILABLE, OUT_OF_STOCK, INACTIVE")

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    category_id: Optional[int] = None
    product_name: Optional[str] = Field(None, max_length=150)
    brand_name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    price: Optional[float] = Field(None, gt=0)
    stock_quantity: Optional[int] = Field(None, ge=0)
    unit: Optional[str] = Field(None, max_length=30)
    delivery_type: Optional[str] = None
    product_status: Optional[str] = None

class ProductResponse(ProductBase):
    product_id: int
    product_code: str
    seller_id: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    category: Optional[ProductCategoryResponse] = None
    images: List[ProductImageResponse] = []

    class Config:
        from_attributes = True


# ── Cart Items ────────────────────────────────────────────────────────────────
class CartItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(1, gt=0)

class CartItemUpdate(BaseModel):
    quantity: int = Field(..., gt=0)

class CartItemResponse(BaseModel):
    cart_item_id: int
    cart_id: int
    product_id: int
    quantity: int
    unit_price: float
    total_price: float
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    product: Optional[ProductResponse] = None

    class Config:
        from_attributes = True


# ── Cart ──────────────────────────────────────────────────────────────────────
class CartResponse(BaseModel):
    cart_id: int
    user_id: str
    items: List[CartItemResponse] = []
    total_cart_amount: float = 0.0
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── Delivery Addresses ────────────────────────────────────────────────────────
class DeliveryAddressBase(BaseModel):
    address_type: str = Field("HOME", description="HOME, FARM, OTHER")
    full_name: str = Field(..., max_length=100)
    mobile_number: str = Field(..., max_length=15)
    address_line1: str = Field(..., max_length=255)
    address_line2: Optional[str] = Field(None, max_length=255)
    village_city: str = Field(..., max_length=100)
    taluka: Optional[str] = Field(None, max_length=100)
    district: str = Field(..., max_length=100)
    state: str = Field(..., max_length=100)
    pincode: str = Field(..., max_length=10)
    country: str = Field("India", max_length=100)
    is_default: bool = False

class DeliveryAddressCreate(DeliveryAddressBase):
    pass

class DeliveryAddressUpdate(BaseModel):
    address_type: Optional[str] = None
    full_name: Optional[str] = None
    mobile_number: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    village_city: Optional[str] = None
    taluka: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    country: Optional[str] = None
    is_default: Optional[bool] = None

class DeliveryAddressResponse(DeliveryAddressBase):
    address_id: int
    user_id: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── Order Items ───────────────────────────────────────────────────────────────
class OrderItemResponse(BaseModel):
    order_item_id: int
    order_id: int
    product_id: int
    product_code: str
    product_name: str
    brand_name: Optional[str] = None
    unit: str
    unit_price: float
    quantity: int
    discount_amount: float
    total_price: float
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── Orders ────────────────────────────────────────────────────────────────────
class CheckoutRequest(BaseModel):
    address_id: int
    payment_method: str = Field("COD", description="COD, ONLINE")

class OrderStatusUpdate(BaseModel):
    order_status: str = Field(..., description="PENDING, CONFIRMED, SHIPPED, DELIVERED, CANCELLED")
    payment_status: Optional[str] = Field(None, description="PENDING, PAID, REFUNDED")

class OrderResponse(BaseModel):
    order_id: int
    order_code: str
    buyer_id: str
    seller_id: str
    address_id: int
    total_amount: float
    payment_method: str
    payment_status: str
    order_status: str
    ordered_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    items: List[OrderItemResponse] = []

    class Config:
        from_attributes = True
