import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { marketplaceApi } from '../../api/marketplaceApi';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import {
  Package, ChevronRight, RefreshCw, CheckCircle2, XCircle,
  Truck, BadgeCheck, AlertCircle, Loader2, ShoppingBag, Search
} from 'lucide-react';

// ── Status config ─────────────────────────────────────────────────────────────
const ORDER_STATUS = {
  PENDING:   { label: 'Pending',   color: 'bg-amber-100 text-amber-700 border-amber-200',     icon: AlertCircle },
  CONFIRMED: { label: 'Confirmed', color: 'bg-blue-100 text-blue-700 border-blue-200',         icon: CheckCircle2 },
  SHIPPED:   { label: 'Shipped',   color: 'bg-violet-100 text-violet-700 border-violet-200',   icon: Truck },
  DELIVERED: { label: 'Delivered', color: 'bg-emerald-100 text-emerald-700 border-emerald-200',icon: BadgeCheck },
  CANCELLED: { label: 'Cancelled', color: 'bg-red-100 text-red-600 border-red-200',            icon: XCircle },
};

function StatusBadge({ status }) {
  const cfg = ORDER_STATUS[status?.toUpperCase()] || ORDER_STATUS.PENDING;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${cfg.color}`}>
      <Icon className="w-3 h-3" /> {cfg.label}
    </span>
  );
}

// ── Action buttons by status ──────────────────────────────────────────────────
function ActionButtons({ order, onUpdate, loadingId }) {
  const status = order.order_status?.toUpperCase();
  const isLoading = loadingId === order.order_id;

  const btn = (label, newStatus, Icon, style) => (
    <button onClick={() => onUpdate(order.order_id, newStatus)} disabled={isLoading}
      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border transition-all disabled:opacity-50 ${style}`}>
      {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Icon className="w-3.5 h-3.5" />}
      {label}
    </button>
  );

  if (status === 'PENDING')   return btn('Confirm', 'CONFIRMED', CheckCircle2, 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200');
  if (status === 'CONFIRMED') return btn('Mark Shipped', 'SHIPPED', Truck, 'bg-violet-50 hover:bg-violet-100 text-violet-700 border-violet-200');
  if (status === 'SHIPPED')   return btn('Mark Delivered', 'DELIVERED', BadgeCheck, 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200');
  return null;
}

// ── Order Card ────────────────────────────────────────────────────────────────
function OrderCard({ order, onUpdate, loadingId }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center border border-emerald-200">
              <Package className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-slate-900">#{order.order_code}</p>
              <p className="text-[10px] text-slate-400">{order.ordered_at ? formatDate(order.ordered_at) : '—'}</p>
              <p className="text-[10px] text-slate-400">{order.items?.length || 0} item(s)</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <StatusBadge status={order.order_status} />
            <p className="text-sm font-extrabold text-slate-900">{formatCurrency(order.total_amount)}</p>
          </div>
        </div>

        {/* Items toggle */}
        {order.items?.length > 0 && (
          <div className="mt-3">
            <button onClick={() => setExpanded(e => !e)} className="text-[10px] text-emerald-600 font-bold hover:underline flex items-center gap-1">
              <Package className="w-3 h-3" /> {expanded ? 'Hide items' : `View ${order.items.length} item(s)`}
            </button>
            {expanded && (
              <div className="mt-2 space-y-1.5">
                {order.items.map(item => (
                  <div key={item.order_item_id} className="flex justify-between text-xs bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                    <div>
                      <p className="font-bold text-slate-800">{item.product_name}</p>
                      <p className="text-slate-400">{item.quantity} × {formatCurrency(item.unit_price)} / {item.unit}</p>
                    </div>
                    <p className="font-extrabold">{formatCurrency(item.total_price)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100 flex-wrap">
          <ActionButtons order={order} onUpdate={onUpdate} loadingId={loadingId} />
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function SellerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingId, setLoadingId] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQ, setSearchQ] = useState('');

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await marketplaceApi.getReceivedOrders({ limit: 100 });
      setOrders(Array.isArray(res) ? res : []);
    } catch { toast.error('Failed to load orders'); } finally { setLoading(false); }
  };

  useEffect(() => { fetchOrders(); }, []);

  const handleUpdate = async (orderId, newStatus) => {
    setLoadingId(orderId);
    try {
      await marketplaceApi.updateOrderStatus(orderId, { order_status: newStatus });
      toast.success(`Order ${newStatus.toLowerCase()}!`);
      fetchOrders();
    } catch { /* handled */ } finally { setLoadingId(null); }
  };

  const stats = {
    total: orders.length,
    pending: orders.filter(o => o.order_status?.toUpperCase() === 'PENDING').length,
    shipped: orders.filter(o => o.order_status?.toUpperCase() === 'SHIPPED').length,
    delivered: orders.filter(o => o.order_status?.toUpperCase() === 'DELIVERED').length,
  };

  const FILTERS = [
    { key: 'all', label: 'All', count: stats.total },
    { key: 'PENDING', label: 'Pending', count: stats.pending },
    { key: 'SHIPPED', label: 'Shipped', count: stats.shipped },
    { key: 'DELIVERED', label: 'Delivered', count: stats.delivered },
  ];

  const filtered = orders.filter(o =>
    (activeFilter === 'all' || o.order_status?.toUpperCase() === activeFilter) &&
    (!searchQ || o.order_code?.toLowerCase().includes(searchQ.toLowerCase()))
  );

  return (
    <div className="bg-slate-50 min-h-screen">
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/" className="hover:text-emerald-400">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">Received Orders</span>
          </div>
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-emerald-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <Package className="w-3.5 h-3.5" /> Seller Portal
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold">Received Orders</h1>
              <p className="text-slate-400 text-sm mt-1">Fulfill and manage orders from buyers.</p>
            </div>
            <button onClick={fetchOrders} className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
          <div className="flex items-center gap-4 mt-6 flex-wrap">
            {[
              { label: 'Total', value: stats.total, color: 'text-white', bg: 'bg-white/10' },
              { label: 'Pending', value: stats.pending, color: 'text-amber-400', bg: 'bg-amber-500/10' },
              { label: 'Shipped', value: stats.shipped, color: 'text-violet-400', bg: 'bg-violet-500/10' },
              { label: 'Delivered', value: stats.delivered, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
            ].map((s, i) => (
              <div key={i} className={`flex items-center gap-2 px-4 py-2 rounded-xl ${s.bg}`}>
                <p className={`text-xl font-extrabold ${s.color}`}>{s.value}</p>
                <p className="text-[10px] text-slate-400">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {FILTERS.map(f => (
              <button key={f.key} onClick={() => setActiveFilter(f.key)}
                className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl whitespace-nowrap border transition-all ${
                  activeFilter === f.key ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                }`}>
                {f.label}
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${activeFilter === f.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>{f.count}</span>
              </button>
            ))}
          </div>
          <div className="relative sm:ml-auto">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input type="text" placeholder="Search by order code…" value={searchQ} onChange={e => setSearchQ(e.target.value)}
              className="w-full sm:w-56 pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm" />
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">{[1,2,3].map(n => <div key={n} className="h-40 bg-white rounded-2xl border border-slate-200 animate-pulse" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-200">
            <Package className="w-12 h-12 text-slate-200 mx-auto mb-4" />
            <h3 className="text-base font-bold text-slate-600">No orders yet</h3>
            <p className="text-xs text-slate-400 mt-1">Orders will appear here when buyers purchase your products.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map(o => <OrderCard key={o.order_id} order={o} onUpdate={handleUpdate} loadingId={loadingId} />)}
          </div>
        )}
      </div>
    </div>
  );
}
