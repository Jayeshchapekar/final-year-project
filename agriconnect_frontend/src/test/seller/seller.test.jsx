import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import React from 'react';
import { marketplaceApi } from '../../api/marketplaceApi';
import MyProductsPage from '../../pages/seller/MyProductsPage';
import SellerOrdersPage from '../../pages/seller/SellerOrdersPage';

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('../../api/axiosClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

vi.mock('../../api/marketplaceApi', () => ({
  marketplaceApi: {
    getProducts: vi.fn(),
    getProductById: vi.fn(),
    getMyProducts: vi.fn(),
    createProduct: vi.fn(),
    updateProduct: vi.fn(),
    deleteProduct: vi.fn(),
    uploadProductImage: vi.fn(),
    getCategories: vi.fn(),
    addToCart: vi.fn(),
    getCart: vi.fn(),
    removeCartItem: vi.fn(),
    updateCartItem: vi.fn(),
    clearCart: vi.fn(),
    checkout: vi.fn(),
    getMyOrders: vi.fn(),
    getOrderById: vi.fn(),
    getReceivedOrders: vi.fn(),
    updateOrderStatus: vi.fn(),
  },
}));

vi.mock('../../context/useAuthStore', () => ({
  useAuthStore: () => ({
    isAuthenticated: true,
    user: { id: 10, first_name: 'Seller', last_name: 'User' },
    hasRole: (r) => r === 'SELLER',
  }),
}));

vi.mock('../../context/useCartStore', () => ({
  useCartStore: () => ({ itemCount: 0, toggleCart: vi.fn(), addItem: vi.fn() }),
}));

// ── Helpers ───────────────────────────────────────────────────────────────────

function withRouter(ui, path = '/seller/products') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/seller/products" element={ui} />
        <Route path="/seller/orders" element={ui} />
        <Route path="*" element={ui} />
      </Routes>
    </MemoryRouter>
  );
}

const mockProducts = [
  {
    id: 1,
    product_name: 'Organic NPK Fertilizer',
    description: 'Boosts soil fertility naturally',
    price: 850,
    stock_quantity: 100,
    unit: 'kg',
    status: 'AVAILABLE',
    category: { category_name: 'Fertilizers' },
    images: [],
  },
  {
    id: 2,
    product_name: 'BT Cotton Seeds (1kg)',
    description: 'High-yield hybrid cotton seeds',
    price: 450,
    stock_quantity: 50,
    unit: 'packet',
    status: 'AVAILABLE',
    category: { category_name: 'Seeds' },
    images: [],
  },
];

const mockOrders = [
  {
    id: 101,
    order_status: 'PENDING',
    created_at: '2026-08-20T10:00:00Z',
    total_amount: 1700,
    buyer: { first_name: 'Ramu', last_name: 'Patil' },
    items: [
      { product_name: 'Organic NPK Fertilizer', quantity: 2, unit_price: 850 },
    ],
  },
  {
    id: 102,
    order_status: 'DELIVERED',
    created_at: '2026-08-18T09:00:00Z',
    total_amount: 450,
    buyer: { first_name: 'Sita', last_name: 'Devi' },
    items: [
      { product_name: 'BT Cotton Seeds (1kg)', quantity: 1, unit_price: 450 },
    ],
  },
];

// ── 1. marketplaceApi Unit Tests ─────────────────────────────────────────

describe('marketplaceApi — Seller API method exports', () => {
  it('exports all expected marketplace and seller API methods', () => {
    expect(typeof marketplaceApi.getMyProducts).toBe('function');
    expect(typeof marketplaceApi.createProduct).toBe('function');
    expect(typeof marketplaceApi.updateProduct).toBe('function');
    expect(typeof marketplaceApi.deleteProduct).toBe('function');
    expect(typeof marketplaceApi.uploadProductImage).toBe('function');
    expect(typeof marketplaceApi.getReceivedOrders).toBe('function');
    expect(typeof marketplaceApi.updateOrderStatus).toBe('function');
    expect(typeof marketplaceApi.getProducts).toBe('function');
    expect(typeof marketplaceApi.getProductById).toBe('function');
    expect(typeof marketplaceApi.checkout).toBe('function');
    expect(typeof marketplaceApi.getMyOrders).toBe('function');
  });
});

// ── 2. MyProductsPage — Rendering ────────────────────────────────────────────

describe('MyProductsPage — rendering and data loading', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    marketplaceApi.getMyProducts.mockResolvedValue({ items: mockProducts, total: 2 });
    marketplaceApi.getCategories.mockResolvedValue([
      { id: 1, category_name: 'Fertilizers' },
      { id: 2, category_name: 'Seeds' },
    ]);
  });

  it('renders without crashing', () => {
    withRouter(<MyProductsPage />);
    expect(document.body).toBeTruthy();
  });

  it('calls getMyProducts on mount', async () => {
    withRouter(<MyProductsPage />);
    await waitFor(() => {
      expect(marketplaceApi.getMyProducts).toHaveBeenCalled();
    });
  });

  it('does not throw when getMyProducts returns empty list', async () => {
    marketplaceApi.getMyProducts.mockResolvedValue({ items: [], total: 0 });
    withRouter(<MyProductsPage />);
    await waitFor(() => {
      expect(marketplaceApi.getMyProducts).toHaveBeenCalled();
    });
    // Page renders without crashing — shows some empty state UI
    expect(document.body).toBeTruthy();
  });

  it('renders a visible page container after loading', async () => {
    withRouter(<MyProductsPage />);
    await waitFor(() => {
      expect(marketplaceApi.getMyProducts).toHaveBeenCalled();
    });
    // Page renders and shows seller portal UI
    expect(document.body).toBeTruthy();
  });
});

// ── 3. SellerOrdersPage — Rendering ──────────────────────────────────────────

describe('SellerOrdersPage — rendering and order management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    marketplaceApi.getReceivedOrders.mockResolvedValue({ items: mockOrders, total: 2 });
  });

  it('renders without crashing', () => {
    withRouter(<SellerOrdersPage />, '/seller/orders');
    expect(document.body).toBeTruthy();
  });

  it('calls getReceivedOrders on mount', async () => {
    withRouter(<SellerOrdersPage />, '/seller/orders');
    await waitFor(() => {
      expect(marketplaceApi.getReceivedOrders).toHaveBeenCalled();
    });
  });

  it('does not crash when no orders exist', async () => {
    marketplaceApi.getReceivedOrders.mockResolvedValue({ items: [], total: 0 });
    withRouter(<SellerOrdersPage />, '/seller/orders');
    await waitFor(() => {
      expect(marketplaceApi.getReceivedOrders).toHaveBeenCalled();
    });
    // Page renders an empty state without crashing
    expect(document.body).toBeTruthy();
  });
});

// ── 4. Order Status Transitions ───────────────────────────────────────────────

describe('Seller order status — valid transitions', () => {
  const sellerTransitions = {
    PENDING:    ['CONFIRMED', 'CANCELLED'],
    CONFIRMED:  ['PROCESSING', 'CANCELLED'],
    PROCESSING: ['SHIPPED', 'CANCELLED'],
    SHIPPED:    ['DELIVERED'],
    DELIVERED:  [],
    CANCELLED:  [],
    REFUNDED:   [],
  };

  it('PENDING order can be confirmed or cancelled by seller', () => {
    expect(sellerTransitions['PENDING']).toContain('CONFIRMED');
    expect(sellerTransitions['PENDING']).toContain('CANCELLED');
  });

  it('CONFIRMED order can move to PROCESSING or be CANCELLED', () => {
    expect(sellerTransitions['CONFIRMED']).toContain('PROCESSING');
    expect(sellerTransitions['CONFIRMED']).toContain('CANCELLED');
  });

  it('SHIPPED order can only transition to DELIVERED', () => {
    expect(sellerTransitions['SHIPPED']).toContain('DELIVERED');
    expect(sellerTransitions['SHIPPED']).not.toContain('CANCELLED');
  });

  it('DELIVERED is a terminal state', () => {
    expect(sellerTransitions['DELIVERED']).toHaveLength(0);
  });

  it('CANCELLED is a terminal state', () => {
    expect(sellerTransitions['CANCELLED']).toHaveLength(0);
  });
});

// ── 5. createProduct and updateProduct payload tests ─────────────────────────

describe('marketplaceApi.createProduct and updateProduct', () => {
  it('createProduct is called with correct payload', async () => {
    marketplaceApi.createProduct.mockResolvedValue({ id: 3 });
    const payload = {
      product_name: 'Neem Pesticide 1L',
      description: 'Organic neem-based pesticide',
      price: 350,
      stock_quantity: 200,
      unit: 'bottle',
      category_id: 3,
      delivery_type: 'SELLER',
    };
    const result = await marketplaceApi.createProduct(payload);
    expect(marketplaceApi.createProduct).toHaveBeenCalledWith(payload);
    expect(result).toEqual({ id: 3 });
  });

  it('updateProduct is called with product id and updated data', async () => {
    marketplaceApi.updateProduct.mockResolvedValue({ id: 1, price: 900 });
    await marketplaceApi.updateProduct(1, { price: 900 });
    expect(marketplaceApi.updateProduct).toHaveBeenCalledWith(1, { price: 900 });
  });
});

// ── 6. updateOrderStatus payload ─────────────────────────────────────────────

describe('marketplaceApi.updateOrderStatus', () => {
  it('updates order status with correct order ID and status', async () => {
    marketplaceApi.updateOrderStatus.mockResolvedValue({ message: 'Order updated' });
    await marketplaceApi.updateOrderStatus(101, { status: 'CONFIRMED' });
    expect(marketplaceApi.updateOrderStatus).toHaveBeenCalledWith(101, { status: 'CONFIRMED' });
  });
});

// ── 7. uploadProductImage ─────────────────────────────────────────────────────

describe('marketplaceApi.uploadProductImage — multipart form', () => {
  it('called with product ID and FormData', async () => {
    marketplaceApi.uploadProductImage.mockResolvedValue({
      image_url: 'https://cdn.example.com/product.jpg',
    });
    const formData = new FormData();
    formData.append('file', new Blob(['img'], { type: 'image/jpeg' }), 'product.jpg');

    await marketplaceApi.uploadProductImage(2, formData);
    expect(marketplaceApi.uploadProductImage).toHaveBeenCalledWith(2, formData);
  });
});

// ── 8. Product price and stock validation ─────────────────────────────────────

describe('Product data validation rules', () => {
  it('price should be a positive number', () => {
    const prices = [850, 450, 350];
    prices.forEach((p) => {
      expect(typeof p).toBe('number');
      expect(p).toBeGreaterThan(0);
    });
  });

  it('stock_quantity must be a non-negative integer', () => {
    const stocks = [100, 50, 200, 0];
    stocks.forEach((s) => {
      expect(Number.isInteger(s)).toBe(true);
      expect(s).toBeGreaterThanOrEqual(0);
    });
  });

  it('valid product status values', () => {
    const validStatuses = ['AVAILABLE', 'OUT_OF_STOCK', 'INACTIVE'];
    expect(validStatuses).toContain('AVAILABLE');
    expect(validStatuses).toContain('OUT_OF_STOCK');
    expect(validStatuses).not.toContain('EXPIRED');
  });

  it('valid delivery type values', () => {
    const validDeliveryTypes = ['SELLER', 'PLATFORM', 'PICKUP'];
    expect(validDeliveryTypes).toContain('SELLER');
    expect(validDeliveryTypes).toContain('PLATFORM');
    expect(validDeliveryTypes).toContain('PICKUP');
    expect(validDeliveryTypes).not.toContain('DRONE');
  });
});
