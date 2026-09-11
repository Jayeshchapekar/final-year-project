import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { equipmentApi } from '../../api/equipmentApi';
import { useAuthStore } from '../../context/useAuthStore';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import {
  Tractor, Package, CalendarCheck, IndianRupee, AlertCircle,
  CheckCircle2, Clock, XCircle, BadgeCheck, TrendingUp,
  ChevronRight, RefreshCw, Plus, ArrowRight, BarChart3,
  Users, Zap, Settings
} from 'lucide-react';

// ─── Status config ─────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  pending:     { label: 'Pending',     color: 'bg-amber-100 text-amber-700 border-amber-200',     dot: 'bg-amber-400',   icon: AlertCircle  },
  confirmed:   { label: 'Confirmed',   color: 'bg-emerald-100 text-emerald-700 border-emerald-200', dot: 'bg-emerald-400', icon: CheckCircle2 },
  in_progress: { label: 'In Progress', color: 'bg-violet-100 text-violet-700 border-violet-200',  dot: 'bg-violet-400',  icon: Clock        },
  completed:   { label: 'Completed',   color: 'bg-blue-100 text-blue-700 border-blue-200',        dot: 'bg-blue-400',    icon: BadgeCheck   },
  cancelled:   { label: 'Cancelled',   color: 'bg-red-100 text-red-700 border-red-200',           dot: 'bg-red-400',     icon: XCircle      },
  rejected:    { label: 'Rejected',    color: 'bg-slate-100 text-slate-600 border-slate-200',     dot: 'bg-slate-400',   icon: XCircle      },
};

const StatusBadge = React.memo(function StatusBadge({ status }) {
  const key = status?.toLowerCase().replace(' ', '_') || 'pending';
  const cfg = STATUS_CONFIG[key] || STATUS_CONFIG.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
});

// ─── Stat Card ─────────────────────────────────────────────────────────────────
const StatCard = React.memo(function StatCard({ label, value, icon: Icon, gradient, iconBg, textColor, suffix = '' }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-5 ${gradient} shadow-lg`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-bold text-white/70 uppercase tracking-wider mb-1">{label}</p>
          <p className={`text-3xl font-extrabold ${textColor || 'text-white'}`}>
            {value}<span className="text-lg ml-0.5">{suffix}</span>
          </p>
        </div>
        <div className={`w-12 h-12 rounded-xl ${iconBg} flex items-center justify-center`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
      {/* Decorative circle */}
      <div className="absolute -bottom-4 -right-4 w-24 h-24 rounded-full bg-white/5" />
      <div className="absolute -bottom-8 -right-8 w-32 h-32 rounded-full bg-white/5" />
    </div>
  );
});

// ─── Quick Action Card ──────────────────────────────────────────────────────────
const QuickAction = React.memo(function QuickAction({ to, icon: Icon, label, desc, color }) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-4 p-4 bg-white rounded-2xl border border-slate-200 hover:border-${color}-300 hover:shadow-md transition-all group`}
    >
      <div className={`w-11 h-11 rounded-xl bg-${color}-100 flex items-center justify-center shrink-0 group-hover:bg-${color}-200 transition-colors`}>
        <Icon className={`w-5 h-5 text-${color}-600`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-slate-800">{label}</p>
        <p className="text-xs text-slate-400 truncate">{desc}</p>
      </div>
      <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500 shrink-0" />
    </Link>
  );
});

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function OwnerDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const [equipment, setEquipment] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [eRes, bRes] = await Promise.all([
        equipmentApi.getMyEquipment().catch(() => []),
        equipmentApi.getReceivedBookings().catch(() => []),
      ]);
      setEquipment(Array.isArray(eRes) ? eRes : []);
      setBookings(Array.isArray(bRes) ? bRes : []);
    } catch {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── Computed stats (memoized) ─────────────────────────────────────────────────
  const stats = useMemo(() => ({
    totalListings: equipment.length,
    pendingRequests: bookings.filter(b => b.status?.toLowerCase() === 'pending').length,
    activeRentals: bookings.filter(b => ['confirmed', 'in_progress'].includes(b.status?.toLowerCase())).length,
    totalEarnings: bookings
      .filter(b => b.status?.toLowerCase() === 'completed')
      .reduce((sum, b) => sum + (b.total_price || 0), 0),
  }), [equipment.length, bookings]);

  const recentBookings = useMemo(() => (
    [...bookings]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 5)
  ), [bookings]);

  return (
    <div className="bg-slate-50 min-h-screen">

      {/* ── Hero Header ─────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/" className="hover:text-emerald-400 transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">Owner Dashboard</span>
          </div>

          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-emerald-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <BarChart3 className="w-3.5 h-3.5" /> Owner Portal
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold">
                Welcome back, <span className="text-emerald-400">{user?.first_name || 'Owner'}</span>!
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                Manage your equipment listings and track rental bookings from one place.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={fetchData}
                className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
              <Link
                to="/owner/equipment"
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-900/30 transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> Add Equipment
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* ── Stats Grid ──────────────────────────────────────────────────────── */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1,2,3,4].map(n => (
              <div key={n} className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse shadow-sm" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Listings"
              value={stats.totalListings}
              icon={Tractor}
              gradient="bg-gradient-to-br from-emerald-600 to-teal-600"
              iconBg="bg-white/20"
            />
            <StatCard
              label="Pending Requests"
              value={stats.pendingRequests}
              icon={AlertCircle}
              gradient="bg-gradient-to-br from-amber-500 to-orange-500"
              iconBg="bg-white/20"
            />
            <StatCard
              label="Active Rentals"
              value={stats.activeRentals}
              icon={Zap}
              gradient="bg-gradient-to-br from-violet-600 to-purple-600"
              iconBg="bg-white/20"
            />
            <StatCard
              label="Total Earnings"
              value={formatCurrency(stats.totalEarnings)}
              icon={IndianRupee}
              gradient="bg-gradient-to-br from-blue-600 to-indigo-600"
              iconBg="bg-white/20"
            />
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">

          {/* ── Quick Actions ──────────────────────────────────────────────────── */}
          <div className="lg:col-span-1 space-y-3">
            <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">Quick Actions</h2>
            <QuickAction
              to="/owner/equipment"
              icon={Tractor}
              label="My Equipment"
              desc="Manage listings & add new"
              color="emerald"
            />
            <QuickAction
              to="/owner/bookings/received"
              icon={CalendarCheck}
              label="Received Bookings"
              desc="Accept, reject & manage requests"
              color="amber"
            />
            <QuickAction
              to="/profile"
              icon={Settings}
              label="Account Settings"
              desc="Update your profile & KYC"
              color="slate"
            />

            {/* Pending alert */}
            {stats.pendingRequests > 0 && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <p className="text-xs font-bold text-amber-800">Action Required</p>
                </div>
                <p className="text-xs text-amber-700 leading-relaxed">
                  You have <strong>{stats.pendingRequests}</strong> pending booking{stats.pendingRequests > 1 ? 's' : ''} waiting for your response.
                </p>
                <Link
                  to="/owner/bookings/received"
                  className="inline-flex items-center gap-1 mt-2 text-xs font-bold text-amber-700 hover:text-amber-900"
                >
                  Review now <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            )}
          </div>

          {/* ── Recent Bookings ────────────────────────────────────────────────── */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">Recent Booking Requests</h2>
              <Link
                to="/owner/bookings/received"
                className="text-xs text-emerald-600 font-bold hover:underline flex items-center gap-1"
              >
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1,2,3].map(n => (
                  <div key={n} className="h-16 rounded-2xl bg-white border border-slate-200 animate-pulse" />
                ))}
              </div>
            ) : recentBookings.length === 0 ? (
              <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-slate-200">
                <CalendarCheck className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                <p className="text-sm font-bold text-slate-500">No bookings yet</p>
                <p className="text-xs text-slate-400 mt-1">Add your equipment to start receiving rental requests.</p>
                <Link
                  to="/owner/equipment"
                  className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/20 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Equipment
                </Link>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                {recentBookings.map((b, i) => (
                  <div
                    key={b.id}
                    className={`flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 transition-colors ${i < recentBookings.length - 1 ? 'border-b border-slate-100' : ''}`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center border border-emerald-200 shrink-0">
                      <Tractor className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">
                        {b.equipment?.equipment_name || 'Equipment'}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {b.renter?.first_name || 'Farmer'} · {b.booking_start ? formatDate(b.booking_start) : '—'}
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                    <Link
                      to="/owner/bookings/received"
                      className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-700"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Equipment Snapshot ──────────────────────────────────────────────── */}
        {!loading && equipment.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">Your Equipment Listings</h2>
              <Link to="/owner/equipment" className="text-xs text-emerald-600 font-bold hover:underline flex items-center gap-1">
                Manage all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {equipment.slice(0, 3).map(eq => (
                <div key={eq.id} className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-md transition-all">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center border border-emerald-200">
                      <Tractor className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{eq.equipment_name}</p>
                      <p className="text-[10px] text-slate-400">{eq.brand_name}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${eq.status === 'AVAILABLE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                      {eq.status || 'AVAILABLE'}
                    </span>
                    <Link
                      to={`/owner/equipment/${eq.id}/availability`}
                      className="text-[10px] text-emerald-600 font-bold hover:underline"
                    >
                      Manage slots →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
