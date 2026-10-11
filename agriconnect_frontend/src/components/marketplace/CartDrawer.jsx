import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCartStore } from '../../context/useCartStore';
import { useAuthStore } from '../../context/useAuthStore';
import { formatCurrency } from '../../utils/formatters';
import {
  X, ShoppingCart, Minus, Plus, Trash2, ArrowRight,
  ShoppingBag, Loader2, Package
} from 'lucide-react';

// ── Cart Item Row ─────────────────────────────────────────────────────────────
const CartItemRow = React.memo(function CartItemRow({ item }) {
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const [updating, setUpdating] = React.useState(false);

  const handleQty = async (newQty) => {
    if (newQty < 1) return;
    setUpdating(true);
    await updateQuantity(item.cart_item_id, newQty);
    setUpdating(false);
  };

  const primaryImage = item.product?.images?.find(i => i.is_primary) || item.product?.images?.[0];

  return (
    <div className="flex items-start gap-3 py-4 border-b border-sand-light last:border-0">
      {/* Image */}
      <div className="w-14 h-14 rounded-xl overflow-hidden bg-ivory-100 border border-sand shrink-0">
        {primaryImage?.image_url ? (
          <img
            src={primaryImage.image_url}
            alt={item.product?.product_name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-6 h-6 text-forest-200" />
          </div>
        )}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-charcoal-900 truncate leading-snug">{item.product?.product_name || 'Product'}</p>
        <p className="text-[10px] text-forest-700 font-semibold">{item.product?.brand_name || ''}</p>
        <p className="text-[10px] text-charcoal-400 mt-0.5">{formatCurrency(item.unit_price)} per {item.product?.unit}</p>

        {/* Qty controls */}
        <div className="flex items-center gap-2 mt-2">
          <div className="flex items-center border border-sand rounded-lg overflow-hidden">
            <button
              onClick={() => handleQty(item.quantity - 1)}
              disabled={updating || item.quantity <= 1}
              className="w-6 h-6 flex items-center justify-center hover:bg-ivory-100 text-charcoal-500 disabled:opacity-30 transition-colors"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="w-6 text-center text-xs font-bold text-charcoal-800">
              {updating ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : item.quantity}
            </span>
            <button
              onClick={() => handleQty(item.quantity + 1)}
              disabled={updating}
              className="w-6 h-6 flex items-center justify-center hover:bg-ivory-100 text-charcoal-500 disabled:opacity-30 transition-colors"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
          <p className="text-xs font-bold text-charcoal-900">{formatCurrency(item.total_price)}</p>
        </div>
      </div>

      {/* Remove */}
      <button
        onClick={() => removeItem(item.cart_item_id)}
        className="p-1.5 text-charcoal-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
});

// ── Cart Drawer ───────────────────────────────────────────────────────────────
function CartDrawerComponent() {
  const cart = useCartStore((s) => s.cart);
  const isOpen = useCartStore((s) => s.isOpen);
  const closeCart = useCartStore((s) => s.closeCart);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const clearCart = useCartStore((s) => s.clearCart);
  const isLoading = useCartStore((s) => s.isLoading);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen && isAuthenticated) fetchCart();
  }, [isOpen, isAuthenticated]);

  const items = cart?.items || [];
  const total = cart?.total_cart_amount ?? 0;

  const handleCheckout = () => {
    closeCart();
    navigate('/checkout');
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
        onClick={closeCart}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full max-w-sm bg-white z-50 shadow-2xl flex flex-col animate-[slideInRight_0.25s_ease-out]"
        style={{ animation: 'slideInRight 0.25s ease-out' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-sand-light">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-forest-700" />
            <h2 className="text-base font-bold text-charcoal-900">My Cart</h2>
            {items.length > 0 && (
              <span className="px-2 py-0.5 bg-forest-100 text-forest-800 text-xs font-bold rounded-full">
                {items.length}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                onClick={clearCart}
                className="text-xs text-red-400 hover:text-red-600 font-semibold transition-colors"
              >
                Clear all
              </button>
            )}
            <button onClick={closeCart} className="p-2 rounded-xl hover:bg-ivory-100 text-charcoal-400 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 text-forest-700 animate-spin" />
            </div>
          ) : !isAuthenticated ? (
            <div className="text-center py-16">
              <ShoppingCart className="w-12 h-12 text-slate-200 mx-auto mb-3" />
              <p className="text-sm font-bold text-charcoal-600">Sign in to see your cart</p>
              <Link
                to="/login"
                onClick={closeCart}
                className="inline-flex items-center gap-2 mt-4 px-5 py-2.5 bg-forest-800 text-white text-xs font-bold rounded-xl hover:bg-forest-800 transition-all"
              >
                Sign In
              </Link>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-16">
              <ShoppingBag className="w-14 h-14 text-slate-200 mx-auto mb-4" />
              <p className="text-sm font-bold text-charcoal-600">Your cart is empty</p>
              <p className="text-xs text-charcoal-400 mt-1">Add some products to get started!</p>
              <button
                onClick={closeCart}
                className="inline-flex items-center gap-2 mt-4 px-5 py-2.5 bg-forest-800 text-white text-xs font-bold rounded-xl hover:bg-forest-800 transition-all"
              >
                <ShoppingBag className="w-3.5 h-3.5" /> Browse Marketplace
              </button>
            </div>
          ) : (
            <div>
              {items.map(item => (
                <CartItemRow key={item.cart_item_id} item={item} />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-sand-light px-5 py-4 space-y-3 bg-white">
            <div className="flex items-center justify-between">
              <p className="text-sm text-charcoal-600 font-semibold">Subtotal ({items.length} items)</p>
              <p className="text-xl font-bold text-charcoal-900">{formatCurrency(total)}</p>
            </div>
            <p className="text-[10px] text-charcoal-400">Taxes and delivery calculated at checkout.</p>
            <button
              onClick={handleCheckout}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-forest-800 hover:bg-forest-700 text-white font-bold rounded-card shadow-sm transition-all hover:scale-[1.01]"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={closeCart}
              className="w-full py-2 text-xs text-charcoal-500 hover:text-charcoal-700 font-semibold transition-colors"
            >
              Continue Shopping
            </button>
          </div>
        )}
      </div>

      {/* Slide-in keyframe */}
      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to   { transform: translateX(0);    opacity: 1; }
        }
      `}</style>
    </>
  );
}

const CartDrawer = React.memo(CartDrawerComponent);
export default CartDrawer;
