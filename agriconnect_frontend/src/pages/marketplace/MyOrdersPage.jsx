import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { marketplaceApi } from '../../api/marketplaceApi';
import { paymentsApi } from '../../api/paymentsApi';
import { useAuthStore } from '../../context/useAuthStore';
import { initiateRazorpayPayment } from '../../utils/razorpay';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import {
  Package, ChevronRight, RefreshCw, ShoppingBag, CheckCircle2,
  XCircle, Truck, Clock, BadgeCheck, AlertCircle, Loader2,
  IndianRupee, RotateCcw, X, ChevronDown, ChevronUp, FileText, CreditCard
} from 'lucide-react';

// ── Order status config ───────────────────────────────────────────────────────
const ORDER_STATUS = {
  PENDING:   { label: 'Pending',   color: 'bg-amber-100 text-amber-700 border-amber-200',      dot: 'bg-amber-400',   icon: AlertCircle },
  CONFIRMED: { label: 'Confirmed', color: 'bg-blue-100 text-blue-700 border-blue-200',          dot: 'bg-blue-400',    icon: CheckCircle2 },
  SHIPPED:   { label: 'Shipped',   color: 'bg-violet-100 text-violet-700 border-violet-200',    dot: 'bg-violet-400',  icon: Truck },
  DELIVERED: { label: 'Delivered', color: 'bg-emerald-100 text-emerald-700 border-emerald-200', dot: 'bg-emerald-400', icon: BadgeCheck },
  CANCELLED: { label: 'Cancelled', color: 'bg-red-100 text-red-600 border-red-200',             dot: 'bg-red-400',     icon: XCircle },
};

const REFUND_STATUS_STYLE = {
  PENDING:   'bg-amber-50 text-amber-700 border-amber-200',
  APPROVED:  'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED:  'bg-red-50 text-red-600 border-red-200',
  PROCESSED: 'bg-blue-50 text-blue-700 border-blue-200',
};

const REFUND_REASONS = [
  'Item not as described',
  'Wrong item delivered',
  'Damaged / defective product',
  'Order not delivered',
  'Duplicate order placed',
  'Changed my mind',
  'Other',
];

const StatusBadge = React.memo(function StatusBadge({ status }) {
  const cfg = ORDER_STATUS[status?.toUpperCase()] || ORDER_STATUS.PENDING;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
});

const PAY_STYLES = {
  PENDING:  'bg-amber-50 text-amber-700 border-amber-200',
  PAID:     'bg-emerald-50 text-emerald-700 border-emerald-200',
  REFUNDED: 'bg-slate-100 text-slate-600 border-slate-200',
};

// ── Refund Request Modal ──────────────────────────────────────────────────────
function RefundModal({ order, onClose, onSuccess }) {
  const [reason, setReason] = useState(REFUND_REASONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const finalReason = reason === 'Other' ? customReason.trim() : reason;
    if (!finalReason) { toast.error('Please describe your reason'); return; }

    setSubmitting(true);
    try {
      await paymentsApi.requestRefund({
        refund_reason: finalReason,
        refund_type: 'FULL',
        refund_amount: parseFloat(order.total_amount),
        // payment_id resolved via order reference on backend
        order_id: order.order_id,
      });
      toast.success("Refund request submitted! We will review it within 2–3 business days.");
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Failed to submit refund request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 to-orange-500 p-5 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base">Request Refund</h3>
                <p className="text-orange-100 text-xs">Order #{order.order_code}</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 bg-white/20 rounded-xl flex items-center justify-center hover:bg-white/30 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Amount */}
          <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
              <IndianRupee className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Refund Amount</p>
              <p className="text-xl font-extrabold text-slate-900">{formatCurrency(order.total_amount)}</p>
            </div>
            <span className="ml-auto px-2.5 py-1 bg-blue-100 text-blue-700 text-[10px] font-extrabold rounded-full border border-blue-200 uppercase">FULL</span>
          </div>

          {/* Reason */}
          <div>
            <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-2">Reason for Refund</label>
            <select
              value={reason}
              onChange={e => setReason(e.target.value)}
              className="w-full py-2.5 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white transition-all"
            >
              {REFUND_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          {reason === 'Other' && (
            <div>
              <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-2">Please describe</label>
              <textarea
                value={customReason}
                onChange={e => setCustomReason(e.target.value)}
                placeholder="Explain why you're requesting a refund..."
                rows={3}
                className="w-full py-2.5 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white transition-all resize-none"
              />
            </div>
          )}

          {/* Info box */}
          <div className="flex items-start gap-2.5 p-3.5 bg-blue-50 border border-blue-200 rounded-xl">
            <AlertCircle className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
            <p className="text-[11px] text-blue-700 leading-relaxed">
              Refunds are typically processed within <strong>2–3 business days</strong> after approval. Amount will be credited to your original payment method.
            </p>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-amber-500/20 disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
              {submitting ? 'Submitting...' : 'Submit Refund Request'}
            </button>
            <button type="button" onClick={onClose} className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Order Card ────────────────────────────────────────────────────────────────
const OrderCard = React.memo(function OrderCard({ order, refunds, onCancel, onRefund, onPayNow }) {
  const [expanded, setExpanded] = useState(false);
  const [showRefunds, setShowRefunds] = useState(false);

  const status = order.order_status?.toUpperCase();
  const canCancel = status === 'PENDING';
  const canRefund = (status === 'DELIVERED' || status === 'CANCELLED') &&
    order.payment_status?.toUpperCase() === 'PAID';
  const orderRefunds = refunds.filter(r => r.order_id === order.order_id || r.reference_id === order.order_id);
  const hasRefund = orderRefunds.length > 0;

  const accentColors = {
    PENDING: 'bg-amber-400', CONFIRMED: 'bg-blue-500', SHIPPED: 'bg-violet-500',
    DELIVERED: 'bg-emerald-500', CANCELLED: 'bg-red-400',
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all">
      <div className={`h-1 w-full ${accentColors[status] || 'bg-slate-300'}`} />

      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center border border-emerald-200">
              <ShoppingBag className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-slate-900">Order #{order.order_code}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">{order.ordered_at ? formatDate(order.ordered_at) : '—'}</p>
              <p className="text-[10px] text-slate-400">{order.items?.length || 0} item{order.items?.length !== 1 ? 's' : ''}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <StatusBadge status={order.order_status} />
            <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${PAY_STYLES[order.payment_status?.toUpperCase()] || PAY_STYLES.PENDING}`}>
              {order.payment_method} · {order.payment_status}
            </span>
            {hasRefund && (
              <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${REFUND_STATUS_STYLE[orderRefunds[0]?.refund_status?.toUpperCase()] || REFUND_STATUS_STYLE.PENDING}`}>
                Refund: {orderRefunds[0]?.refund_status}
              </span>
            )}
          </div>
        </div>

        {/* Total */}
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100">
          <IndianRupee className="w-4 h-4 text-emerald-500" />
          <p className="text-lg font-extrabold text-slate-900">{formatCurrency(order.total_amount)}</p>
        </div>

        {/* Items toggle */}
        {order.items?.length > 0 && (
          <div className="mt-3">
            <button
              onClick={() => setExpanded(e => !e)}
              className="text-[10px] text-emerald-600 font-bold hover:underline flex items-center gap-1"
            >
              <Package className="w-3 h-3" />
              {expanded ? 'Hide items' : `View ${order.items.length} item(s)`}
              {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
            {expanded && (
              <div className="mt-2 space-y-1.5">
                {order.items.map(item => (
                  <div key={item.order_item_id} className="flex items-center justify-between text-xs bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                    <div>
                      <p className="font-bold text-slate-800">{item.product_name}</p>
                      <p className="text-slate-400">{item.quantity} × {formatCurrency(item.unit_price)} / {item.unit}</p>
                    </div>
                    <p className="font-extrabold text-slate-800">{formatCurrency(item.total_price)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Refund history panel */}
        {hasRefund && (
          <div className="mt-3">
            <button
              onClick={() => setShowRefunds(r => !r)}
              className="text-[10px] text-amber-600 font-bold hover:underline flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              {showRefunds ? 'Hide refund status' : 'View refund status'}
              {showRefunds ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
            {showRefunds && (
              <div className="mt-2 space-y-2">
                {orderRefunds.map((r, i) => (
                  <div key={i} className={`p-3 rounded-xl border text-xs ${REFUND_STATUS_STYLE[r.refund_status?.toUpperCase()] || REFUND_STATUS_STYLE.PENDING}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-extrabold uppercase tracking-wider text-[10px]">{r.refund_status}</span>
                      <span className="font-bold">{formatCurrency(r.refund_amount)}</span>
                    </div>
                    <p className="opacity-80">{r.refund_reason}</p>
                    <p className="text-[10px] opacity-60 mt-1">{r.refund_type} · Requested {formatDate(r.created_at)}</p>
                    {r.remarks && <p className="text-[10px] mt-1 font-semibold">Remarks: {r.remarks}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2 flex-wrap">
          {order.payment_method === 'ONLINE' && order.payment_status?.toUpperCase() !== 'PAID' && order.order_status?.toUpperCase() !== 'CANCELLED' && (
            <button
              onClick={() => onPayNow(order)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors shadow-sm shadow-emerald-600/20"
            >
              <CreditCard className="w-3.5 h-3.5" /> Pay with Razorpay
            </button>
          )}
          {canCancel && (
            <button
              onClick={() => onCancel(order.order_id)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-xl border border-red-200 transition-colors"
            >
              <XCircle className="w-3.5 h-3.5" /> Cancel Order
            </button>
          )}
          {canRefund && !hasRefund && (
            <button
              onClick={() => onRefund(order)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold rounded-xl border border-amber-200 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Request Refund
            </button>
          )}
          <Link
            to={`/payments`}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-bold rounded-xl border border-slate-200 transition-colors ml-auto"
          >
            <FileText className="w-3.5 h-3.5" /> View Invoice
          </Link>
        </div>
      </div>
    </div>
  );
});

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function MyOrdersPage() {
  const user = useAuthStore((s) => s.user);
  const [orders, setOrders]         = useState([]);
  const [refunds, setRefunds]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [refundTarget, setRefundTarget] = useState(null); // order to refund

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersRes, refundsRes] = await Promise.allSettled([
        marketplaceApi.getMyOrders({ limit: 100 }),
        paymentsApi.getMyRefunds({ limit: 100 }),
      ]);
      setOrders(ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value) ? ordersRes.value : []);
      setRefunds(refundsRes.status === 'fulfilled' ? (refundsRes.value?.items || []) : []);
    } catch {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleCancel = useCallback(async (orderId) => {
    if (!window.confirm('Cancel this order?')) return;
    try {
      await marketplaceApi.updateOrderStatus(orderId, { order_status: 'CANCELLED' });
      toast.success('Order cancelled.');
      fetchData();
    } catch { /* handled by interceptor */ }
  }, [fetchData]);

  const handlePayNow = useCallback(async (order) => {
    await initiateRazorpayPayment({
      payee_id: order.seller_id,
      reference_type: 'MARKETPLACE_ORDER',
      reference_id: order.order_id,
      amount: order.total_amount,
      user,
      onSuccess: () => {
        fetchData();
      },
    });
  }, [user, fetchData]);

  const stats = useMemo(() => ({
    total:     orders.length,
    pending:   orders.filter(o => o.order_status?.toUpperCase() === 'PENDING').length,
    delivered: orders.filter(o => o.order_status?.toUpperCase() === 'DELIVERED').length,
    cancelled: orders.filter(o => o.order_status?.toUpperCase() === 'CANCELLED').length,
    refunds:   refunds.length,
  }), [orders, refunds.length]);

  const FILTERS = useMemo(() => [
    { key: 'all',       label: 'All Orders',  count: stats.total },
    { key: 'PENDING',   label: 'Pending',     count: stats.pending },
    { key: 'DELIVERED', label: 'Delivered',   count: stats.delivered },
    { key: 'CANCELLED', label: 'Cancelled',   count: stats.cancelled },
  ], [stats]);

  const filtered = useMemo(() => orders.filter(o =>
    activeFilter === 'all' || o.order_status?.toUpperCase() === activeFilter
  ), [orders, activeFilter]);

  return (
    <div className="bg-slate-50 min-h-screen">

      {/* Refund Modal */}
      {refundTarget && (
        <RefundModal
          order={refundTarget}
          onClose={() => setRefundTarget(null)}
          onSuccess={fetchData}
        />
      )}

      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/" className="hover:text-emerald-400">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">My Orders</span>
          </div>
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-emerald-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <ShoppingBag className="w-3.5 h-3.5" /> Order History
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold">My Orders</h1>
              <p className="text-slate-400 text-sm mt-1">Track purchases, view invoices & manage refunds.</p>
            </div>
            <button onClick={fetchData} className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6">
            {[
              { label: 'Total',     value: stats.total,     color: 'text-white',         bg: 'bg-white/10',        border: 'border-white/10' },
              { label: 'Pending',   value: stats.pending,   color: 'text-amber-400',     bg: 'bg-amber-500/10',    border: 'border-amber-500/20' },
              { label: 'Delivered', value: stats.delivered, color: 'text-emerald-400',   bg: 'bg-emerald-500/10',  border: 'border-emerald-500/20' },
              { label: 'Cancelled', value: stats.cancelled, color: 'text-red-400',       bg: 'bg-red-500/10',      border: 'border-red-500/20' },
              { label: 'Refunds',   value: stats.refunds,   color: 'text-orange-300',    bg: 'bg-orange-500/10',   border: 'border-orange-500/20' },
            ].map((s, i) => (
              <div key={i} className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${s.border} ${s.bg}`}>
                <p className={`text-xl font-extrabold ${s.color}`}>{s.value}</p>
                <p className="text-[10px] text-slate-400 font-medium">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filter pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 mb-6">
          {FILTERS.map(f => (
            <button key={f.key} onClick={() => setActiveFilter(f.key)}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl whitespace-nowrap border transition-all ${
                activeFilter === f.key
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
              }`}
            >
              {f.label}
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${activeFilter === f.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                {f.count}
              </span>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(n => <div key={n} className="h-44 bg-white rounded-2xl border border-slate-200 animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-200">
            <ShoppingBag className="w-12 h-12 text-slate-200 mx-auto mb-4" />
            <h3 className="text-base font-bold text-slate-600">{activeFilter !== 'all' ? `No ${activeFilter.toLowerCase()} orders` : 'No orders yet'}</h3>
            <p className="text-xs text-slate-400 mt-1">Browse the marketplace and place your first order!</p>
            <Link to="/marketplace" className="inline-flex items-center gap-2 mt-5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/20 transition-all">
              <ShoppingBag className="w-3.5 h-3.5" /> Shop Now
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map(o => (
              <OrderCard
                key={o.order_id}
                order={o}
                refunds={refunds}
                onCancel={handleCancel}
                onRefund={setRefundTarget}
                onPayNow={handlePayNow}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
