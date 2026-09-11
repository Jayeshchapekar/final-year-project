import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { equipmentApi } from '../../api/equipmentApi';
import { marketplaceApi } from '../../api/marketplaceApi';
import { weatherApi } from '../../api/weatherApi';
import { useAuthStore } from '../../context/useAuthStore';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import {
  Tractor, ShoppingBag, CalendarCheck, IndianRupee, AlertCircle,
  CheckCircle2, Clock, XCircle, BadgeCheck, CloudSun,
  ChevronRight, RefreshCw, ArrowRight, Sprout,
  Thermometer, Droplets, Wind, Eye, Leaf,
  TrendingUp, MessageSquare, Star, CreditCard,
  ShoppingCart, Stethoscope, Sun, CloudRain, Cloud, Snowflake,
  MapPin, Package
} from 'lucide-react';

// ─── Booking Status Config ──────────────────────────────────────────────────────
const STATUS_CONFIG = {
  pending:     { label: 'Pending',     color: 'bg-amber-100 text-amber-700 border-amber-200',     dot: 'bg-amber-400',   icon: AlertCircle  },
  confirmed:   { label: 'Confirmed',   color: 'bg-emerald-100 text-emerald-700 border-emerald-200', dot: 'bg-emerald-400', icon: CheckCircle2 },
  in_progress: { label: 'In Progress', color: 'bg-violet-100 text-violet-700 border-violet-200',  dot: 'bg-violet-400',  icon: Clock        },
  completed:   { label: 'Completed',   color: 'bg-blue-100 text-blue-700 border-blue-200',        dot: 'bg-blue-400',    icon: BadgeCheck   },
  cancelled:   { label: 'Cancelled',   color: 'bg-red-100 text-red-700 border-red-200',           dot: 'bg-red-400',     icon: XCircle      },
  rejected:    { label: 'Rejected',    color: 'bg-slate-100 text-slate-600 border-slate-200',     dot: 'bg-slate-400',   icon: XCircle      },
};

const ORDER_STATUS_CONFIG = {
  pending:     { label: 'Pending',     color: 'bg-amber-100 text-amber-700 border-amber-200',     dot: 'bg-amber-400'   },
  confirmed:   { label: 'Confirmed',   color: 'bg-blue-100 text-blue-700 border-blue-200',        dot: 'bg-blue-400'    },
  shipped:     { label: 'Shipped',     color: 'bg-violet-100 text-violet-700 border-violet-200',  dot: 'bg-violet-400'  },
  delivered:   { label: 'Delivered',   color: 'bg-emerald-100 text-emerald-700 border-emerald-200', dot: 'bg-emerald-400' },
  cancelled:   { label: 'Cancelled',   color: 'bg-red-100 text-red-700 border-red-200',           dot: 'bg-red-400'     },
};

const StatusBadge = React.memo(function StatusBadge({ status, configMap = STATUS_CONFIG }) {
  const key = status?.toLowerCase().replace(/\s+/g, '_') || 'pending';
  const cfg = configMap[key] || configMap.pending || Object.values(configMap)[0];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
});

// ─── Stat Card ──────────────────────────────────────────────────────────────────
const StatCard = React.memo(function StatCard({ label, value, icon: Icon, gradient, iconBg, suffix = '' }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-5 ${gradient} shadow-lg`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-bold text-white/70 uppercase tracking-wider mb-1">{label}</p>
          <p className="text-3xl font-extrabold text-white">
            {value}<span className="text-lg ml-0.5">{suffix}</span>
          </p>
        </div>
        <div className={`w-12 h-12 rounded-xl ${iconBg} flex items-center justify-center`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
      {/* Decorative circles */}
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

// ─── Weather Icon Selector ──────────────────────────────────────────────────────
const WeatherIcon = React.memo(function WeatherIcon({ condition, className = 'w-8 h-8' }) {
  const c = (condition || '').toLowerCase();
  if (c.includes('rain') || c.includes('drizzle')) return <CloudRain className={`${className} text-blue-500`} />;
  if (c.includes('cloud') || c.includes('overcast')) return <Cloud className={`${className} text-slate-400`} />;
  if (c.includes('snow') || c.includes('sleet')) return <Snowflake className={`${className} text-cyan-400`} />;
  if (c.includes('clear') || c.includes('sunny')) return <Sun className={`${className} text-amber-400`} />;
  if (c.includes('haze') || c.includes('mist') || c.includes('fog')) return <Eye className={`${className} text-slate-400`} />;
  return <CloudSun className={`${className} text-amber-500`} />;
});

// ─── Greeting Helper ────────────────────────────────────────────────────────────
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 5) return 'Good Night';
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  if (hour < 21) return 'Good Evening';
  return 'Good Night';
}

// ─── Main Farmer Dashboard ──────────────────────────────────────────────────────
export default function FarmerDashboardPage() {
  const user = useAuthStore((s) => s.user);

  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [weatherLoading, setWeatherLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, oRes] = await Promise.all([
        equipmentApi.getMyBookings().catch(() => []),
        marketplaceApi.getMyOrders().catch(() => []),
      ]);
      setBookings(Array.isArray(bRes) ? bRes : (bRes?.items || bRes?.data || []));
      setOrders(Array.isArray(oRes) ? oRes : (oRes?.items || oRes?.data || []));
    } catch {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchWeather = useCallback(async () => {
    setWeatherLoading(true);
    try {
      const wRes = await weatherApi.getCurrentWeather({ city: 'Delhi' });
      setWeather(wRes);
    } catch {
      // Weather is non-critical — silently skip
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    fetchWeather();
  }, [fetchData, fetchWeather]);

  // ── Computed stats (memoized) ─────────────────────────────────────────────────
  const stats = useMemo(() => {
    const bookingsList = Array.isArray(bookings) ? bookings : [];
    const ordersList = Array.isArray(orders) ? orders : [];
    return {
      activeBookings: bookingsList.filter(b =>
        ['pending', 'confirmed', 'in_progress'].includes(b.status?.toLowerCase())
      ).length,
      completedBookings: bookingsList.filter(b => b.status?.toLowerCase() === 'completed').length,
      totalOrders: ordersList.length,
      totalSpent: [
        ...bookingsList.filter(b => b.status?.toLowerCase() === 'completed').map(b => b.total_price || 0),
        ...ordersList.filter(o => o.status?.toLowerCase() === 'delivered').map(o => o.total_amount || o.total_price || 0),
      ].reduce((sum, v) => sum + v, 0),
    };
  }, [bookings, orders]);

  const recentBookings = useMemo(() => {
    const bookingsList = Array.isArray(bookings) ? bookings : [];
    return [...bookingsList]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 5);
  }, [bookings]);

  const recentOrders = useMemo(() => {
    const ordersList = Array.isArray(orders) ? orders : [];
    return [...ordersList]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 4);
  }, [orders]);

  const greeting = useMemo(() => getGreeting(), []);

  return (
    <div className="bg-slate-50 min-h-screen">

      {/* ── Hero Header ──────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/" className="hover:text-emerald-400 transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">My Dashboard</span>
          </div>

          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-emerald-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <Sprout className="w-3.5 h-3.5" /> Farmer Dashboard
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold">
                {greeting}, <span className="text-emerald-400">{user?.first_name || 'Farmer'}</span>!
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                Track your equipment bookings, marketplace orders, and get farming insights — all in one place.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { fetchData(); fetchWeather(); }}
                className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
              <Link
                to="/equipment"
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-900/30 transition-all"
              >
                <Tractor className="w-3.5 h-3.5" /> Rent Equipment
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* ── Stats Grid ───────────────────────────────────────────────────────── */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(n => (
              <div key={n} className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse shadow-sm" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Active Bookings"
              value={stats.activeBookings}
              icon={CalendarCheck}
              gradient="bg-gradient-to-br from-emerald-600 to-teal-600"
              iconBg="bg-white/20"
            />
            <StatCard
              label="Completed Rentals"
              value={stats.completedBookings}
              icon={BadgeCheck}
              gradient="bg-gradient-to-br from-blue-600 to-indigo-600"
              iconBg="bg-white/20"
            />
            <StatCard
              label="Marketplace Orders"
              value={stats.totalOrders}
              icon={ShoppingBag}
              gradient="bg-gradient-to-br from-violet-600 to-purple-600"
              iconBg="bg-white/20"
            />
            <StatCard
              label="Total Spent"
              value={formatCurrency(stats.totalSpent)}
              icon={IndianRupee}
              gradient="bg-gradient-to-br from-amber-500 to-orange-500"
              iconBg="bg-white/20"
            />
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">

          {/* ── Left Column: Quick Actions + Weather ─────────────────────────── */}
          <div className="lg:col-span-1 space-y-6">

            {/* Quick Actions */}
            <div className="space-y-3">
              <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">Quick Actions</h2>
              <QuickAction
                to="/equipment"
                icon={Tractor}
                label="Browse Equipment"
                desc="Find tractors, harvesters & more"
                color="emerald"
              />
              <QuickAction
                to="/marketplace"
                icon={ShoppingCart}
                label="Agri-Marketplace"
                desc="Seeds, fertilizers & pesticides"
                color="violet"
              />
              <QuickAction
                to="/my-bookings"
                icon={CalendarCheck}
                label="My Bookings"
                desc="View all your rental bookings"
                color="blue"
              />
              <QuickAction
                to="/my-orders"
                icon={Package}
                label="My Orders"
                desc="Track your marketplace orders"
                color="amber"
              />
              <QuickAction
                to="/crop-doctor"
                icon={Stethoscope}
                label="AI Crop Doctor"
                desc="Detect diseases with AI"
                color="rose"
              />
              <QuickAction
                to="/crop-calendar"
                icon={CalendarCheck}
                label="Crop Calendar"
                desc="Stage timelines & spray triggers"
                color="teal"
              />
              <QuickAction
                to="/mandi"
                icon={TrendingUp}
                label="Mandi Rates"
                desc="Live market prices & arbitrage"
                color="orange"
              />
            </div>

            {/* Weather Widget */}
            <div className="bg-gradient-to-br from-sky-600 to-blue-700 rounded-2xl p-5 text-white shadow-lg relative overflow-hidden">
              <div className="absolute -top-6 -right-6 w-28 h-28 rounded-full bg-white/5" />
              <div className="absolute -bottom-4 -right-10 w-32 h-32 rounded-full bg-white/5" />

              <div className="flex items-center gap-2 mb-3">
                <CloudSun className="w-4 h-4 text-sky-200" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-sky-200">Today's Weather</h3>
              </div>

              {weatherLoading ? (
                <div className="flex items-center gap-3 animate-pulse">
                  <div className="w-14 h-14 rounded-xl bg-white/10" />
                  <div className="space-y-2 flex-1">
                    <div className="w-20 h-4 bg-white/10 rounded" />
                    <div className="w-28 h-3 bg-white/10 rounded" />
                  </div>
                </div>
              ) : weather ? (
                <>
                  <div className="flex items-center gap-4 mb-4">
                    <WeatherIcon condition={weather.condition || weather.description || ''} className="w-14 h-14" />
                    <div>
                      <p className="text-3xl font-extrabold">
                        {weather.temperature ?? weather.temp ?? '--'}°
                        <span className="text-base text-sky-200 ml-0.5">C</span>
                      </p>
                      <p className="text-xs text-sky-200 capitalize">{weather.condition || weather.description || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-white/10 rounded-xl p-2 text-center">
                      <Droplets className="w-3.5 h-3.5 mx-auto text-sky-200 mb-0.5" />
                      <p className="text-[10px] text-sky-300">Humidity</p>
                      <p className="text-xs font-bold">{weather.humidity ?? '--'}%</p>
                    </div>
                    <div className="bg-white/10 rounded-xl p-2 text-center">
                      <Wind className="w-3.5 h-3.5 mx-auto text-sky-200 mb-0.5" />
                      <p className="text-[10px] text-sky-300">Wind</p>
                      <p className="text-xs font-bold">{weather.wind_speed ?? '--'} km/h</p>
                    </div>
                    <div className="bg-white/10 rounded-xl p-2 text-center">
                      <Thermometer className="w-3.5 h-3.5 mx-auto text-sky-200 mb-0.5" />
                      <p className="text-[10px] text-sky-300">Feels</p>
                      <p className="text-xs font-bold">{weather.feels_like ?? '--'}°</p>
                    </div>
                  </div>
                  {weather.city && (
                    <div className="flex items-center gap-1 mt-3 text-[10px] text-sky-300">
                      <MapPin className="w-3 h-3" /> {weather.city}
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-4">
                  <CloudSun className="w-8 h-8 text-white/30 mx-auto mb-2" />
                  <p className="text-xs text-sky-200">Weather data unavailable</p>
                </div>
              )}

              <Link
                to="/weather"
                className="inline-flex items-center gap-1 mt-3 text-[10px] font-bold text-sky-200 hover:text-white transition-colors"
              >
                Full forecast & advisory <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {/* Pending Bookings Alert */}
            {stats.activeBookings > 0 && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
                <div className="flex items-center gap-2 mb-2">
                  <CalendarCheck className="w-4 h-4 text-emerald-600" />
                  <p className="text-xs font-bold text-emerald-800">Active Bookings</p>
                </div>
                <p className="text-xs text-emerald-700 leading-relaxed">
                  You have <strong>{stats.activeBookings}</strong> active equipment booking{stats.activeBookings > 1 ? 's' : ''} in progress.
                </p>
                <Link
                  to="/my-bookings"
                  className="inline-flex items-center gap-1 mt-2 text-xs font-bold text-emerald-700 hover:text-emerald-900"
                >
                  View bookings <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            )}
          </div>

          {/* ── Right Column: Recent Activity ────────────────────────────────── */}
          <div className="lg:col-span-2 space-y-8">

            {/* Recent Equipment Bookings */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">Recent Bookings</h2>
                <Link
                  to="/my-bookings"
                  className="text-xs text-emerald-600 font-bold hover:underline flex items-center gap-1"
                >
                  View all <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(n => (
                    <div key={n} className="h-16 rounded-2xl bg-white border border-slate-200 animate-pulse" />
                  ))}
                </div>
              ) : recentBookings.length === 0 ? (
                <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-slate-200">
                  <Tractor className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                  <p className="text-sm font-bold text-slate-500">No bookings yet</p>
                  <p className="text-xs text-slate-400 mt-1">Browse our equipment catalog and book your first rental!</p>
                  <Link
                    to="/equipment"
                    className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/20 transition-all"
                  >
                    <Tractor className="w-3.5 h-3.5" /> Browse Equipment
                  </Link>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                  {recentBookings.map((b, i) => (
                    <div
                      key={b.id || i}
                      className={`flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 transition-colors ${i < recentBookings.length - 1 ? 'border-b border-slate-100' : ''}`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center border border-emerald-200 shrink-0">
                        <Tractor className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">
                          {b.equipment?.equipment_name || b.equipment_name || 'Equipment Rental'}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {b.booking_start ? formatDate(b.booking_start) : '—'}
                          {b.total_price ? ` · ${formatCurrency(b.total_price)}` : ''}
                        </p>
                      </div>
                      <StatusBadge status={b.status} />
                      <Link
                        to="/my-bookings"
                        className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-700"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Marketplace Orders */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">Recent Orders</h2>
                <Link
                  to="/my-orders"
                  className="text-xs text-violet-600 font-bold hover:underline flex items-center gap-1"
                >
                  View all <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              {loading ? (
                <div className="space-y-3">
                  {[1, 2].map(n => (
                    <div key={n} className="h-16 rounded-2xl bg-white border border-slate-200 animate-pulse" />
                  ))}
                </div>
              ) : recentOrders.length === 0 ? (
                <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-slate-200">
                  <ShoppingBag className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                  <p className="text-sm font-bold text-slate-500">No orders yet</p>
                  <p className="text-xs text-slate-400 mt-1">Explore seeds, fertilizers, and pesticides in our marketplace.</p>
                  <Link
                    to="/marketplace"
                    className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl shadow-md shadow-violet-600/20 transition-all"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" /> Shop Now
                  </Link>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                  {recentOrders.map((o, i) => (
                    <div
                      key={o.id || i}
                      className={`flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 transition-colors ${i < recentOrders.length - 1 ? 'border-b border-slate-100' : ''}`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-100 to-purple-100 flex items-center justify-center border border-violet-200 shrink-0">
                        <Package className="w-4 h-4 text-violet-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">
                          Order #{o.id || '—'}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {o.created_at ? formatDate(o.created_at) : '—'}
                          {(o.total_amount || o.total_price) ? ` · ${formatCurrency(o.total_amount || o.total_price)}` : ''}
                        </p>
                      </div>
                      <StatusBadge status={o.status} configMap={ORDER_STATUS_CONFIG} />
                      <Link
                        to="/my-orders"
                        className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-700"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Farming Tools Grid */}
            <div>
              <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider mb-3">Farming Tools</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <Link
                  to="/weather"
                  className="flex items-center gap-4 p-5 bg-gradient-to-br from-sky-50 to-blue-50 rounded-2xl border border-sky-200 hover:shadow-md hover:border-sky-300 transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-sky-100 flex items-center justify-center shrink-0 group-hover:bg-sky-200 transition-colors">
                    <CloudSun className="w-6 h-6 text-sky-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Weather & Advisory</p>
                    <p className="text-xs text-slate-400 mt-0.5">5-day forecast with crop-specific tips</p>
                  </div>
                </Link>

                <Link
                  to="/crop-calendar"
                  className="flex items-center gap-4 p-5 bg-gradient-to-br from-teal-50 to-emerald-50 rounded-2xl border border-teal-200 hover:shadow-md hover:border-teal-300 transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-teal-100 flex items-center justify-center shrink-0 group-hover:bg-teal-200 transition-colors">
                    <CalendarCheck className="w-6 h-6 text-teal-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Crop Calendar</p>
                    <p className="text-xs text-slate-400 mt-0.5">Scientific stage tasks &amp; spray milestones</p>
                  </div>
                </Link>

                <Link
                  to="/crop-doctor"
                  className="flex items-center gap-4 p-5 bg-gradient-to-br from-rose-50 to-pink-50 rounded-2xl border border-rose-200 hover:shadow-md hover:border-rose-300 transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center shrink-0 group-hover:bg-rose-200 transition-colors">
                    <Leaf className="w-6 h-6 text-rose-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">
                      AI Crop Doctor
                      <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-gradient-to-r from-emerald-500 to-teal-500 text-white">AI</span>
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">Upload photos to detect plant diseases</p>
                  </div>
                </Link>

                <Link
                  to="/mandi"
                  className="flex items-center gap-4 p-5 bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border border-amber-200 hover:shadow-md hover:border-amber-300 transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center shrink-0 group-hover:bg-amber-200 transition-colors">
                    <TrendingUp className="w-6 h-6 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Mandi Prices</p>
                    <p className="text-xs text-slate-400 mt-0.5">Live commodity rates & arbitrage finder</p>
                  </div>
                </Link>

                <Link
                  to="/chat"
                  className="flex items-center gap-4 p-5 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl border border-emerald-200 hover:shadow-md hover:border-emerald-300 transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0 group-hover:bg-emerald-200 transition-colors">
                    <MessageSquare className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Messages</p>
                    <p className="text-xs text-slate-400 mt-0.5">Chat with equipment owners & sellers</p>
                  </div>
                </Link>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
