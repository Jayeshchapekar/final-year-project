import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import React from 'react';
import { useAuthStore } from '../../context/useAuthStore';
import { useCartStore } from '../../context/useCartStore';

// Mock marketplaceApi
vi.mock('../../api/marketplaceApi', () => ({
  marketplaceApi: {
    getCategories:      vi.fn().mockResolvedValue([{ category_id: 1, category_name: 'Seeds', is_active: true }]),
    getProducts:        vi.fn().mockResolvedValue([
      { product_id: 1, product_name: 'Hybrid Seeds', brand_name: 'Mahyco', price: 250, unit: 'KG', stock_quantity: 50, product_status: 'AVAILABLE', category: { category_name: 'Seeds' }, images: [] },
      { product_id: 2, product_name: 'NPK Fertilizer', brand_name: 'IFFCO', price: 800, unit: 'BAG', stock_quantity: 0, product_status: 'OUT_OF_STOCK', category: { category_name: 'Fertilizers' }, images: [] },
    ]),
    getProductById:     vi.fn().mockResolvedValue({ product_id: 1, product_name: 'Hybrid Seeds', price: 250, unit: 'KG', stock_quantity: 50, product_status: 'AVAILABLE', images: [], description: 'Great seeds', delivery_type: 'SELLER', product_code: 'PRD001' }),
    getMyOrders:        vi.fn().mockResolvedValue([]),
    getCart:            vi.fn().mockResolvedValue({ cart_id: 1, items: [], total_cart_amount: 0 }),
    addToCart:          vi.fn().mockResolvedValue({ cart_id: 1, items: [{ cart_item_id: 1, quantity: 1 }], total_cart_amount: 250 }),
    removeCartItem:     vi.fn().mockResolvedValue({ cart_id: 1, items: [], total_cart_amount: 0 }),
    updateCartItem:     vi.fn().mockResolvedValue({ cart_id: 1, items: [], total_cart_amount: 0 }),
    clearCart:          vi.fn().mockResolvedValue({}),
    getAddresses:       vi.fn().mockResolvedValue([]),
    checkout:           vi.fn().mockResolvedValue([{}]),
  },
}));

// Mock react-hot-toast
vi.mock('react-hot-toast', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
  Toaster: () => null,
  default: { success: vi.fn(), error: vi.fn() },
}));

function withRouter(ui, route = '/') {
  return render(<MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>);
}

// Helper for pages that need URL params
function withParams(Component, route, path) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path={path} element={<Component />} />
      </Routes>
    </MemoryRouter>
  );
}

function setAuthUser() {
  useAuthStore.setState({
    user: { first_name: 'Test', roles: [{ role_code: 'FARMER' }] },
    token: 'tok', isAuthenticated: true, isLoading: false,
  });
}

// ── MarketplacePage ───────────────────────────────────────────────────────────
describe('MarketplacePage', () => {
  beforeEach(() => { localStorage.clear(); useAuthStore.setState({ user: null, token: null, isAuthenticated: false, isLoading: false }); vi.clearAllMocks(); });

  it('renders page heading', async () => {
    const { default: MarketplacePage } = await import('../../pages/marketplace/MarketplacePage');
    withRouter(<MarketplacePage />);
    expect(screen.getByRole('heading', { name: /Buy Seeds/i })).toBeInTheDocument();
  });

  it('shows search input', async () => {
    const { default: MarketplacePage } = await import('../../pages/marketplace/MarketplacePage');
    withRouter(<MarketplacePage />);
    expect(screen.getByPlaceholderText(/Search seeds/i)).toBeInTheDocument();
  });

  it('shows "In Stock Only" filter', async () => {
    const { default: MarketplacePage } = await import('../../pages/marketplace/MarketplacePage');
    withRouter(<MarketplacePage />);
    expect(screen.getByRole('button', { name: /In Stock Only/i })).toBeInTheDocument();
  });

  it('renders product cards from API after load', async () => {
    const { default: MarketplacePage } = await import('../../pages/marketplace/MarketplacePage');
    withRouter(<MarketplacePage />);
    await waitFor(() => {
      expect(screen.getByText('Hybrid Seeds')).toBeInTheDocument();
    });
  });

  it('renders "All Products" category pill', async () => {
    const { default: MarketplacePage } = await import('../../pages/marketplace/MarketplacePage');
    withRouter(<MarketplacePage />);
    expect(screen.getByRole('button', { name: /All Products/i })).toBeInTheDocument();
  });
});

// ── ProductDetailPage ──────────────────────────────────────────────────────────────
describe('ProductDetailPage', () => {
  beforeEach(() => { localStorage.clear(); setAuthUser(); vi.clearAllMocks(); });

  it('renders product name after load', async () => {
    const { default: ProductDetailPage } = await import('../../pages/marketplace/ProductDetailPage');
    withParams(ProductDetailPage, '/marketplace/1', '/marketplace/:id');
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Hybrid Seeds' })).toBeInTheDocument();
    });
  });

  it('shows Add to Cart button when in stock', async () => {
    const { default: ProductDetailPage } = await import('../../pages/marketplace/ProductDetailPage');
    withParams(ProductDetailPage, '/marketplace/1', '/marketplace/:id');
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Add to Cart/i })).toBeInTheDocument();
    });
  });

  it('shows quantity selector', async () => {
    const { default: ProductDetailPage } = await import('../../pages/marketplace/ProductDetailPage');
    withParams(ProductDetailPage, '/marketplace/1', '/marketplace/:id');
    await waitFor(() => {
      expect(screen.getByText('Quantity')).toBeInTheDocument();
    });
  });

  it('shows trust badges', async () => {
    const { default: ProductDetailPage } = await import('../../pages/marketplace/ProductDetailPage');
    withParams(ProductDetailPage, '/marketplace/1', '/marketplace/:id');
    await waitFor(() => {
      expect(screen.getByText('Verified Seller')).toBeInTheDocument();
    });
  });
});

// ── CartDrawer ────────────────────────────────────────────────────────────────
describe('CartDrawer', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({ user: { first_name: 'T' }, token: 'tok', isAuthenticated: true, isLoading: false });
    useCartStore.setState({ cart: null, itemCount: 0, isOpen: false, isLoading: false, fetchCart: vi.fn() });
  });

  it('is NOT visible when isOpen=false', async () => {
    const { default: CartDrawer } = await import('../../components/marketplace/CartDrawer');
    withRouter(<CartDrawer />);
    expect(screen.queryByText('My Cart')).not.toBeInTheDocument();
  });

  it('shows "Your cart is empty" when open and cart is empty', async () => {
    const { default: CartDrawer } = await import('../../components/marketplace/CartDrawer');
    useCartStore.setState({ cart: { cart_id: 1, items: [], total_cart_amount: 0 }, itemCount: 0, isOpen: true, isLoading: false, fetchCart: vi.fn() });
    withRouter(<CartDrawer />);
    await waitFor(() => {
      expect(screen.getByText('Your cart is empty')).toBeInTheDocument();
    });
  });

  it('shows item when items exist in cart', async () => {
    const { default: CartDrawer } = await import('../../components/marketplace/CartDrawer');
    useCartStore.setState({
      cart: {
        cart_id: 1,
        items: [{ cart_item_id: 1, product_id: 1, quantity: 2, unit_price: 250, total_price: 500, product: { product_name: 'Seeds', brand_name: 'Mahyco', unit: 'KG', images: [] } }],
        total_cart_amount: 500,
      },
      itemCount: 1, isOpen: true, isLoading: false, fetchCart: vi.fn(),
    });
    withRouter(<CartDrawer />);
    await waitFor(() => {
      expect(screen.getByText('Seeds')).toBeInTheDocument();
    });
  });

  it('shows "Sign in to see your cart" when not authenticated', async () => {
    const { default: CartDrawer } = await import('../../components/marketplace/CartDrawer');
    useAuthStore.setState({ user: null, token: null, isAuthenticated: false, isLoading: false });
    useCartStore.setState({ isOpen: true, isLoading: false, cart: null, fetchCart: vi.fn() });
    withRouter(<CartDrawer />);
    expect(screen.getByText(/Sign in to see your cart/i)).toBeInTheDocument();
  });
});

// ── MyOrdersPage ──────────────────────────────────────────────────────────────
describe('MyOrdersPage', () => {
  beforeEach(() => { localStorage.clear(); setAuthUser(); vi.clearAllMocks(); });

  it('renders page heading', async () => {
    const { default: MyOrdersPage } = await import('../../pages/marketplace/MyOrdersPage');
    withRouter(<MyOrdersPage />);
    expect(screen.getByRole('heading', { name: /My Orders/i })).toBeInTheDocument();
  });

  it('shows empty state when no orders', async () => {
    const { default: MyOrdersPage } = await import('../../pages/marketplace/MyOrdersPage');
    withRouter(<MyOrdersPage />);
    await waitFor(() => {
      expect(screen.getByText(/No orders yet/i)).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('renders filter tabs', async () => {
    const { default: MyOrdersPage } = await import('../../pages/marketplace/MyOrdersPage');
    withRouter(<MyOrdersPage />);
    // Use container query — buttons contain a nested span with count badge
    const buttons = screen.getAllByRole('button');
    const labels = buttons.map(b => b.textContent);
    expect(labels.some(t => /All Orders/.test(t))).toBe(true);
    expect(labels.some(t => /Delivered/.test(t))).toBe(true);
  });

  it('shows Shop Now link to marketplace', async () => {
    const { default: MyOrdersPage } = await import('../../pages/marketplace/MyOrdersPage');
    withRouter(<MyOrdersPage />);
    await waitFor(() => {
      const shopLink = screen.getByRole('link', { name: /Shop Now/i });
      expect(shopLink).toHaveAttribute('href', '/marketplace');
    });
  });
});

// ── useCartStore ──────────────────────────────────────────────────────────────
describe('useCartStore', () => {
  beforeEach(() => {
    useCartStore.setState({ cart: null, itemCount: 0, isOpen: false, isLoading: false });
    vi.clearAllMocks();
  });

  it('starts with isOpen=false and itemCount=0', () => {
    const s = useCartStore.getState();
    expect(s.isOpen).toBe(false);
    expect(s.itemCount).toBe(0);
  });

  it('openCart sets isOpen to true', () => {
    useCartStore.getState().openCart();
    expect(useCartStore.getState().isOpen).toBe(true);
  });

  it('closeCart sets isOpen to false', () => {
    useCartStore.setState({ isOpen: true });
    useCartStore.getState().closeCart();
    expect(useCartStore.getState().isOpen).toBe(false);
  });

  it('resetCart clears cart, itemCount, and closes drawer', () => {
    useCartStore.setState({ cart: { items: [] }, itemCount: 3, isOpen: true });
    useCartStore.getState().resetCart();
    const s = useCartStore.getState();
    expect(s.cart).toBeNull();
    expect(s.itemCount).toBe(0);
    expect(s.isOpen).toBe(false);
  });

  it('toggleCart flips isOpen', () => {
    expect(useCartStore.getState().isOpen).toBe(false);
    useCartStore.getState().toggleCart();
    expect(useCartStore.getState().isOpen).toBe(true);
    useCartStore.getState().toggleCart();
    expect(useCartStore.getState().isOpen).toBe(false);
  });
});
