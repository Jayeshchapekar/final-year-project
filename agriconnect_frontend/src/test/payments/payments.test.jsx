import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import React from 'react';
import { paymentsApi } from '../../api/paymentsApi';
import PaymentsLedgerPage from '../../pages/payments/PaymentsLedgerPage';
import InvoiceViewPage from '../../pages/payments/InvoiceViewPage';
import RefundRequestModal from '../../components/payments/RefundRequestModal';

// Mock axiosClient
vi.mock('../../api/axiosClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

// Mock paymentsApi
vi.mock('../../api/paymentsApi', () => ({
  paymentsApi: {
    createPaymentOrder: vi.fn(),
    verifyPaymentSignature: vi.fn(),
    getPaymentSummary: vi.fn(),
    getMyPayments: vi.fn(),
    getPaymentById: vi.fn(),
    getMyTransactions: vi.fn(),
    getMyInvoices: vi.fn(),
    generateInvoice: vi.fn(),
    getInvoiceById: vi.fn(),
    requestRefund: vi.fn(),
    getMyRefunds: vi.fn(),
    processRefund: vi.fn(),
  },
}));

function withRouter(ui, path = '/payments') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/payments" element={ui} />
        <Route path="/invoices/:id" element={ui} />
        <Route path="*" element={ui} />
      </Routes>
    </MemoryRouter>
  );
}

// ── 1. paymentsApi Unit Tests ────────────────────────────────────────────────
describe('paymentsApi — methods & endpoint paths', () => {
  let axiosClient;

  beforeEach(async () => {
    const mod = await import('../../api/axiosClient');
    axiosClient = mod.default;
    vi.clearAllMocks();
    axiosClient.get.mockResolvedValue({});
    axiosClient.post.mockResolvedValue({});
    axiosClient.put.mockResolvedValue({});
  });

  it('exports all expected Payments & Invoices API methods', () => {
    expect(typeof paymentsApi.createPaymentOrder).toBe('function');
    expect(typeof paymentsApi.verifyPaymentSignature).toBe('function');
    expect(typeof paymentsApi.getPaymentSummary).toBe('function');
    expect(typeof paymentsApi.getMyPayments).toBe('function');
    expect(typeof paymentsApi.getPaymentById).toBe('function');
    expect(typeof paymentsApi.getMyTransactions).toBe('function');
    expect(typeof paymentsApi.getMyInvoices).toBe('function');
    expect(typeof paymentsApi.generateInvoice).toBe('function');
    expect(typeof paymentsApi.getInvoiceById).toBe('function');
    expect(typeof paymentsApi.requestRefund).toBe('function');
    expect(typeof paymentsApi.getMyRefunds).toBe('function');
    expect(typeof paymentsApi.processRefund).toBe('function');
  });

  it('createPaymentOrder posts to /api/v1/payments/order', async () => {
    const realApi = (await vi.importActual('../../api/paymentsApi')).paymentsApi;
    const body = { payee_id: 'user-1', reference_type: 'EQUIPMENT_BOOKING', reference_id: 42, amount: 1500 };
    await realApi.createPaymentOrder(body);
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/payments/order', body);
  });

  it('verifyPaymentSignature posts to /api/v1/payments/verify', async () => {
    const realApi = (await vi.importActual('../../api/paymentsApi')).paymentsApi;
    const body = { razorpay_order_id: 'order_1', razorpay_payment_id: 'pay_1', razorpay_signature: 'sig', payment_id: 10 };
    await realApi.verifyPaymentSignature(body);
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/payments/verify', body);
  });

  it('getPaymentSummary calls /api/v1/payments/summary', async () => {
    const realApi = (await vi.importActual('../../api/paymentsApi')).paymentsApi;
    await realApi.getPaymentSummary();
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/payments/summary');
  });

  it('getMyPayments calls /api/v1/payments/my with query params', async () => {
    const realApi = (await vi.importActual('../../api/paymentsApi')).paymentsApi;
    await realApi.getMyPayments({ status: 'SUCCESS' });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/payments/my', {
      params: { status: 'SUCCESS' },
    });
  });

  it('getInvoiceById calls /api/v1/payments/invoices/{id}', async () => {
    const realApi = (await vi.importActual('../../api/paymentsApi')).paymentsApi;
    await realApi.getInvoiceById(101);
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/payments/invoices/101');
  });

  it('requestRefund posts to /api/v1/payments/refunds', async () => {
    const realApi = (await vi.importActual('../../api/paymentsApi')).paymentsApi;
    const body = { payment_id: 10, refund_amount: 500, refund_type: 'PARTIAL', refund_reason: 'Raining' };
    await realApi.requestRefund(body);
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/payments/refunds', body);
  });
});

// ── 2. PaymentsLedgerPage Component Tests ─────────────────────────────────────
describe('PaymentsLedgerPage — UI & Interaction', () => {
  const mockSummary = {
    total_paid: 12500,
    total_received: 24000,
    total_refunded: 1500,
    pending_amount: 0,
    net_received: 22800,
    total_commission_deducted: 1200,
    paid_count: 5,
    received_count: 8,
    pending_count: 0,
  };

  const mockPayments = {
    total: 1,
    items: [
      {
        payment_id: 501,
        payer_id: 'usr-1',
        payee_id: 'usr-2',
        reference_type: 'EQUIPMENT_BOOKING',
        reference_id: 42,
        amount: 3500,
        currency: 'INR',
        payment_purpose: 'FULL_PAYMENT',
        payment_method: 'UPI',
        payment_status: 'SUCCESS',
        payment_date: '2026-08-18T10:00:00Z',
        created_at: '2026-08-18T10:00:00Z',
      },
    ],
  };

  const mockInvoices = {
    total: 1,
    items: [
      {
        invoice_id: 801,
        invoice_number: 'INV-2026-0801',
        payment_id: 501,
        subtotal: 3000,
        tax_amount: 500,
        total_amount: 3500,
        invoice_status: 'PAID',
        invoice_date: '2026-08-18T10:00:00Z',
      },
    ],
  };

  const mockRefunds = {
    total: 1,
    items: [
      {
        refund_id: 901,
        payment_id: 501,
        refund_amount: 1500,
        refund_type: 'PARTIAL',
        refund_reason: 'Inclement weather cancelled half day session',
        refund_status: 'APPROVED',
        requested_at: '2026-08-19T12:00:00Z',
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    paymentsApi.getPaymentSummary.mockResolvedValue(mockSummary);
    paymentsApi.getMyPayments.mockResolvedValue(mockPayments);
    paymentsApi.getMyInvoices.mockResolvedValue(mockInvoices);
    paymentsApi.getMyRefunds.mockResolvedValue(mockRefunds);
  });

  it('renders page hero with main Payments heading', async () => {
    withRouter(<PaymentsLedgerPage />);
    expect(screen.getByRole('heading', { name: /Payments, Invoices/i })).toBeInTheDocument();
  });

  it('displays platform financial KPIs', async () => {
    withRouter(<PaymentsLedgerPage />);
    await waitFor(() => {
      expect(screen.getAllByText(/Total Payments Paid/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Gross Inflow \/ Received/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Net Earnings/i).length).toBeGreaterThan(0);
    });
  });

  it('renders payments table with payment ID and amount', async () => {
    withRouter(<PaymentsLedgerPage />);
    await waitFor(() => {
      expect(screen.getByText(/#501/i)).toBeInTheDocument();
      expect(screen.getByText(/FULL_PAYMENT/i)).toBeInTheDocument();
      expect(screen.getByText(/UPI/i)).toBeInTheDocument();
      expect(screen.getByTitle(/Request Refund/i)).toBeInTheDocument();
    });
  });

  it('switches to GST Tax Invoices tab and renders invoice items', async () => {
    withRouter(<PaymentsLedgerPage />);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /GST Tax Invoices/i })).toBeInTheDocument();
    });

    const invTab = screen.getByRole('button', { name: /GST Tax Invoices/i });
    fireEvent.click(invTab);

    await waitFor(() => {
      expect(screen.getByText('INV-2026-0801')).toBeInTheDocument();
      expect(screen.getByText(/View \/ Print/i)).toBeInTheDocument();
    });
  });

  it('switches to Refund Claims tab and renders refund claims', async () => {
    withRouter(<PaymentsLedgerPage />);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Refund Claims/i })).toBeInTheDocument();
    });

    const refTab = screen.getByRole('button', { name: /Refund Claims/i });
    fireEvent.click(refTab);

    await waitFor(() => {
      expect(screen.getByText('#901')).toBeInTheDocument();
      expect(screen.getByText(/Inclement weather cancelled half day session/i)).toBeInTheDocument();
      expect(screen.getByText('APPROVED')).toBeInTheDocument();
    });
  });
});

// ── 3. InvoiceViewPage Component Tests ────────────────────────────────────────
describe('InvoiceViewPage Component', () => {
  const mockInvoice = {
    invoice_id: 801,
    invoice_number: 'INV-2026-0801',
    payment_id: 501,
    transaction_id: 301,
    customer_id: 'usr-farmer-1',
    seller_id: 'usr-owner-2',
    billing_address: 'Village Pimpalgaon, Taluka Niphad, Nashik, Maharashtra - 422209',
    seller_gst_number: '27AABCT1234F1Z5',
    subtotal: 3000,
    tax_amount: 540,
    discount_amount: 0,
    total_amount: 3540,
    invoice_date: '2026-08-18T10:00:00Z',
    invoice_status: 'PAID',
    items: [
      {
        invoice_item_id: 1,
        item_name: 'Mahindra 575 DI Tractor Rental - 5 Hours',
        quantity: 5,
        unit: 'hour',
        unit_price: 600,
        tax_percentage: 18,
        tax_amount: 540,
        line_total: 3540,
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    paymentsApi.getInvoiceById.mockResolvedValue(mockInvoice);
  });

  it('renders official tax invoice header, GST details, and line items', async () => {
    withRouter(<InvoiceViewPage />, '/invoices/801');

    await waitFor(() => {
      expect(screen.getByText(/Official Tax Invoice/i)).toBeInTheDocument();
      expect(screen.getByText(/INV-2026-0801/i)).toBeInTheDocument();
      expect(screen.getByText(/Village Pimpalgaon/i)).toBeInTheDocument();
      expect(screen.getByText(/Mahindra 575 DI Tractor Rental/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Print \/ Save as PDF/i })).toBeInTheDocument();
    });
  });

  it('triggers window.print when Print button is clicked', async () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    withRouter(<InvoiceViewPage />, '/invoices/801');

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Print \/ Save as PDF/i })).toBeInTheDocument();
    });

    const printBtn = screen.getByRole('button', { name: /Print \/ Save as PDF/i });
    fireEvent.click(printBtn);

    expect(printSpy).toHaveBeenCalled();
    printSpy.mockRestore();
  });
});

// ── 4. RefundRequestModal Component Tests ────────────────────────────────────
describe('RefundRequestModal Component', () => {
  const mockPayment = {
    payment_id: 501,
    amount: 3500,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    paymentsApi.requestRefund.mockResolvedValue({ refund_id: 902 });
  });

  it('renders modal with payment details and submits refund claim', async () => {
    const onRequested = vi.fn();
    render(
      <RefundRequestModal
        isOpen={true}
        onClose={vi.fn()}
        payment={mockPayment}
        onRefundRequested={onRequested}
      />
    );

    expect(screen.getByText(/Request Refund/i)).toBeInTheDocument();
    expect(screen.getByText(/501/i)).toBeInTheDocument();

    const reasonInput = screen.getByPlaceholderText(/State reason/i);
    fireEvent.change(reasonInput, { target: { value: 'Equipment broke down after 1 hour' } });

    const submitBtn = screen.getByRole('button', { name: /Submit Claim/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(paymentsApi.requestRefund).toHaveBeenCalledWith({
        payment_id: 501,
        refund_amount: 3500,
        refund_type: 'FULL',
        refund_reason: 'Equipment broke down after 1 hour',
      });
      expect(onRequested).toHaveBeenCalled();
    });
  });
});
