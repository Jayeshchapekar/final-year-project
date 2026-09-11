import React, { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { Link } from 'react-router-dom';
import { equipmentApi } from '../../api/equipmentApi';
import { formatDate, formatCurrency } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import {
  Tractor, CalendarCheck, ChevronRight, RefreshCw, CheckCircle2,
  XCircle, AlertCircle, Clock, BadgeCheck, X, Loader2, FileText,
  User, Calendar, IndianRupee, ArrowRight, Search, Filter,
  CheckCheck, PlayCircle, Ban
} from 'lucide-react';

// ─── Status config ─────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  pending:     { label: 'Pending',     color: 'bg-amber-100 text-amber-700 border-amber-200',     dot: 'bg-amber-400',   icon: AlertCircle,  accent: 'amber'   },
  confirmed:   { label: 'Confirmed',   color: 'bg-emerald-100 text-emerald-700 border-emerald-200', dot: 'bg-emerald-400', icon: CheckCircle2, accent: 'emerald' },
  in_progress: { label: 'In Progress', color: 'bg-violet-100 text-violet-700 border-violet-200',  dot: 'bg-violet-400',  icon: Clock,        accent: 'violet'  },
  completed:   { label: 'Completed',   color: 'bg-blue-100 text-blue-700 border-blue-200',        dot: 'bg-blue-400',    icon: BadgeCheck,   accent: 'blue'    },
  cancelled:   { label: 'Cancelled',   color: 'bg-red-100 text-red-700 border-red-200',           dot: 'bg-red-400',     icon: XCircle,      accent: 'red'     },
  rejected:    { label: 'Rejected',    color: 'bg-slate-100 text-slate-600 border-slate-200',     dot: 'bg-slate-400',   icon: XCircle,      accent: 'slate'   },
};

function getStatusKey(status) {
  return status?.toLowerCase().replace(/ /g, '_') || 'pending';
}

const StatusBadge = memo(function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[getStatusKey(status)] || STATUS_CONFIG.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
});

// ─── Status History Timeline Modal ─────────────────────────────────────────────
const StatusTimelineModal = memo(function StatusTimelineModal({ bookingId, onClose }) {
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await equipmentApi.getBookingDetail(bookingId);
        setBooking(res);
      } catch {
        toast.error('Failed to load booking details');
        onClose();
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [bookingId, onClose]);

  const history = booking?.status_history || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Status History</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Booking #{bookingId?.toString().slice(-6).toUpperCase()}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-10">
              <FileText className="w-10 h-10 text-slate-200 mx-auto mb-3" />
              <p className="text-sm text-slate-500 font-semibold">No history recorded yet</p>
            </div>
          ) : (
            <div className="relative">
              {/* Vertical line */}
              <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-slate-100" />

              <div className="space-y-5 pl-10">
                {history.map((h, i) => {
                  const cfg = STATUS_CONFIG[getStatusKey(h.status)] || STATUS_CONFIG.pending;
                  const Icon = cfg.icon;
                  return (
                    <div key={i} className="relative">
                      {/* Timeline dot */}
                      <div className={`absolute -left-[30px] w-5 h-5 rounded-full border-2 border-white flex items-center justify-center ${cfg.dot} shadow-sm`}>
                        <Icon className="w-2.5 h-2.5 text-white" />
                      </div>

                      <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <StatusBadge status={h.status} />
                          <p className="text-[10px] text-slate-400 whitespace-nowrap">
                            {h.changed_at ? formatDate(h.changed_at) : '—'}
                          </p>
                        </div>
                        {h.changed_by_name && (
                          <p className="text-xs text-slate-600 flex items-center gap-1 mt-1">
                            <User className="w-3 h-3 text-slate-400" />
                            {h.changed_by_name}
                          </p>
                        )}
                        {h.remarks && (
                          <p className="text-xs text-slate-500 mt-1.5 italic leading-relaxed">
                            "{h.remarks}"
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

// ─── Action buttons by status ───────────────────────────────────────────────────
const ActionButtons = memo(function ActionButtons({ booking, onAction, loadingId }) {
  const status = getStatusKey(booking.status);
  const isLoading = loadingId === booking.id;

  const btn = (label, newStatus, Icon, style) => (
    <button
      onClick={() => onAction(booking.id, newStatus)}
      disabled={isLoading}
      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border transition-all disabled:opacity-50 ${style}`}
    >
      {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Icon className="w-3.5 h-3.5" />}
      {label}
    </button>
  );

  if (status === 'pending') return (
    <div className="flex gap-2">
      {btn('Confirm', 'CONFIRMED', CheckCheck, 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200')}
      {btn('Reject',  'REJECTED',  Ban,        'bg-red-50 hover:bg-red-100 text-red-600 border-red-200')}
    </div>
  );

  if (status === 'confirmed') return (
    <div className="flex gap-2">
      {btn('Start Work', 'IN_PROGRESS', PlayCircle, 'bg-violet-50 hover:bg-violet-100 text-violet-700 border-violet-200')}
    </div>
  );

  if (status === 'in_progress') return (
    <div className="flex gap-2">
      {btn('Mark Completed', 'COMPLETED', BadgeCheck, 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200')}
    </div>
  );

  return null; // terminal states
});

// ─── Booking Card ──────────────────────────────────────────────────────────────
const BookingCard = memo(function BookingCard({ booking, onAction, loadingId, onViewLog }) {
  const [expanded, setExpanded] = useState(false);
  const status = getStatusKey(booking.status);
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;

  const accentMap = {
    pending: 'bg-amber-400', confirmed: 'bg-emerald-500',
    in_progress: 'bg-violet-500', completed: 'bg-blue-500',
    cancelled: 'bg-red-400', rejected: 'bg-slate-300',
  };

  return (
    <div className={`bg-white rounded-2xl border shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden ${cfg.color.includes('amber') ? 'border-amber-200' : cfg.color.includes('emerald') ? 'border-emerald-200' : cfg.color.includes('violet') ? 'border-violet-200' : 'border-slate-200'}`}>
      {/* Accent bar */}
      <div className={`h-1 w-full ${accentMap[status] || 'bg-slate-300'}`} />

      <div className="p-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          {/* Equipment + Farmer */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center border border-emerald-200 shrink-0">
              <Tractor className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-slate-900">
                {booking.equipment?.equipment_name || 'Equipment'}
              </p>
              <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider mt-0.5">
                {booking.equipment?.brand_name || '—'}
              </p>
              <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                <User className="w-3 h-3" />
                {booking.renter?.first_name || 'Farmer'} {booking.renter?.last_name || ''}
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <StatusBadge status={booking.status} />
            <p className="text-[10px] text-slate-400">
              #{booking.id?.toString().slice(-6).toUpperCase()}
            </p>
          </div>
        </div>

        {/* Dates + price row */}
        <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-100">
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
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Amount</p>
            <p className="text-xs font-extrabold text-emerald-600 mt-0.5">
              {formatCurrency(booking.total_cost || 0)}
            </p>
          </div>
        </div>

        {/* Notes */}
        {booking.booking_note && (
          <div className="mt-3">
            <button
              onClick={() => setExpanded(e => !e)}
              className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 hover:underline"
            >
              <FileText className="w-3 h-3" />
              {expanded ? 'Hide Notes' : 'View Booking Note'}
            </button>
            {expanded && (
              <p className="text-xs text-slate-500 mt-2 bg-slate-50 rounded-xl p-3 border border-slate-100 leading-relaxed">
                {booking.booking_note}
              </p>
            )}
          </div>
        )}

        {/* Action Row */}
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100 flex-wrap">
          <ActionButtons booking={booking} onAction={onAction} loadingId={loadingId} />
          <button
            onClick={() => onViewLog(booking.id)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors ml-auto"
          >
            <FileText className="w-3.5 h-3.5" /> View Log
          </button>
        </div>
      </div>
    </div>
  );
});

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function ReceivedBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingId, setLoadingId] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQ, setSearchQ] = useState('');
  const [timelineId, setTimelineId] = useState(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await equipmentApi.getReceivedBookings();
      setBookings(Array.isArray(res) ? res : []);
    } catch {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchBookings(); }, [fetchBookings]);

  const handleAction = useCallback(async (bookingId, newStatus) => {
    setLoadingId(bookingId);
    try {
      await equipmentApi.updateBookingStatus(bookingId, { status: newStatus });
      toast.success(`Booking ${newStatus.toLowerCase()}!`);
      fetchBookings();
    } catch {
      // handled by interceptor
    } finally {
      setLoadingId(null);
    }
  }, [fetchBookings]);

  // ── Stats ─────────────────────────────────────────────────────────────────────
  const stats = useMemo(() => ({
    total: bookings.length,
    pending: bookings.filter(b => getStatusKey(b.status) === 'pending').length,
    confirmed: bookings.filter(b => getStatusKey(b.status) === 'confirmed').length,
    in_progress: bookings.filter(b => getStatusKey(b.status) === 'in_progress').length,
    completed: bookings.filter(b => getStatusKey(b.status) === 'completed').length,
  }), [bookings]);

  const FILTERS = useMemo(() => [
    { key: 'all',         label: 'All',         count: stats.total },
    { key: 'pending',     label: 'Pending',      count: stats.pending },
    { key: 'confirmed',   label: 'Confirmed',    count: stats.confirmed },
    { key: 'in_progress', label: 'In Progress',  count: stats.in_progress },
    { key: 'completed',   label: 'Completed',    count: stats.completed },
  ], [stats]);

  const filtered = useMemo(() => bookings.filter(b => {
    const matchFilter = activeFilter === 'all' || getStatusKey(b.status) === activeFilter;
    const matchSearch = !searchQ ||
      b.equipment?.equipment_name?.toLowerCase().includes(searchQ.toLowerCase()) ||
      b.renter?.first_name?.toLowerCase().includes(searchQ.toLowerCase());
    return matchFilter && matchSearch;
  }), [bookings, activeFilter, searchQ]);

  return (
    <div className="bg-slate-50 min-h-screen">

      {/* ── Header ─────────────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/" className="hover:text-emerald-400">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <Link to="/owner/dashboard" className="hover:text-emerald-400">Owner Dashboard</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">Received Bookings</span>
          </div>
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-emerald-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <CalendarCheck className="w-3.5 h-3.5" /> Booking Management
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold">Received Booking Requests</h1>
              <p className="text-slate-400 text-sm mt-1">
                Accept, reject, and manage all rental requests for your equipment.
              </p>
            </div>
            <button onClick={fetchBookings} className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6">
            {[
              { label: 'Total',       value: stats.total,       color: 'text-white',         bg: 'bg-white/10',            border: 'border-white/10'    },
              { label: 'Pending',     value: stats.pending,     color: 'text-amber-400',     bg: 'bg-amber-500/10',        border: 'border-amber-500/20'   },
              { label: 'Confirmed',   value: stats.confirmed,   color: 'text-emerald-400',   bg: 'bg-emerald-500/10',      border: 'border-emerald-500/20' },
              { label: 'In Progress', value: stats.in_progress, color: 'text-violet-400',    bg: 'bg-violet-500/10',       border: 'border-violet-500/20'  },
              { label: 'Completed',   value: stats.completed,   color: 'text-blue-400',      bg: 'bg-blue-500/10',         border: 'border-blue-500/20'    },
            ].map((s, i) => (
              <div key={i} className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${s.border} ${s.bg}`}>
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

        {/* ── Filter + Search ───────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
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
          <div className="relative sm:ml-auto">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by equipment or farmer..."
              value={searchQ}
              onChange={e => setSearchQ(e.target.value)}
              className="w-full sm:w-64 pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
            />
          </div>
        </div>

        {/* ── Booking List ──────────────────────────────────────────────────────── */}
        {loading ? (
          <div className="space-y-4">
            {[1,2,3].map(n => (
              <div key={n} className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse shadow-sm" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-200">
            <CalendarCheck className="w-10 h-10 text-slate-200 mx-auto mb-3" />
            <p className="text-base font-bold text-slate-600">
              {activeFilter !== 'all' ? `No ${activeFilter} bookings` : 'No bookings received yet'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {activeFilter !== 'all' ? 'Switch filter to see other bookings.' : 'Farmers will send requests once you list your equipment.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map(b => (
              <BookingCard
                key={b.id}
                booking={b}
                onAction={handleAction}
                loadingId={loadingId}
                onViewLog={setTimelineId}
              />
            ))}
          </div>
        )}
      </div>

      {/* Status Timeline Modal */}
      {timelineId && (
        <StatusTimelineModal bookingId={timelineId} onClose={() => setTimelineId(null)} />
      )}
    </div>
  );
}
