import { create } from 'zustand';
import { marketplaceApi } from '../api/marketplaceApi';
import { toast } from 'react-hot-toast';

/**
 * Global cart store — keeps cart in sync with the backend.
 * Exposes itemCount for the Navbar badge.
 */
export const useCartStore = create((set, get) => ({
  cart: null,          // CartResponse from backend
  itemCount: 0,
  isOpen: false,       // Cart drawer open/close
  isLoading: false,

  // ── Drawer toggle ───────────────────────────────────────────────────────────
  openCart:  () => set({ isOpen: true }),
  closeCart: () => set({ isOpen: false }),
  toggleCart: () => set(s => ({ isOpen: !s.isOpen })),

  // ── Fetch cart from API ─────────────────────────────────────────────────────
  fetchCart: async () => {
    set({ isLoading: true });
    try {
      const cart = await marketplaceApi.getCart();
      set({
        cart,
        itemCount: cart?.items?.length ?? 0,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  // ── Add item ────────────────────────────────────────────────────────────────
  addToCart: async (productId, quantity = 1) => {
    try {
      const cart = await marketplaceApi.addToCart({ product_id: productId, quantity });
      set({ cart, itemCount: cart?.items?.length ?? 0, isOpen: true });
      toast.success('Added to cart!');
    } catch {
      // handled by interceptor
    }
  },

  // ── Update quantity ─────────────────────────────────────────────────────────
  updateQuantity: async (cartItemId, quantity) => {
    try {
      const cart = await marketplaceApi.updateCartItem(cartItemId, { quantity });
      set({ cart, itemCount: cart?.items?.length ?? 0 });
    } catch {
      // handled by interceptor
    }
  },

  // ── Remove item ─────────────────────────────────────────────────────────────
  removeItem: async (cartItemId) => {
    try {
      const cart = await marketplaceApi.removeCartItem(cartItemId);
      set({ cart, itemCount: cart?.items?.length ?? 0 });
      toast.success('Item removed from cart');
    } catch {
      // handled by interceptor
    }
  },

  // ── Clear cart ──────────────────────────────────────────────────────────────
  clearCart: async () => {
    try {
      await marketplaceApi.clearCart();
      set({ cart: null, itemCount: 0 });
    } catch {
      // handled by interceptor
    }
  },

  // ── Reset locally (after logout or successful order) ───────────────────────
  resetCart: () => set({ cart: null, itemCount: 0, isOpen: false }),
}));
