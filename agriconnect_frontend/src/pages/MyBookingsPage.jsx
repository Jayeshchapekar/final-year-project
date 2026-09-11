import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { equipmentApi } from '../api/equipmentApi';
import { formatCurrency, formatDate } from '../utils/formatters';
import { useAuthStore } from '../context/useAuthStore';
import { toast } from 'react-hot-toast';
import WriteReviewModal from '../components/reviews/WriteReviewModal';
import {
  Tractor, Calendar, Clock, MapPin, CheckCircle2, XCircle,
  AlertCircle, Loader2, ArrowRight, ChevronRight, Phone,
  Star, ShieldCheck, RefreshCw, Filter, Search, FileText,
  TrendingUp, Package, BadgeCheck, User, Zap, Eye
} from 'lucide-react';

// ─── Status config ────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  pending:   { label: 'Pending',   color: 'bg-amber-100 text-amber-700 border-amber-200',   icon: AlertCircle,    dot: 'bg-amber-400' },
  confirmed: { label: 'Confirmed', color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: CheckCircle2, dot: 'bg-emerald-400' },
  completed: { label: 'Completed', color: 'bg-blue-100 text-blue-700 border-blue-200',       icon: BadgeCheck,     dot: 'bg-blue-400' },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-700 border-red-200',          icon: XCircle,        dot: 'bg-red-400' },
  rejected:  { label: 'Rejected',  color: 'bg-slate-100 text-slate-600 border-slate-200',    icon: XCircle,        dot: 'bg-slate-400' },
};

// ─── Status Badge ─────────────────────────────────────────────────────────────
const StatusBadge = React.memo(function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status?.toLowerCase()] || STATUS_CONFIG.pending;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
});

// ─── Stats Card ───────────────────────────────────────────────────────────────
const StatCard = React.memo(function StatCard({ label, value, icon: Icon, color, bg, border }) {
  return (
    <div className={`flex items-center gap-4 p-4 bg-white rounded-2xl border ${border} shadow-sm hover:shadow-md transition-all`}>
      <div className={`w-11 h-11 rounded-xl ${bg} ${color} flex items-center justify-center shrink-0`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className={`text-2xl font-extrabold ${color}`}>{value}</p>
        <p className="text-xs text-slate-500 font-semibold mt-0.5">{label}</p>
      </div>
    </div>
  );
});

// ─── Booking Card ─────────────────────────────────────────────────────────────
const BookingCard = React.memo(function BookingCard({ booking, services, onCancel }) {
  const [expanded, setExpanded] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const status = booking.status?.toLowerCase() || 'pending';
  const canCancel = status === 'pending';

  const svc = services.find(s => s.id === booking.service_id);
  const hours = booking.booking_start && booking.booking_end
    ? ((new Date(booking.booking_end) - new Date(booking.booking_start)) / 3600000).toFixed(1)
    : null;

  return (
    <div className={`bg-white rounded-2xl border shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden ${
      status === 'pending' ? 'border-amber-200' :
      status === 'confirmed' ? 'border-emerald-200' :
      status === 'completed' ? 'border-blue-200' : 'border-slate-200'
    }`}>
      {/* Top accent line */}
      <div className={`h-1 w-full ${
        status === 'pending' ? 'bg-amber-400' :
        status === 'confirmed' ? 'bg-emerald-500' :
        status === 'completed' ? 'bg-blue-500' : 'bg-slate-300'
      }`} />

      <div className="p-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          {/* Equipment Info */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center shrink-0 border border-emerald-200">
              <Tractor className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-slate-900">
                {booking.equipment?.equipment_name || 'Agricultural Equipment'}
              </p>
              <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider mt-0.5">
                {booking.equipment?.brand_name || 'AgriConnect Certified'}
              </p>
              <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                <MapPin className="w-3 h-3" />
                {booking.equipment?.district || 'Nearby District'}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <StatusBadge status={status} />
            <p className="text-[10px] text-slate-400">
              Booking #{booking.id?.toString().slice(-6).toUpperCase() || 'N/A'}
            </p>
          </div>
        </div>

        {/* Time & Service Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-100">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Start</p>
            <p className="text-xs font-semibold text-slate-700 mt-0.5 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-emerald-500" />
              {booking.booking_start ? formatDate(booking.booking_start) : '—'}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">End</p>
            <p className="text-xs font-semibold text-slate-700 mt-0.5 flex items-center gap-1">
              <Clock className="w-3 h-3 text-emerald-500" />
              {booking.booking_end ? formatDate(booking.booking_end) : '—'}
            </p>
          </div>
          {svc && (
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Service</p>
              <p className="text-xs font-semibold text-slate-700 mt-0.5">{svc.service_name}</p>
            </div>
          )}
        </div>

        {/* Operator & Hours */}
        {(booking.operator_selected || hours) && (
          <div className="flex items-center gap-4 mt-3 text-xs">
            {hours && (
              <span className="flex items-center gap-1 text-slate-500">
                <Clock className="w-3.5 h-3.5 text-teal-500" /> {hours} hrs
              </span>
            )}
            {booking.operator_selected && (
              <span className="flex items-center gap-1 text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100 font-semibold">
                <User className="w-3 h-3" /> Operator Included
              </span>
            )}
          </div>
        )}

        {/* Notes (expandable) */}
        {booking.booking_note && (
          <div className="mt-3">
            <button
              onClick={() => setExpanded(e => !e)}
              className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 hover:underline"
            >
              <FileText className="w-3 h-3" />
              {expanded ? 'Hide Notes' : 'View Notes'}
            </button>
            {expanded && (
              <p className="text-xs text-slate-500 mt-2 bg-slate-50 rounded-xl p-3 border border-slate-100 leading-relaxed">
                {booking.booking_note}
              </p>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100">
          <Link
            to={`/equipment/${booking.equipment_id}`}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
          >
            <Eye className="w-3.5 h-3.5" /> View Equipment
          </Link>
          {canCancel && (
            <button
              onClick={() => onCancel(booking.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-xl transition-colors border border-red-100"
            >
              <XCircle className="w-3.5 h-3.5" /> Cancel
            </button>
          )}
          {status === 'completed' && (
            <button
              onClick={() => setReviewModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold rounded-xl transition-colors border border-amber-100 ml-auto"
            >
              <Star className="w-3.5 h-3.5" /> Rate &amp; Review
            </button>
          )}
        </div>
      </div>

      {/* Write Review Modal — opens when Rate & Review is clicked */}
      <WriteReviewModal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        reviewType="EQUIPMENT"
        referenceId={booking.equipment_id}
        itemName={booking.equipment?.equipment_name || 'Equipment'}
        onReviewSubmitted={() => setReviewModalOpen(false)}
      />
    </div>
  );
});

// ─── Empty State ──────────────────────────────────────────────────────────────
const EmptyState = React.memo(function EmptyState({ filter }) {
  return (
    <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-200">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 flex items-center justify-center mx-auto mb-4 border border-emerald-100">
        <Calendar className="w-8 h-8 text-emerald-300" />
      </div>
      <h3 className="text-base font-bold text-slate-700">
        {filter !== 'all' ? `No ${filter} bookings` : 'No bookings yet'}
      </h3>
      <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed">
        {filter !== 'all'
          ? `You don't have any ${filter} bookings at the moment.`
          : 'Start by browsing available equipment and making your first booking!'}
      </p>
      <Link
        to="/equipment"
        className="inline-flex items-center gap-2 mt-5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/20 transition-all hover:scale-105"
      >
        Browse Equipment <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
});

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function MyBookingsPage() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQ, setSearchQ] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, sRes] = await Promise.all([
        equipmentApi.getMyBookings(),
        equipmentApi.getServices().catch(() => []),
      ]);
      setBookings(Array.isArray(bRes) ? bRes : []);
      setServices(Array.isArray(sRes) ? sRes : []);
    } catch {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCancel = useCallback(async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await equipmentApi.updateBookingStatus(bookingId, { status: 'cancelled' });
      toast.success('Booking cancelled');
      fetchData();
    } catch {
      // handled by interceptor
    }
  }, [fetchData]);

  // ── Filter & search (Memoized) ──────────────────────────────────
  const filtered = useMemo(() => {
    const q = searchQ.toLowerCase().trim();
    return bookings.filter(b => {
      const matchFilter = activeFilter === 'all' || b.status?.toLowerCase() === activeFilter;
      const matchSearch = !q ||
        b.equipment?.equipment_name?.toLowerCase().includes(q) ||
        b.equipment?.brand_name?.toLowerCase().includes(q);
      return matchFilter && matchSearch;
    });
  }, [bookings, activeFilter, searchQ]);

  // ── Stats (Memoized) ───────────────────────────────────────────
  const stats = useMemo(() => ({
    total: bookings.length,
    pending: bookings.filter(b => b.status?.toLowerCase() === 'pending').length,
    confirmed: bookings.filter(b => b.status?.toLowerCase() === 'confirmed').length,
    completed: bookings.filter(b => b.status?.toLowerCase() === 'completed').length,
  }), [bookings]);

  const FILTERS = useMemo(() => [
    { key: 'all', label: 'All Bookings', count: stats.total },
    { key: 'pending', label: 'Pending', count: stats.pending },
    { key: 'confirmed', label: 'Confirmed', count: stats.confirmed },
    { key: 'completed', label: 'Completed', count: stats.completed },
  ], [stats]);

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* ── Header Banner ────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/" className="hover:text-emerald-400 transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">My Bookings</span>
          </div>
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-emerald-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <Calendar className="w-3.5 h-3.5" /> Booking History
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold">My Equipment Bookings</h1>
              <p className="text-slate-400 text-sm mt-1">
                Welcome back, <span className="text-emerald-400 font-semibold">{user?.first_name || 'Farmer'}</span>!
                Track all your equipment rental requests here.
              </p>
            </div>
            <button
              onClick={fetchData}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all backdrop-blur-sm"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
            {[
              { label: 'Total Bookings', value: stats.total, icon: Package, color: 'text-white', bg: 'bg-white/10', border: 'border-white/10' },
              { label: 'Pending', value: stats.pending, icon: AlertCircle, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
              { label: 'Confirmed', value: stats.confirmed, icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
              { label: 'Completed', value: stats.completed, icon: BadgeCheck, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
            ].map((s, i) => (
              <div key={i} className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${s.border} ${s.bg}`}>
                <s.icon className={`w-5 h-5 ${s.color} shrink-0`} />
                <div>
                  <p className={`text-xl font-extrabold ${s.color}`}>{s.value}</p>
                  <p className="text-[10px] text-slate-400 font-medium">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* ── Filter + Search Bar ───────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
          {/* Filter pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {FILTERS.map(f => (
              <button
                key={f.key}
                onClick={() => setActiveFilter(f.key)}
                className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl whitespace-nowrap border transition-all ${
                  activeFilter === f.key
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                }`}
              >
                {f.label}
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                  activeFilter === f.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                }`}>{f.count}</span>
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative sm:ml-auto">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by equipment name..."
              value={searchQ}
              onChange={e => setSearchQ(e.target.value)}
              className="w-full sm:w-64 pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all shadow-sm"
            />
          </div>
        </div>

        {/* ── Bookings List ─────────────────────────────────────────── */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(n => (
              <div key={n} className="h-44 bg-white rounded-2xl border border-slate-200 animate-pulse shadow-sm" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState filter={activeFilter} />
        ) : (
          <div className="space-y-4">
            {filtered.map(booking => (
              <BookingCard
                key={booking.id}
                booking={booking}
                services={services}
                onCancel={handleCancel}
              />
            ))}
          </div>
        )}

        {/* ── Browse More CTA ───────────────────────────────────────── */}
        {!loading && bookings.length > 0 && (
          <div className="mt-8 text-center">
            <Link
              to="/equipment"
              className="inline-flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-700 text-sm font-bold rounded-xl transition-all shadow-sm hover:shadow-md"
            >
              <Tractor className="w-4 h-4 text-emerald-500" />
              Book More Equipment
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

      </div>
    </div>
  );
}
