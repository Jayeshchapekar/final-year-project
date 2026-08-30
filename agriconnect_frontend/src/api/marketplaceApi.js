import axiosClient from './axiosClient';

export const marketplaceApi = {
  // ── Categories ──────────────────────────────────────────────────────────────
  getCategories: (params) => axiosClient.get('/api/v1/marketplace/categories', { params }),

  // ── Products ────────────────────────────────────────────────────────────────
  getProducts: (params) => axiosClient.get('/api/v1/marketplace/products', { params }),
  getProductById: (id) => axiosClient.get(`/api/v1/marketplace/products/${id}`),
  getMyProducts: (params) => axiosClient.get('/api/v1/marketplace/products/my', { params }),
  createProduct: (data) => axiosClient.post('/api/v1/marketplace/products', data),
  updateProduct: (id, data) => axiosClient.put(`/api/v1/marketplace/products/${id}`, data),
  deleteProduct: (id) => axiosClient.delete(`/api/v1/marketplace/products/${id}`),
  uploadProductImage: (id, formData) =>
    axiosClient.post(`/api/v1/marketplace/products/${id}/image`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  // ── Cart ────────────────────────────────────────────────────────────────────
  getCart: () => axiosClient.get('/api/v1/marketplace/cart'),
  addToCart: (data) => axiosClient.post('/api/v1/marketplace/cart/add', data),
  updateCartItem: (cartItemId, data) =>
    axiosClient.put(`/api/v1/marketplace/cart/items/${cartItemId}`, data),
  removeCartItem: (cartItemId) =>
    axiosClient.delete(`/api/v1/marketplace/cart/items/${cartItemId}`),
  clearCart: () => axiosClient.delete('/api/v1/marketplace/cart/clear'),

  // ── Delivery Addresses ──────────────────────────────────────────────────────
  getAddresses: () => axiosClient.get('/api/v1/marketplace/addresses'),
  createAddress: (data) => axiosClient.post('/api/v1/marketplace/addresses', data),
  updateAddress: (id, data) => axiosClient.put(`/api/v1/marketplace/addresses/${id}`, data),
  deleteAddress: (id) => axiosClient.delete(`/api/v1/marketplace/addresses/${id}`),

  // ── Orders ──────────────────────────────────────────────────────────────────
  checkout: (data) => axiosClient.post('/api/v1/marketplace/orders/checkout', data),
  getMyOrders: (params) => axiosClient.get('/api/v1/marketplace/orders/my', { params }),
  getReceivedOrders: (params) => axiosClient.get('/api/v1/marketplace/orders/received', { params }),
  getOrderById: (id) => axiosClient.get(`/api/v1/marketplace/orders/${id}`),
  updateOrderStatus: (id, data) =>
    axiosClient.put(`/api/v1/marketplace/orders/${id}/status`, data),
};
