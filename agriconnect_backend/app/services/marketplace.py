from typing import List, Optional, Dict
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models import models
from app.schemas import marketplace as schemas
from app.utils.cloudinary_upload import upload_image
from app.reviews.service import create_notification
from app.utils.helpers import generate_code


# ── Categories ────────────────────────────────────────────────────────────────

def create_category(db: Session, data: schemas.ProductCategoryCreate) -> models.ProductCategory:
    existing = db.query(models.ProductCategory).filter(
        models.ProductCategory.category_name == data.category_name
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Category name already exists")

    category = models.ProductCategory(**data.model_dump())
    db.add(category)
    db.commit()
    db.refresh(category)
    return category

def get_categories(db: Session, skip: int = 0, limit: int = 100) -> List[models.ProductCategory]:
    return db.query(models.ProductCategory).offset(skip).limit(limit).all()


# ── Products ──────────────────────────────────────────────────────────────────

def create_product(db: Session, data: schemas.ProductCreate, seller_id: str) -> models.Product:
    cat = db.query(models.ProductCategory).filter(
        models.ProductCategory.category_id == data.category_id
    ).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Product category not found")

    while True:
        code = generate_code("PRD", 6)
        if not db.query(models.Product).filter(models.Product.product_code == code).first():
            break

    product = models.Product(
        product_code=code,
        seller_id=seller_id,
        **data.model_dump()
    )
    db.add(product)
    db.commit()
    db.refresh(product)
    return product

def list_products(
    db: Session,
    category_id: Optional[int] = None,
    status_filter: Optional[str] = "AVAILABLE",
    skip: int = 0, limit: int = 100
) -> List[models.Product]:
    query = db.query(models.Product)
    if category_id:
        query = query.filter(models.Product.category_id == category_id)
    if status_filter:
        query = query.filter(models.Product.product_status == status_filter)
    return query.offset(skip).limit(limit).all()

def list_my_products(db: Session, seller_id: str, skip: int = 0, limit: int = 100) -> List[models.Product]:
    return db.query(models.Product).filter(
        models.Product.seller_id == seller_id
    ).offset(skip).limit(limit).all()

def get_product(db: Session, product_id: int) -> models.Product:
    product = db.query(models.Product).filter(models.Product.product_id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

def update_product(db: Session, product_id: int, data: schemas.ProductUpdate, seller_id: str) -> models.Product:
    product = get_product(db, product_id)
    if product.seller_id != seller_id:
        raise HTTPException(status_code=403, detail="Not authorized to modify this product")

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(product, field, value)

    db.commit()
    db.refresh(product)
    return product

def delete_product(db: Session, product_id: int, seller_id: str) -> None:
    product = get_product(db, product_id)
    if product.seller_id != seller_id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this product")

    product.product_status = "INACTIVE"
    db.commit()

def upload_product_image(db: Session, product_id: int, file_data, seller_id: str) -> models.ProductImage:
    product = get_product(db, product_id)
    if product.seller_id != seller_id:
        raise HTTPException(status_code=403, detail="Not authorized to upload images for this product")

    url = upload_image(file_data, folder=f"agriconnect/products/{product.product_code}")

    existing_count = db.query(models.ProductImage).filter(models.ProductImage.product_id == product_id).count()
    is_primary = (existing_count == 0)

    image_record = models.ProductImage(
        product_id=product_id,
        image_url=url,
        is_primary=is_primary,
        display_order=existing_count + 1
    )
    db.add(image_record)
    db.commit()
    db.refresh(image_record)
    return image_record


# ── Shopping Cart ─────────────────────────────────────────────────────────────

def get_or_create_cart(db: Session, user_id: str) -> models.Cart:
    cart = db.query(models.Cart).filter(models.Cart.user_id == user_id).first()
    if not cart:
        cart = models.Cart(user_id=user_id)
        db.add(cart)
        db.commit()
        db.refresh(cart)
    return cart

def get_cart_response(db: Session, cart: models.Cart) -> schemas.CartResponse:
    items = db.query(models.CartItem).filter(models.CartItem.cart_id == cart.cart_id).all()
    total_amount = sum(float(item.total_price) for item in items)
    
    return schemas.CartResponse(
        cart_id=cart.cart_id,
        user_id=cart.user_id,
        items=items,
        total_cart_amount=total_amount,
        created_at=cart.created_at,
        updated_at=cart.updated_at
    )

def get_cart(db: Session, user_id: str) -> schemas.CartResponse:
    cart = get_or_create_cart(db, user_id)
    return get_cart_response(db, cart)

def add_item_to_cart(db: Session, user_id: str, data: schemas.CartItemCreate) -> schemas.CartResponse:
    cart = get_or_create_cart(db, user_id)
    product = db.query(models.Product).filter(models.Product.product_id == data.product_id).first()
    
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    if product.product_status != "AVAILABLE":
        raise HTTPException(status_code=400, detail="Product is not currently available for purchase")
    if product.stock_quantity < data.quantity:
        raise HTTPException(status_code=400, detail=f"Insufficient stock available. Only {product.stock_quantity} remaining.")

    existing_item = db.query(models.CartItem).filter(
        models.CartItem.cart_id == cart.cart_id,
        models.CartItem.product_id == data.product_id
    ).first()

    if existing_item:
        new_qty = existing_item.quantity + data.quantity
        if product.stock_quantity < new_qty:
            raise HTTPException(status_code=400, detail=f"Cannot add {data.quantity} more. Total in cart would exceed stock ({product.stock_quantity}).")
        existing_item.quantity = new_qty
        existing_item.total_price = float(existing_item.unit_price) * new_qty
    else:
        unit_price = float(product.price)
        total_price = unit_price * data.quantity
        new_item = models.CartItem(
            cart_id=cart.cart_id,
            product_id=data.product_id,
            quantity=data.quantity,
            unit_price=unit_price,
            total_price=total_price
        )
        db.add(new_item)

    db.commit()
    db.refresh(cart)
    return get_cart_response(db, cart)

def update_cart_item(db: Session, user_id: str, cart_item_id: int, data: schemas.CartItemUpdate) -> schemas.CartResponse:
    cart = get_or_create_cart(db, user_id)
    item = db.query(models.CartItem).filter(
        models.CartItem.cart_item_id == cart_item_id,
        models.CartItem.cart_id == cart.cart_id
    ).first()

    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    product = db.query(models.Product).filter(models.Product.product_id == item.product_id).first()
    if product.stock_quantity < data.quantity:
        raise HTTPException(status_code=400, detail=f"Insufficient stock. Only {product.stock_quantity} available.")

    item.quantity = data.quantity
    item.total_price = float(item.unit_price) * data.quantity
    db.commit()
    db.refresh(cart)
    return get_cart_response(db, cart)

def remove_cart_item(db: Session, user_id: str, cart_item_id: int) -> schemas.CartResponse:
    cart = get_or_create_cart(db, user_id)
    item = db.query(models.CartItem).filter(
        models.CartItem.cart_item_id == cart_item_id,
        models.CartItem.cart_id == cart.cart_id
    ).first()

    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    db.delete(item)
    db.commit()
    db.refresh(cart)
    return get_cart_response(db, cart)

def clear_cart(db: Session, user_id: str) -> None:
    cart = db.query(models.Cart).filter(models.Cart.user_id == user_id).first()
    if cart:
        db.query(models.CartItem).filter(models.CartItem.cart_id == cart.cart_id).delete()
        db.commit()


# ── Delivery Addresses ────────────────────────────────────────────────────────

def create_address(db: Session, user_id: str, data: schemas.DeliveryAddressCreate) -> models.DeliveryAddress:
    if data.is_default:
        db.query(models.DeliveryAddress).filter(
            models.DeliveryAddress.user_id == user_id,
            models.DeliveryAddress.is_default == True
        ).update({"is_default": False})

    address = models.DeliveryAddress(user_id=user_id, **data.model_dump())
    db.add(address)
    db.commit()
    db.refresh(address)
    return address

def list_addresses(db: Session, user_id: str) -> List[models.DeliveryAddress]:
    return db.query(models.DeliveryAddress).filter(models.DeliveryAddress.user_id == user_id).all()

def update_address(db: Session, user_id: str, address_id: int, data: schemas.DeliveryAddressUpdate) -> models.DeliveryAddress:
    address = db.query(models.DeliveryAddress).filter(
        models.DeliveryAddress.address_id == address_id,
        models.DeliveryAddress.user_id == user_id
    ).first()
    if not address:
        raise HTTPException(status_code=404, detail="Address not found")

    if data.is_default:
        db.query(models.DeliveryAddress).filter(
            models.DeliveryAddress.user_id == user_id,
            models.DeliveryAddress.is_default == True
        ).update({"is_default": False})

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(address, field, value)

    db.commit()
    db.refresh(address)
    return address

def delete_address(db: Session, user_id: str, address_id: int) -> None:
    address = db.query(models.DeliveryAddress).filter(
        models.DeliveryAddress.address_id == address_id,
        models.DeliveryAddress.user_id == user_id
    ).first()
    if not address:
        raise HTTPException(status_code=404, detail="Address not found")

    db.delete(address)
    db.commit()


# ── Checkout & Orders ─────────────────────────────────────────────────────────

def checkout_order(db: Session, user_id: str, data: schemas.CheckoutRequest) -> List[models.Order]:
    address = db.query(models.DeliveryAddress).filter(
        models.DeliveryAddress.address_id == data.address_id,
        models.DeliveryAddress.user_id == user_id
    ).first()
    if not address:
        raise HTTPException(status_code=404, detail="Delivery address not found or does not belong to you")

    cart = db.query(models.Cart).filter(models.Cart.user_id == user_id).first()
    if not cart:
        raise HTTPException(status_code=400, detail="Your cart is empty")

    cart_items = db.query(models.CartItem).filter(models.CartItem.cart_id == cart.cart_id).all()
    if not cart_items:
        raise HTTPException(status_code=400, detail="Your cart is empty")

    try:
        # SEC-05: Acquire row-level locks on all products being purchased (FOR UPDATE)
        product_ids = sorted(list({item.product_id for item in cart_items}))
        locked_products_list = (
            db.query(models.Product)
            .filter(models.Product.product_id.in_(product_ids))
            .with_for_update()
            .all()
        )
        locked_products: Dict[int, models.Product] = {p.product_id: p for p in locked_products_list}

        items_by_seller: Dict[str, List[models.CartItem]] = {}
        for item in cart_items:
            product = locked_products.get(item.product_id)
            if not product or product.product_status != "AVAILABLE":
                raise HTTPException(status_code=400, detail=f"Product {item.product_id} is no longer available")
            if product.stock_quantity < item.quantity:
                raise HTTPException(status_code=400, detail=f"Insufficient stock for {product.product_name}. Available: {product.stock_quantity}")

            # VULN-06 Fix: Re-validate price from the live locked product record.
            # Cart unit_price was snapshotted at add-time; it may be stale if the
            # seller updated the price between cart-addition and checkout.
            current_price = float(product.price)
            if float(item.unit_price) != current_price:
                item.unit_price = current_price
                item.total_price = current_price * item.quantity

            seller_id = product.seller_id
            if seller_id not in items_by_seller:
                items_by_seller[seller_id] = []
            items_by_seller[seller_id].append(item)

        created_orders: List[models.Order] = []

        for seller_id, items in items_by_seller.items():
            while True:
                code = generate_code("ORD", 6)
                if not db.query(models.Order).filter(models.Order.order_code == code).first():
                    break

            total_amount = sum(float(item.total_price) for item in items)
            order = models.Order(
                order_code=code,
                buyer_id=user_id,
                seller_id=seller_id,
                address_id=data.address_id,
                total_amount=total_amount,
                payment_method=data.payment_method,
                payment_status="PENDING",
                order_status="PENDING"
            )
            db.add(order)
            db.flush()

            for item in items:
                product = locked_products[item.product_id]
                order_item = models.OrderItem(
                    order_id=order.order_id,
                    product_id=product.product_id,
                    product_code=product.product_code,
                    product_name=product.product_name,
                    brand_name=product.brand_name,
                    unit=product.unit,
                    unit_price=float(item.unit_price),
                    quantity=item.quantity,
                    discount_amount=0,
                    total_price=float(item.total_price)
                )
                db.add(order_item)

                product.stock_quantity -= item.quantity
                if product.stock_quantity == 0:
                    product.product_status = "OUT_OF_STOCK"

            created_orders.append(order)

        db.query(models.CartItem).filter(models.CartItem.cart_id == cart.cart_id).delete()
        db.commit()

        for o in created_orders:
            db.refresh(o)

    except Exception:
        db.rollback()
        raise

    # Notify buyer + sellers about new orders
    try:
        order_codes = ", ".join(o.order_code for o in created_orders)
        create_notification(
            db,
            user_id=user_id,
            title="Order Placed Successfully 🎉",
            message=f"Your order(s) {order_codes} have been placed. Track them in My Orders.",
            reference_type="ORDER",
            reference_id=created_orders[0].order_id if created_orders else None,
            notification_type="SUCCESS",
            priority="HIGH",
            action_url="/my-orders",
        )
        for o in created_orders:
            create_notification(
                db,
                user_id=o.seller_id,
                title="New Order Received 📦",
                message=f"You have a new order {o.order_code} worth ₹{float(o.total_amount):.2f}. Review and confirm it.",
                reference_type="ORDER",
                reference_id=o.order_id,
                notification_type="INFO",
                priority="HIGH",
                action_url="/seller/orders",
            )
    except Exception:
        pass

    return created_orders


def list_my_orders(db: Session, user_id: str, skip: int = 0, limit: int = 100) -> List[models.Order]:
    return db.query(models.Order).filter(models.Order.buyer_id == user_id).order_by(models.Order.ordered_at.desc()).offset(skip).limit(limit).all()

def list_received_orders(db: Session, seller_id: str, skip: int = 0, limit: int = 100) -> List[models.Order]:
    return db.query(models.Order).filter(models.Order.seller_id == seller_id).order_by(models.Order.ordered_at.desc()).offset(skip).limit(limit).all()

def get_order_details(db: Session, order_id: int, current_user_id: str) -> models.Order:
    order = db.query(models.Order).filter(models.Order.order_id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.buyer_id != current_user_id and order.seller_id != current_user_id:
        raise HTTPException(status_code=403, detail="Not authorized to view this order")
    return order

def update_order_status(db: Session, order_id: int, data: schemas.OrderStatusUpdate, current_user_id: str) -> models.Order:
    order = get_order_details(db, order_id, current_user_id)

    is_seller = (order.seller_id == current_user_id)
    is_buyer = (order.buyer_id == current_user_id)

    if is_buyer and not is_seller:
        if data.order_status != "CANCELLED":
            raise HTTPException(status_code=403, detail="Buyers can only cancel their orders")
        if order.order_status not in ["PENDING", "CONFIRMED"]:
            raise HTTPException(status_code=400, detail="Cannot cancel order once shipped or delivered")

    if data.order_status == "CANCELLED" and order.order_status != "CANCELLED":
        items = db.query(models.OrderItem).filter(models.OrderItem.order_id == order.order_id).all()
        if items:
            product_ids = [item.product_id for item in items]
            products = {
                p.product_id: p
                for p in db.query(models.Product).filter(models.Product.product_id.in_(product_ids)).all()
            }
            for item in items:
                product = products.get(item.product_id)
                if product:
                    product.stock_quantity += item.quantity
                    if product.stock_quantity > 0 and product.product_status == "OUT_OF_STOCK":
                        product.product_status = "AVAILABLE"

    order.order_status = data.order_status

    # VULN-04 Fix: Prevent sellers (or buyers) from arbitrarily marking an order as PAID
    # via the status-update endpoint. Payment status is controlled exclusively by:
    #   1. The Razorpay payment verification callback (verify_razorpay_signature).
    #   2. Automatic gateway-driven transitions coded below (e.g. COD → PAID on delivery).
    #   3. Admin users who may override it for dispute resolution.
    if data.payment_status:
        # Check if caller is admin
        from app.models.models import UserRole, Role
        is_admin = db.query(UserRole).join(Role, UserRole.role_id == Role.id).filter(
            UserRole.user_id == current_user_id,
            Role.role_code == "ADMIN",
        ).first() is not None
        if is_admin:
            order.payment_status = data.payment_status
        # else: silently ignore non-admin payment_status overrides
    elif data.order_status == "DELIVERED" and order.payment_method == "COD":
        order.payment_status = "PAID"
    elif data.order_status == "CANCELLED" and order.payment_status == "PAID":
        order.payment_status = "REFUNDED"


    db.commit()
    db.refresh(order)

    # Notify buyer about order status change
    _ORDER_NOTIF = {
        "CONFIRMED":  ("Order Confirmed ✅", "Your order has been confirmed by the seller and is being prepared.", "SUCCESS", "HIGH"),
        "SHIPPED":    ("Order Shipped 🚚", "Your order is on its way! Track it in My Orders.", "INFO", "HIGH"),
        "DELIVERED":  ("Order Delivered 🎉", "Your order has been delivered. Please review your purchase!", "SUCCESS", "MEDIUM"),
        "CANCELLED":  ("Order Cancelled", "Your order has been cancelled.", "WARNING", "MEDIUM"),
    }
    notif_info = _ORDER_NOTIF.get(data.order_status)
    if notif_info:
        title, message, notif_type, priority = notif_info
        try:
            create_notification(
                db,
                user_id=order.buyer_id,
                title=title,
                message=message,
                reference_type="ORDER",
                reference_id=order.order_id,
                notification_type=notif_type,
                priority=priority,
                action_url="/my-orders",
            )
        except Exception:
            pass

    return order
