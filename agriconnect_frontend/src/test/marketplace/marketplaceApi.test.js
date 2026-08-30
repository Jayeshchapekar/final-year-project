import { describe, it, expect, vi, beforeEach } from 'vitest';
import { marketplaceApi } from '../../api/marketplaceApi';

// Mock axiosClient — don't make real HTTP calls
vi.mock('../../api/axiosClient', () => ({
  default: {
    get:    vi.fn(),
    post:   vi.fn(),
    put:    vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request:  { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

describe('marketplaceApi — structure', () => {
  it('exports marketplaceApi object', () => {
    expect(marketplaceApi).toBeDefined();
    expect(typeof marketplaceApi).toBe('object');
  });

  // ── Categories ───────────────────────────────────────────────────────────────
  it('has getCategories function', () => { expect(typeof marketplaceApi.getCategories).toBe('function'); });

  // ── Products ─────────────────────────────────────────────────────────────────
  it('has getProducts function',       () => { expect(typeof marketplaceApi.getProducts).toBe('function'); });
  it('has getProductById function',    () => { expect(typeof marketplaceApi.getProductById).toBe('function'); });
  it('has getMyProducts function',     () => { expect(typeof marketplaceApi.getMyProducts).toBe('function'); });
  it('has createProduct function',     () => { expect(typeof marketplaceApi.createProduct).toBe('function'); });
  it('has updateProduct function',     () => { expect(typeof marketplaceApi.updateProduct).toBe('function'); });
  it('has deleteProduct function',     () => { expect(typeof marketplaceApi.deleteProduct).toBe('function'); });
  it('has uploadProductImage function',() => { expect(typeof marketplaceApi.uploadProductImage).toBe('function'); });

  // ── Cart ──────────────────────────────────────────────────────────────────────
  it('has getCart function',       () => { expect(typeof marketplaceApi.getCart).toBe('function'); });
  it('has addToCart function',     () => { expect(typeof marketplaceApi.addToCart).toBe('function'); });
  it('has updateCartItem function',() => { expect(typeof marketplaceApi.updateCartItem).toBe('function'); });
  it('has removeCartItem function',() => { expect(typeof marketplaceApi.removeCartItem).toBe('function'); });
  it('has clearCart function',     () => { expect(typeof marketplaceApi.clearCart).toBe('function'); });

  // ── Addresses ─────────────────────────────────────────────────────────────────
  it('has getAddresses function',   () => { expect(typeof marketplaceApi.getAddresses).toBe('function'); });
  it('has createAddress function',  () => { expect(typeof marketplaceApi.createAddress).toBe('function'); });
  it('has updateAddress function',  () => { expect(typeof marketplaceApi.updateAddress).toBe('function'); });
  it('has deleteAddress function',  () => { expect(typeof marketplaceApi.deleteAddress).toBe('function'); });

  // ── Orders ────────────────────────────────────────────────────────────────────
  it('has checkout function',           () => { expect(typeof marketplaceApi.checkout).toBe('function'); });
  it('has getMyOrders function',        () => { expect(typeof marketplaceApi.getMyOrders).toBe('function'); });
  it('has getReceivedOrders function',  () => { expect(typeof marketplaceApi.getReceivedOrders).toBe('function'); });
  it('has getOrderById function',       () => { expect(typeof marketplaceApi.getOrderById).toBe('function'); });
  it('has updateOrderStatus function',  () => { expect(typeof marketplaceApi.updateOrderStatus).toBe('function'); });
});

describe('marketplaceApi — calls correct endpoints', () => {
  let axiosClient;

  beforeEach(async () => {
    const mod = await import('../../api/axiosClient');
    axiosClient = mod.default;
    vi.clearAllMocks();
    axiosClient.get.mockResolvedValue([]);
    axiosClient.post.mockResolvedValue({});
    axiosClient.put.mockResolvedValue({});
    axiosClient.delete.mockResolvedValue({});
  });

  it('getCategories calls /api/v1/marketplace/categories', async () => {
    await marketplaceApi.getCategories({ limit: 10 });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/marketplace/categories', expect.any(Object));
  });

  it('getProducts calls /api/v1/marketplace/products', async () => {
    await marketplaceApi.getProducts({ status: 'AVAILABLE' });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/marketplace/products', expect.any(Object));
  });

  it('getProductById calls /api/v1/marketplace/products/42', async () => {
    await marketplaceApi.getProductById(42);
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/marketplace/products/42');
  });

  it('getCart calls /api/v1/marketplace/cart', async () => {
    await marketplaceApi.getCart();
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/marketplace/cart');
  });

  it('addToCart calls /api/v1/marketplace/cart/add with body', async () => {
    await marketplaceApi.addToCart({ product_id: 7, quantity: 2 });
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/marketplace/cart/add', { product_id: 7, quantity: 2 });
  });

  it('removeCartItem calls /api/v1/marketplace/cart/items/3', async () => {
    await marketplaceApi.removeCartItem(3);
    expect(axiosClient.delete).toHaveBeenCalledWith('/api/v1/marketplace/cart/items/3');
  });

  it('checkout calls /api/v1/marketplace/orders/checkout', async () => {
    await marketplaceApi.checkout({ address_id: 1, payment_method: 'COD' });
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/marketplace/orders/checkout', { address_id: 1, payment_method: 'COD' });
  });

  it('getMyOrders calls /api/v1/marketplace/orders/my', async () => {
    await marketplaceApi.getMyOrders({ limit: 50 });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/marketplace/orders/my', expect.any(Object));
  });

  it('updateOrderStatus calls /api/v1/marketplace/orders/5/status', async () => {
    await marketplaceApi.updateOrderStatus(5, { order_status: 'CANCELLED' });
    expect(axiosClient.put).toHaveBeenCalledWith('/api/v1/marketplace/orders/5/status', { order_status: 'CANCELLED' });
  });
});
