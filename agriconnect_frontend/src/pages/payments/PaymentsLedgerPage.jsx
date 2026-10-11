import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { paymentsApi } from '../../api/paymentsApi';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import RefundRequestModal from '../../components/payments/RefundRequestModal';
import {
  DollarSign, Receipt, RotateCcw, Clock, CheckCircle2,
  XCircle, Filter, ArrowUpRight, ArrowDownLeft, FileText,
  Printer, Loader2, RefreshCw, ChevronRight, ShieldCheck,
  TrendingUp, CreditCard, ChevronDown, Eye, AlertTriangle
} from 'lucide-react';

export default function PaymentsLedgerPage() {
  const [activeTab, setActiveTab] = useState('payments'); // 'payments' | 'invoices' | 'refunds'
  
  // ── Summary KPI State ───────────────────────────────────────────────────────
  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);

  // ── Payments State ──────────────────────────────────────────────────────────
  const [payments, setPayments] = useState([]);
  const [paymentsTotal, setPaymentsTotal] = useState(0);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');

  // ── Invoices State ──────────────────────────────────────────────────────────
  const [invoices, setInvoices] = useState([]);
  const [invoicesTotal, setInvoicesTotal] = useState(0);
  const [loadingInvoices, setLoadingInvoices] = useState(false);

  // ── Refunds State ───────────────────────────────────────────────────────────
  const [refunds, setRefunds] = useState([]);
  const [refundsTotal, setRefundsTotal] = useState(0);
  const [loadingRefunds, setLoadingRefunds] = useState(false);

  // ── Refund Modal State ──────────────────────────────────────────────────────
  const [selectedPaymentForRefund, setSelectedPaymentForRefund] = useState(null);
  const [refundModalOpen, setRefundModalOpen] = useState(false);

  const navigate = useNavigate();

  const fetchSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const data = await paymentsApi.getPaymentSummary();
      setSummary(data);
    } catch {
      // ignore
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  const fetchPayments = useCallback(async () => {
    setLoadingPayments(true);
    try {
      const res = await paymentsApi.getMyPayments({
        status: statusFilter || undefined,
        limit: 100,
      });
      setPayments(res?.items || []);
      setPaymentsTotal(res?.total || 0);
    } catch {
      toast.error('Failed to load payments history');
    } finally {
      setLoadingPayments(false);
    }
  }, [statusFilter]);

  const fetchInvoices = useCallback(async () => {
    setLoadingInvoices(true);
    try {
      const res = await paymentsApi.getMyInvoices({ limit: 100 });
      setInvoices(res?.items || []);
      setInvoicesTotal(res?.total || 0);
    } catch {
      toast.error('Failed to load invoices');
    } finally {
      setLoadingInvoices(false);
    }
  }, []);

  const fetchRefunds = useCallback(async () => {
    setLoadingRefunds(true);
    try {
      const res = await paymentsApi.getMyRefunds({ limit: 100 });
      setRefunds(res?.items || []);
      setRefundsTotal(res?.total || 0);
    } catch {
      toast.error('Failed to load refund requests');
    } finally {
      setLoadingRefunds(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    if (activeTab === 'payments') fetchPayments();
    if (activeTab === 'invoices') fetchInvoices();
    if (activeTab === 'refunds') fetchRefunds();
  }, [activeTab, fetchPayments, fetchInvoices, fetchRefunds]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'SUCCESS':
      case 'PAID':
      case 'APPROVED':
      case 'PROCESSED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-forest-100 text-forest-800">
            <CheckCircle2 className="w-3 h-3" /> {status}
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800">
            <Clock className="w-3 h-3" /> PENDING
          </span>
        );
      case 'FAILED':
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-red-100 text-red-800">
            <XCircle className="w-3 h-3" /> {status}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-ivory-100 text-charcoal-700">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="bg-ivory-50 min-h-screen pb-16">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          
          <div className="flex items-center gap-2 text-xs text-charcoal-400 mb-4">
            <Link to="/" className="hover:text-forest-400">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">Payments &amp; GST Invoices</span>
          </div>

          <div className="flex items-start justify-between flex-wrap gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-forest-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <CreditCard className="w-3.5 h-3.5" /> Escrow Financial Ledger
              </span>
              <h1 className="text-2xl sm:text-4xl font-bold leading-tight">
                Payments, Invoices<br />
                <span className="text-forest-400">&amp; Refund Center</span>
              </h1>
              <p className="text-charcoal-400 text-sm mt-2 max-w-xl">
                Track all equipment rentals, marketplace order transactions, download official GST tax invoices, and manage refund claims.
              </p>
            </div>

            {/* Quick Live Stats Pills */}
            {summary && (
              <div className="flex items-center gap-3 flex-wrap">
                <div className="px-4 py-3 bg-white/5 border border-white/10 rounded-card backdrop-blur-sm">
                  <p className="text-[10px] text-charcoal-400 uppercase font-bold">Total Paid Outflow</p>
                  <p className="text-xl font-black text-white">{formatCurrency(summary.total_paid)}</p>
                </div>
                <div className="px-4 py-3 bg-white/5 border border-white/10 rounded-card backdrop-blur-sm">
                  <p className="text-[10px] text-forest-400 uppercase font-bold">Net Inflow / Earnings</p>
                  <p className="text-xl font-black text-forest-400">{formatCurrency(summary.net_received)}</p>
                </div>
              </div>
            )}
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 mt-8 border-b border-white/10 pb-1 overflow-x-auto">
            <button
              onClick={() => setActiveTab('payments')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'payments'
                  ? 'bg-forest-800 text-white shadow-lg shadow-emerald-600/30'
                  : 'text-charcoal-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <DollarSign className="w-4 h-4" /> Payments History
            </button>
            <button
              onClick={() => setActiveTab('invoices')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'invoices'
                  ? 'bg-forest-800 text-white shadow-lg shadow-emerald-600/30'
                  : 'text-charcoal-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <FileText className="w-4 h-4" /> GST Tax Invoices
              {invoicesTotal > 0 && (
                <span className="ml-1 px-1.5 py-0.2 bg-forest-900 text-white text-[10px] rounded-full">
                  {invoicesTotal}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('refunds')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'refunds'
                  ? 'bg-forest-800 text-white shadow-lg shadow-emerald-600/30'
                  : 'text-charcoal-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <RotateCcw className="w-4 h-4" /> Refund Claims
              {refundsTotal > 0 && (
                <span className="ml-1 px-1.5 py-0.2 bg-amber-800 text-white text-[10px] rounded-full">
                  {refundsTotal}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── Main Content Area ─────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Financial KPI Summary Cards */}
        {summary && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-panel border border-sand p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="p-2.5 bg-forest-50 rounded-card text-forest-700">
                  <ArrowUpRight className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-bold text-charcoal-500 bg-ivory-50 px-2 py-0.5 rounded-full">
                  {summary.paid_count} Transactions
                </span>
              </div>
              <p className="text-xs text-charcoal-500 font-bold uppercase">Total Payments Paid</p>
              <h3 className="text-2xl font-black text-charcoal-900 mt-1">{formatCurrency(summary.total_paid)}</h3>
            </div>

            <div className="bg-white rounded-panel border border-sand p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="p-2.5 bg-blue-50 rounded-card text-blue-600">
                  <ArrowDownLeft className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                  {summary.received_count} Received
                </span>
              </div>
              <p className="text-xs text-charcoal-500 font-bold uppercase">Gross Inflow / Received</p>
              <h3 className="text-2xl font-black text-charcoal-900 mt-1">{formatCurrency(summary.total_received)}</h3>
            </div>

            <div className="bg-white rounded-panel border border-sand p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="p-2.5 bg-indigo-50 rounded-card text-indigo-600">
                  <TrendingUp className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                  After 5% Escrow
                </span>
              </div>
              <p className="text-xs text-charcoal-500 font-bold uppercase">Net Earnings (Owner/Seller)</p>
              <h3 className="text-2xl font-black text-indigo-600 mt-1">{formatCurrency(summary.net_received)}</h3>
            </div>

            <div className="bg-white rounded-panel border border-sand p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="p-2.5 bg-amber-50 rounded-card text-amber-600">
                  <RotateCcw className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                  Processed
                </span>
              </div>
              <p className="text-xs text-charcoal-500 font-bold uppercase">Total Refunded</p>
              <h3 className="text-2xl font-black text-amber-600 mt-1">{formatCurrency(summary.total_refunded)}</h3>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════════
            TAB 1: PAYMENTS HISTORY
        ════════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'payments' && (
          <div className="space-y-6">
            {/* Filter Bar */}
            <div className="bg-white rounded-panel border border-sand p-5 shadow-sm flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3.5 py-2 bg-ivory-50 border border-sand rounded-xl text-xs font-bold text-charcoal-700 focus:outline-none focus:ring-2 focus:ring-forest-600"
                >
                  <option value="">All Statuses</option>
                  <option value="SUCCESS">Success (Completed)</option>
                  <option value="PENDING">Pending (In Escrow)</option>
                  <option value="FAILED">Failed</option>
                </select>
              </div>

              <button
                onClick={fetchPayments}
                className="p-2.5 bg-ivory-50 hover:bg-ivory-100 border border-sand rounded-xl text-charcoal-600 transition-colors"
                title="Refresh Payments"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {/* Payments Table */}
            <div className="bg-white rounded-panel border border-sand overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-sand-light flex items-center justify-between">
                <h3 className="text-sm font-bold text-charcoal-900">
                  Transactions &amp; Payments Directory ({paymentsTotal})
                </h3>
              </div>

              {loadingPayments ? (
                <div className="p-12 text-center">
                  <Loader2 className="w-8 h-8 text-forest-700 animate-spin mx-auto" />
                </div>
              ) : payments.length === 0 ? (
                <div className="text-center py-16">
                  <DollarSign className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-xs text-charcoal-500 font-bold">No payments found.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-ivory-50 text-charcoal-500 font-bold border-b border-sand-light">
                      <tr>
                        <th className="px-5 py-3.5">Payment ID</th>
                        <th className="px-5 py-3.5">Date</th>
                        <th className="px-5 py-3.5">Purpose &amp; Reference</th>
                        <th className="px-5 py-3.5">Method</th>
                        <th className="px-5 py-3.5">Amount</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-charcoal-700">
                      {payments.map((p) => (
                        <tr key={p.payment_id} className="hover:bg-ivory-50/80 transition-colors">
                          <td className="px-5 py-4 font-mono font-bold text-charcoal-900">
                            #{p.payment_id}
                          </td>
                          <td className="px-5 py-4 text-charcoal-500 font-medium">
                            {formatDate(p.payment_date || p.created_at)}
                          </td>
                          <td className="px-5 py-4">
                            <span className="font-bold text-charcoal-900 block">{p.payment_purpose}</span>
                            <span className="text-[10px] text-charcoal-400 font-mono">
                              {p.reference_type} #{p.reference_id}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span className="px-2 py-0.5 bg-ivory-100 text-charcoal-700 rounded-md font-bold text-[10px]">
                              {p.payment_method}
                            </span>
                          </td>
                          <td className="px-5 py-4 font-black text-charcoal-900 text-sm">
                            {formatCurrency(p.amount)}
                          </td>
                          <td className="px-5 py-4">
                            {getStatusBadge(p.payment_status)}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {p.payment_status === 'SUCCESS' && (
                                <>
                                  <button
                                    onClick={() => {
                                      setSelectedPaymentForRefund(p);
                                      setRefundModalOpen(true);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-bold transition-colors flex items-center gap-1 border border-amber-200"
                                    title="Request Refund"
                                  >
                                    <RotateCcw className="w-3 h-3" /> Refund
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════════
            TAB 2: GST TAX INVOICES
        ════════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'invoices' && (
          <div className="space-y-6">
            <div className="bg-white rounded-panel border border-sand overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-sand-light flex items-center justify-between">
                <h3 className="text-sm font-bold text-charcoal-900">
                  GST Tax Invoices Repository ({invoicesTotal})
                </h3>
                <button
                  onClick={fetchInvoices}
                  className="p-2 bg-ivory-50 hover:bg-ivory-100 border border-sand rounded-xl text-charcoal-600 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              {loadingInvoices ? (
                <div className="p-12 text-center">
                  <Loader2 className="w-8 h-8 text-forest-700 animate-spin mx-auto" />
                </div>
              ) : invoices.length === 0 ? (
                <div className="text-center py-16">
                  <FileText className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-xs text-charcoal-500 font-bold">No generated GST invoices found.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-ivory-50 text-charcoal-500 font-bold border-b border-sand-light">
                      <tr>
                        <th className="px-5 py-3.5">Invoice #</th>
                        <th className="px-5 py-3.5">Date</th>
                        <th className="px-5 py-3.5">Subtotal</th>
                        <th className="px-5 py-3.5">GST Tax</th>
                        <th className="px-5 py-3.5">Total Amount</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-charcoal-700">
                      {invoices.map((inv) => (
                        <tr key={inv.invoice_id} className="hover:bg-ivory-50/80 transition-colors">
                          <td className="px-5 py-4 font-bold text-charcoal-900 flex items-center gap-2">
                            <FileText className="w-4 h-4 text-forest-700" />
                            {inv.invoice_number}
                          </td>
                          <td className="px-5 py-4 text-charcoal-500">
                            {formatDate(inv.invoice_date || inv.created_at)}
                          </td>
                          <td className="px-5 py-4 font-semibold text-charcoal-700">
                            {formatCurrency(inv.subtotal)}
                          </td>
                          <td className="px-5 py-4 text-charcoal-600 font-semibold">
                            {formatCurrency(inv.tax_amount)}
                          </td>
                          <td className="px-5 py-4 font-black text-charcoal-900 text-sm">
                            {formatCurrency(inv.total_amount)}
                          </td>
                          <td className="px-5 py-4">
                            {getStatusBadge(inv.invoice_status || 'PAID')}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <Link
                              to={`/invoices/${inv.invoice_id}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-forest-50 hover:bg-forest-100 text-forest-800 text-xs font-bold rounded-xl border border-forest-200 transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" /> View / Print
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════════
            TAB 3: REFUND CLAIMS
        ════════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'refunds' && (
          <div className="space-y-6">
            <div className="bg-white rounded-panel border border-sand overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-sand-light flex items-center justify-between">
                <h3 className="text-sm font-bold text-charcoal-900">
                  Refund Requests &amp; Disputed Settlements ({refundsTotal})
                </h3>
                <button
                  onClick={fetchRefunds}
                  className="p-2 bg-ivory-50 hover:bg-ivory-100 border border-sand rounded-xl text-charcoal-600 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              {loadingRefunds ? (
                <div className="p-12 text-center">
                  <Loader2 className="w-8 h-8 text-forest-700 animate-spin mx-auto" />
                </div>
              ) : refunds.length === 0 ? (
                <div className="text-center py-16">
                  <RotateCcw className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-xs text-charcoal-500 font-bold">No active refund claims.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-ivory-50 text-charcoal-500 font-bold border-b border-sand-light">
                      <tr>
                        <th className="px-5 py-3.5">Refund ID</th>
                        <th className="px-5 py-3.5">Payment Ref</th>
                        <th className="px-5 py-3.5">Amount</th>
                        <th className="px-5 py-3.5">Type &amp; Reason</th>
                        <th className="px-5 py-3.5">Requested At</th>
                        <th className="px-5 py-3.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-charcoal-700">
                      {refunds.map((ref) => (
                        <tr key={ref.refund_id} className="hover:bg-ivory-50/80 transition-colors">
                          <td className="px-5 py-4 font-mono font-bold text-charcoal-900">
                            #{ref.refund_id}
                          </td>
                          <td className="px-5 py-4 font-mono text-charcoal-500">
                            #{ref.payment_id}
                          </td>
                          <td className="px-5 py-4 font-black text-amber-700 text-sm">
                            {formatCurrency(ref.refund_amount)}
                          </td>
                          <td className="px-5 py-4 max-w-xs">
                            <span className="font-bold text-charcoal-900 block">{ref.refund_type} Refund</span>
                            <span className="text-[11px] text-charcoal-500 line-clamp-1">{ref.refund_reason}</span>
                          </td>
                          <td className="px-5 py-4 text-charcoal-500">
                            {formatDate(ref.requested_at)}
                          </td>
                          <td className="px-5 py-4">
                            {getStatusBadge(ref.refund_status)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* Refund Modal */}
      <RefundRequestModal
        isOpen={refundModalOpen}
        onClose={() => {
          setRefundModalOpen(false);
          setSelectedPaymentForRefund(null);
        }}
        payment={selectedPaymentForRefund}
        onRefundRequested={() => {
          fetchPayments();
          fetchRefunds();
          fetchSummary();
        }}
      />
    </div>
  );
}
