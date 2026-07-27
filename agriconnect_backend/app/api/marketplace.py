from fastapi import APIRouter, Depends, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.schemas import marketplace as schemas
from app.services import marketplace as services
from app.utils.auth import get_current_user
from app.models.models import User

router = APIRouter(prefix="/marketplace", tags=["Marketplace"])

# ── Categories ────────────────────────────────────────────────────────────────

@router.post("/categories", response_model=schemas.ProductCategoryResponse)
def create_category(
    data: schemas.ProductCategoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.create_category(db, data)

@router.get("/categories", response_model=List[schemas.ProductCategoryResponse])
def get_categories(
    skip: int = 0, limit: int = 100,
    db: Session = Depends(get_db)
):
    return services.get_categories(db, skip=skip, limit=limit)


# ── Products ──────────────────────────────────────────────────────────────────

@router.post("/products", response_model=schemas.ProductResponse)
def create_product(
    data: schemas.ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.create_product(db, data, seller_id=current_user.id)

@router.get("/products", response_model=List[schemas.ProductResponse])
def list_products(
    category_id: Optional[int] = None,
    status: Optional[str] = "AVAILABLE",
    skip: int = 0, limit: int = 100,
    db: Session = Depends(get_db)
):
    return services.list_products(db, category_id=category_id, status_filter=status, skip=skip, limit=limit)

@router.get("/products/my", response_model=List[schemas.ProductResponse])
def list_my_products(
    skip: int = 0, limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.list_my_products(db, seller_id=current_user.id, skip=skip, limit=limit)

@router.get("/products/{product_id}", response_model=schemas.ProductResponse)
def get_product(
    product_id: int,
    db: Session = Depends(get_db)
):
    return services.get_product(db, product_id)

@router.put("/products/{product_id}", response_model=schemas.ProductResponse)
def update_product(
    product_id: int,
    data: schemas.ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.update_product(db, product_id, data, seller_id=current_user.id)

@router.delete("/products/{product_id}")
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    services.delete_product(db, product_id, seller_id=current_user.id)
    return {"message": "Product deactivated successfully"}

@router.post("/products/{product_id}/image", response_model=schemas.ProductImageResponse)
def upload_product_image(
    product_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.upload_product_image(db, product_id, file.file, seller_id=current_user.id)


# ── Shopping Cart ─────────────────────────────────────────────────────────────

@router.get("/cart", response_model=schemas.CartResponse)
def get_cart(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.get_cart(db, user_id=current_user.id)

@router.post("/cart/add", response_model=schemas.CartResponse)
def add_item_to_cart(
    data: schemas.CartItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.add_item_to_cart(db, user_id=current_user.id, data=data)

@router.put("/cart/items/{cart_item_id}", response_model=schemas.CartResponse)
def update_cart_item(
    cart_item_id: int,
    data: schemas.CartItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.update_cart_item(db, user_id=current_user.id, cart_item_id=cart_item_id, data=data)

@router.delete("/cart/items/{cart_item_id}", response_model=schemas.CartResponse)
def remove_cart_item(
    cart_item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.remove_cart_item(db, user_id=current_user.id, cart_item_id=cart_item_id)

@router.delete("/cart/clear")
def clear_cart(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    services.clear_cart(db, user_id=current_user.id)
    return {"message": "Cart cleared successfully"}


# ── Delivery Addresses ────────────────────────────────────────────────────────

@router.post("/addresses", response_model=schemas.DeliveryAddressResponse)
def create_address(
    data: schemas.DeliveryAddressCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.create_address(db, user_id=current_user.id, data=data)

@router.get("/addresses", response_model=List[schemas.DeliveryAddressResponse])
def list_addresses(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.list_addresses(db, user_id=current_user.id)

@router.put("/addresses/{address_id}", response_model=schemas.DeliveryAddressResponse)
def update_address(
    address_id: int,
    data: schemas.DeliveryAddressUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.update_address(db, user_id=current_user.id, address_id=address_id, data=data)

@router.delete("/addresses/{address_id}")
def delete_address(
    address_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    services.delete_address(db, user_id=current_user.id, address_id=address_id)
    return {"message": "Address deleted successfully"}


# ── Orders ────────────────────────────────────────────────────────────────────

@router.post("/orders/checkout", response_model=List[schemas.OrderResponse])
def checkout_order(
    data: schemas.CheckoutRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.checkout_order(db, user_id=current_user.id, data=data)

@router.get("/orders/my", response_model=List[schemas.OrderResponse])
def list_my_orders(
    skip: int = 0, limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.list_my_orders(db, user_id=current_user.id, skip=skip, limit=limit)

@router.get("/orders/received", response_model=List[schemas.OrderResponse])
def list_received_orders(
    skip: int = 0, limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.list_received_orders(db, seller_id=current_user.id, skip=skip, limit=limit)

@router.get("/orders/{order_id}", response_model=schemas.OrderResponse)
def get_order_details(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.get_order_details(db, order_id=order_id, current_user_id=current_user.id)

@router.put("/orders/{order_id}/status", response_model=schemas.OrderResponse)
def update_order_status(
    order_id: int,
    data: schemas.OrderStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return services.update_order_status(db, order_id=order_id, data=data, current_user_id=current_user.id)
