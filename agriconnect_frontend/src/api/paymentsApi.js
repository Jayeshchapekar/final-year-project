import axiosClient from './axiosClient';

export const paymentsApi = {
  /**
   * Step 1: Create Razorpay order and initialize pending payment
   * @param {{
   *   payee_id: string,
   *   reference_type: 'EQUIPMENT_BOOKING' | 'MARKETPLACE_ORDER' | 'PRODUCT_ORDER' | 'CROP_TRANSACTION',
   *   reference_id: number,
   *   amount: number,
   *   payment_purpose?: 'FULL_PAYMENT' | 'ADVANCE' | 'REFUND',
   *   payment_method?: 'UPI' | 'CARD' | 'NET_BANKING' | 'COD' | 'WALLET',
   *   remarks?: string
   * }} data
   */
  createPaymentOrder: (data) =>
    axiosClient.post('/api/v1/payments/order', data),

  /**
   * Step 2: Verify Razorpay HMAC payment signature
   * @param {{
   *   razorpay_order_id: string,
   *   razorpay_payment_id: string,
   *   razorpay_signature: string,
   *   payment_id: number
   * }} data
   */
  verifyPaymentSignature: (data) =>
    axiosClient.post('/api/v1/payments/verify', data),

  /**
   * Get aggregated payment stats (total paid, received, refunded, pending)
   */
  getPaymentSummary: () =>
    axiosClient.get('/api/v1/payments/summary'),

  /**
   * List all user payments (paid or received)
   * @param {{ status?: string, skip?: number, limit?: number }} [params]
   */
  getMyPayments: (params = {}) =>
    axiosClient.get('/api/v1/payments/my', { params }),

  /**
   * Get single payment by ID
   * @param {number} paymentId
   */
  getPaymentById: (paymentId) =>
    axiosClient.get(`/api/v1/payments/${paymentId}`),

  /**
   * List user settlement transactions
   * @param {{ skip?: number, limit?: number }} [params]
   */
  getMyTransactions: (params = {}) =>
    axiosClient.get('/api/v1/payments/transactions/my', { params }),

  /**
   * List user GST invoices
   * @param {{ skip?: number, limit?: number }} [params]
   */
  getMyInvoices: (params = {}) =>
    axiosClient.get('/api/v1/payments/invoices/my', { params }),

  /**
   * Generate formal tax invoice for a completed payment
   * @param {{
   *   payment_id: number,
   *   transaction_id: number,
   *   customer_id: string,
   *   seller_id: string,
   *   billing_address: string,
   *   seller_gst_number?: string,
   *   notes?: string,
   *   items: Array<{
   *     item_name: string,
   *     item_description?: string,
   *     quantity: number,
   *     unit?: string,
   *     unit_price: number,
   *     discount_amount?: number,
   *     tax_percentage?: number
   *   }>
   * }} data
   */
  generateInvoice: (data) =>
    axiosClient.post('/api/v1/payments/invoices', data),

  /**
   * Get invoice details with line items
   * @param {number} invoiceId
   */
  getInvoiceById: (invoiceId) =>
    axiosClient.get(`/api/v1/payments/invoices/${invoiceId}`),

  /**
   * Submit a refund request
   * @param {{
   *   payment_id: number,
   *   refund_amount: number,
   *   refund_type: 'FULL' | 'PARTIAL',
   *   refund_reason: string
   * }} data
   */
  requestRefund: (data) =>
    axiosClient.post('/api/v1/payments/refunds', data),

  /**
   * List user refund claims
   * @param {{ skip?: number, limit?: number }} [params]
   */
  getMyRefunds: (params = {}) =>
    axiosClient.get('/api/v1/payments/refunds/my', { params }),

  /**
   * Admin process refund (approve or reject)
   * @param {number} refundId
   * @param {{ action: 'APPROVE' | 'REJECT', remarks?: string }} data
   */
  processRefund: (refundId, data) =>
    axiosClient.put(`/api/v1/payments/refunds/${refundId}/process`, data),
};
