import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import { sanitizeUrl } from '../../utils/security';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import {
  Shield, Users, TrendingUp, AlertTriangle, CheckCircle2,
  XCircle, Search, Filter, RefreshCw, BarChart3, ChevronRight,
  UserCheck, UserX, DollarSign, Package, Tractor, ShoppingBag,
  Clock, ShieldAlert, Check, Ban, Eye, FileText, Sparkles,
  ExternalLink, ArrowUpRight, ChevronDown, Loader2, ArrowRight,
  ChevronLeft, X, Mail, Phone, Calendar, Hash, Activity,
  AlertCircle, CircleDollarSign, ArrowDownRight, UserCog
} from 'lucide-react';

// ─── Tab config driven by URL ───────────────────────────────────────────────
const TABS = [
  { key: 'analytics', label: 'Platform Analytics & KPIs', icon: BarChart3, path: '/admin/dashboard' },
  { key: 'users',     label: 'User Management & KYC',    icon: Users,      path: '/admin/users' },
  { key: 'disputes',  label: 'Dispute Resolution Center', icon: ShieldAlert, path: '/admin/disputes' },
];

function tabFromPath(pathname) {
  if (pathname.includes('/admin/users')) return 'users';
  if (pathname.includes('/admin/disputes')) return 'disputes';
  return 'analytics';
}

// ─── Pagination component ───────────────────────────────────────────────────
function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  const pages = [];
  const maxVisible = 5;
  let start = Math.max(1, page - Math.floor(maxVisible / 2));
  let end = Math.min(totalPages, start + maxVisible - 1);
  if (end - start + 1 < maxVisible) start = Math.max(1, end - maxVisible + 1);
  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <div className="flex items-center justify-center gap-1.5 pt-4">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="p-1.5 rounded-lg border border-sand text-charcoal-500 hover:bg-ivory-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
      </button>
      {start > 1 && (
        <>
          <button onClick={() => onPageChange(1)} className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-charcoal-600 hover:bg-ivory-100 transition-colors">1</button>
          {start > 2 && <span className="text-charcoal-400 text-xs px-1">…</span>}
        </>
      )}
      {pages.map(p => (
        <button
          key={p}
          onClick={() => onPageChange(p)}
          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors ${
            p === page ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-charcoal-600 hover:bg-ivory-100'
          }`}
        >
          {p}
        </button>
      ))}
      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="text-charcoal-400 text-xs px-1">…</span>}
          <button onClick={() => onPageChange(totalPages)} className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-charcoal-600 hover:bg-ivory-100 transition-colors">{totalPages}</button>
        </>
      )}
      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className="p-1.5 rounded-lg border border-sand text-charcoal-500 hover:bg-ivory-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ─── Percentage bar ─────────────────────────────────────────────────────────
function PercentageBar({ label, value, total, color = 'indigo' }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3 p-3 rounded-card bg-ivory-50 border border-sand-light">
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-bold text-charcoal-700 uppercase">{label}</span>
          <span className="text-xs font-black text-charcoal-900">{value}</span>
        </div>
        <div className="h-1.5 bg-ivory-200 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full bg-${color}-500 transition-all duration-500`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <span className="text-[10px] font-bold text-charcoal-400 shrink-0 w-10 text-right">{pct}%</span>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
export default function AdminDashboardPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(() => tabFromPath(location.pathname));

  // Sync tab on route change
  useEffect(() => {
    setActiveTab(tabFromPath(location.pathname));
  }, [location.pathname]);

  const handleTabChange = (key) => {
    setActiveTab(key);
  };

  // ── 1. Analytics State ──────────────────────────────────────────────────────
  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  // ── 2. Users Management State ───────────────────────────────────────────────
  const [users, setUsers] = useState([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userVerifiedFilter, setUserVerifiedFilter] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const USERS_PER_PAGE = 15;

  // ── 3. Disputes State ───────────────────────────────────────────────────────
  const [disputes, setDisputes] = useState([]);
  const [disputesTotal, setDisputesTotal] = useState(0);
  const [loadingDisputes, setLoadingDisputes] = useState(false);
  const [disputeStatusFilter, setDisputeStatusFilter] = useState('');
  const [disputePriorityFilter, setDisputePriorityFilter] = useState('');
  const [disputePage, setDisputePage] = useState(1);
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [resolveForm, setResolveForm] = useState({
    resolution_type: 'REFUND',
    resolution: '',
  });
  const [submittingResolve, setSubmittingResolve] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const DISPUTES_PER_PAGE = 10;

  // ── Fetch Analytics ─────────────────────────────────────────────────────────
  const fetchAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const data = await adminApi.getPlatformAnalytics();
      setAnalytics(data);
    } catch {
      toast.error('Failed to load platform analytics');
    } finally {
      setLoadingAnalytics(false);
    }
  }, []);

  // ── Fetch Users ─────────────────────────────────────────────────────────────
  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const params = {
        search: userSearch || undefined,
        role_code: userRoleFilter || undefined,
        is_verified: userVerifiedFilter !== '' ? userVerifiedFilter === 'true' : undefined,
        skip: (userPage - 1) * USERS_PER_PAGE,
        limit: USERS_PER_PAGE,
      };
      const res = await adminApi.getUsers(params);
      setUsers(res?.items || []);
      setUsersTotal(res?.total || 0);
    } catch {
      toast.error('Failed to load platform users');
    } finally {
      setLoadingUsers(false);
    }
  }, [userSearch, userRoleFilter, userVerifiedFilter, userPage]);

  // ── Fetch Disputes ──────────────────────────────────────────────────────────
  const fetchDisputes = useCallback(async () => {
    setLoadingDisputes(true);
    try {
      const params = {
        dispute_status: disputeStatusFilter || undefined,
        priority: disputePriorityFilter || undefined,
        skip: (disputePage - 1) * DISPUTES_PER_PAGE,
        limit: DISPUTES_PER_PAGE,
      };
      const res = await adminApi.getDisputes(params);
      setDisputes(res?.items || []);
      setDisputesTotal(res?.total || 0);
    } catch {
      toast.error('Failed to load platform disputes');
    } finally {
      setLoadingDisputes(false);
    }
  }, [disputeStatusFilter, disputePriorityFilter, disputePage]);

  // ── Load data based on tab ─────────────────────────────────────────────────
  useEffect(() => {
    if (activeTab === 'analytics') fetchAnalytics();
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'disputes') fetchDisputes();
  }, [activeTab, fetchAnalytics, fetchUsers, fetchDisputes]);

  // ── Reset page on filter change ────────────────────────────────────────────
  useEffect(() => { setUserPage(1); }, [userSearch, userRoleFilter, userVerifiedFilter]);
  useEffect(() => { setDisputePage(1); }, [disputeStatusFilter, disputePriorityFilter]);

  // ── Debounced search ───────────────────────────────────────────────────────
  const [searchInput, setSearchInput] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setUserSearch(searchInput), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // ── User Actions ───────────────────────────────────────────────────────────
  const handleVerifyUser = async (userId, newStatus) => {
    setActionLoadingId(userId);
    try {
      await adminApi.verifyUser(userId, { verification_status: newStatus });
      toast.success(`User KYC status set to ${newStatus}`);
      fetchUsers();
    } catch {
      toast.error('Failed to update KYC verification status');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleUserActive = async (userId, currentActive) => {
    setActionLoadingId(userId);
    try {
      await adminApi.toggleUserActive(userId, { is_active: !currentActive });
      toast.success(currentActive ? 'Account banned / deactivated' : 'Account activated');
      fetchUsers();
    } catch {
      toast.error('Failed to toggle account active status');
    } finally {
      setActionLoadingId(null);
    }
  };

  // ── Dispute Actions ────────────────────────────────────────────────────────
  const handleAssignDispute = async (disputeId) => {
    try {
      await adminApi.assignDispute(disputeId);
      toast.success('Dispute assigned to you for investigation');
      fetchDisputes();
      if (detailData?.dispute_id === disputeId) {
        const updated = await adminApi.getDisputeById(disputeId);
        setDetailData(updated);
      }
    } catch {
      toast.error('Failed to assign dispute');
    }
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDispute) return;
    if (!resolveForm.resolution.trim()) {
      toast.error('Please enter resolution notes');
      return;
    }
    setSubmittingResolve(true);
    try {
      await adminApi.resolveDispute(selectedDispute.dispute_id, resolveForm);
      toast.success(`Dispute resolved as ${resolveForm.resolution_type}`);
      setResolveModalOpen(false);
      setResolveForm({ resolution_type: 'REFUND', resolution: '' });
      setSelectedDispute(null);
      fetchDisputes();
    } catch {
      toast.error('Failed to resolve dispute');
    } finally {
      setSubmittingResolve(false);
    }
  };

  const openDisputeDetail = async (dispute) => {
    setDetailModalOpen(true);
    setDetailLoading(true);
    try {
      const full = await adminApi.getDisputeById(dispute.dispute_id);
      setDetailData(full);
    } catch {
      setDetailData(dispute);
    } finally {
      setDetailLoading(false);
    }
  };

  // Pagination helpers
  const userTotalPages = Math.ceil(usersTotal / USERS_PER_PAGE);
  const disputeTotalPages = Math.ceil(disputesTotal / DISPUTES_PER_PAGE);

  return (
    <div className="bg-ivory-50 min-h-screen">

      {/* ── Hero Header ──────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center gap-2 text-xs text-charcoal-400 mb-4">
            <Link to="/" className="hover:text-forest-400 transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">Admin Control Panel</span>
          </div>

          <div className="flex items-start justify-between flex-wrap gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-indigo-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <Shield className="w-3.5 h-3.5" /> Governance &amp; Administration
              </span>
              <h1 className="text-2xl sm:text-4xl font-bold leading-tight">
                Admin Control Panel<br />
                <span className="text-indigo-400">&amp; KYC Verification Center</span>
              </h1>
              <p className="text-charcoal-400 text-sm mt-2 max-w-xl">
                Monitor platform volume, review and verify user KYC documents, and arbitrate formal farmer &amp; seller disputes.
              </p>
            </div>

            {/* Quick Live Stats Pills */}
            {analytics && (
              <div className="flex items-center gap-3 flex-wrap">
                <div className="px-4 py-3 bg-white/5 border border-white/10 rounded-card backdrop-blur-sm">
                  <p className="text-[10px] text-charcoal-400 uppercase font-bold">Total Users</p>
                  <p className="text-xl font-black text-white">{analytics.total_users}</p>
                </div>
                <div className="px-4 py-3 bg-white/5 border border-white/10 rounded-card backdrop-blur-sm">
                  <p className="text-[10px] text-indigo-300 uppercase font-bold">GMV</p>
                  <p className="text-xl font-black text-forest-400">{formatCurrency(analytics.gross_revenue_inr)}</p>
                </div>
                <div className="px-4 py-3 bg-white/5 border border-white/10 rounded-card backdrop-blur-sm">
                  <p className="text-[10px] text-amber-300 uppercase font-bold">Open Disputes</p>
                  <p className="text-xl font-black text-harvest">{analytics.disputes_breakdown?.OPEN || 0}</p>
                </div>
              </div>
            )}
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 mt-8 border-b border-white/10 pb-1 overflow-x-auto">
            {TABS.map(tab => (
              <button
                key={tab.key}
                onClick={() => handleTabChange(tab.key)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeTab === tab.key
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                    : 'text-charcoal-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {tab.key === 'users' && usersTotal > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 bg-indigo-800 text-white text-[10px] rounded-full">{usersTotal}</span>
                )}
                {tab.key === 'disputes' && disputesTotal > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 bg-red-800 text-white text-[10px] rounded-full">{disputesTotal}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Main Content Area ─────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* ═══════════════════════════════════════════════════════════════════════
            TAB 1: PLATFORM ANALYTICS & KPIS
        ════════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'analytics' && (
          <div>
            {loadingAnalytics ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  {[1, 2, 3, 4, 5].map(n => (
                    <div key={n} className="h-32 bg-white rounded-panel border border-sand animate-pulse" />
                  ))}
                </div>
                <div className="grid lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map(n => (
                    <div key={n} className="h-64 bg-white rounded-panel border border-sand animate-pulse" />
                  ))}
                </div>
              </div>
            ) : analytics ? (
              <div className="space-y-8">

                {/* Financial KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {/* GMV */}
                  <div className="bg-white rounded-panel border border-sand p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <span className="p-2.5 bg-forest-50 rounded-card text-forest-700">
                        <DollarSign className="w-5 h-5" />
                      </span>
                      <span className="text-[10px] font-bold text-forest-800 bg-forest-50 px-2 py-0.5 rounded-full">
                        Total Volume
                      </span>
                    </div>
                    <p className="text-xs text-charcoal-500 font-bold uppercase">Gross Merchandise Value</p>
                    <h3 className="text-2xl font-black text-charcoal-900 mt-1">
                      {formatCurrency(analytics.gross_revenue_inr)}
                    </h3>
                  </div>

                  {/* Net Platform Commission */}
                  <div className="bg-white rounded-panel border border-sand p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <span className="p-2.5 bg-indigo-50 rounded-card text-indigo-600">
                        <TrendingUp className="w-5 h-5" />
                      </span>
                      <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                        5% Platform Fee
                      </span>
                    </div>
                    <p className="text-xs text-charcoal-500 font-bold uppercase">Platform Net Commission</p>
                    <h3 className="text-2xl font-black text-indigo-600 mt-1">
                      {formatCurrency(analytics.net_platform_commission_inr)}
                    </h3>
                  </div>

                  {/* Refunds */}
                  <div className="bg-white rounded-panel border border-sand p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <span className="p-2.5 bg-red-50 rounded-card text-red-600">
                        <ArrowDownRight className="w-5 h-5" />
                      </span>
                      <span className="text-[10px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded-full">
                        Refunded
                      </span>
                    </div>
                    <p className="text-xs text-charcoal-500 font-bold uppercase">Total Refunds</p>
                    <h3 className="text-2xl font-black text-red-600 mt-1">
                      {formatCurrency(analytics.total_refunds_inr)}
                    </h3>
                  </div>

                  {/* Total Bookings */}
                  <div className="bg-white rounded-panel border border-sand p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <span className="p-2.5 bg-amber-50 rounded-card text-amber-600">
                        <Tractor className="w-5 h-5" />
                      </span>
                      <span className="text-[10px] font-bold text-charcoal-600 bg-ivory-100 px-2 py-0.5 rounded-full">
                        {analytics.total_equipment_listings} Listings
                      </span>
                    </div>
                    <p className="text-xs text-charcoal-500 font-bold uppercase">Rental Bookings</p>
                    <h3 className="text-2xl font-black text-charcoal-900 mt-1">{analytics.total_bookings}</h3>
                  </div>

                  {/* Total Orders */}
                  <div className="bg-white rounded-panel border border-sand p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <span className="p-2.5 bg-blue-50 rounded-card text-blue-600">
                        <ShoppingBag className="w-5 h-5" />
                      </span>
                      <span className="text-[10px] font-bold text-charcoal-600 bg-ivory-100 px-2 py-0.5 rounded-full">
                        {analytics.total_products} Products
                      </span>
                    </div>
                    <p className="text-xs text-charcoal-500 font-bold uppercase">Marketplace Orders</p>
                    <h3 className="text-2xl font-black text-charcoal-900 mt-1">{analytics.total_orders}</h3>
                  </div>
                </div>

                {/* Breakdown Grids */}
                <div className="grid lg:grid-cols-3 gap-6">
                  {/* User Roles Breakdown */}
                  <div className="bg-white rounded-panel border border-sand p-6 shadow-sm">
                    <h4 className="text-sm font-bold text-charcoal-900 mb-4 flex items-center gap-2">
                      <Users className="w-4 h-4 text-indigo-600" /> Users Composition
                    </h4>
                    <div className="space-y-2">
                      {Object.entries(analytics.users_by_role || {}).map(([role, count]) => {
                        const colors = {
                          FARMER: 'emerald', EQUIPMENT_OWNER: 'violet', SELLER: 'orange', PRODUCT_SELLER: 'orange', ADMIN: 'indigo', DRIVER: 'blue'
                        };
                        const c = colors[role] || 'slate';
                        return (
                          <PercentageBar key={role} label={role.replace(/_/g, ' ')} value={count} total={analytics.total_users} color={c} />
                        );
                      })}
                    </div>
                  </div>

                  {/* KYC Verification Status */}
                  <div className="bg-white rounded-panel border border-sand p-6 shadow-sm">
                    <h4 className="text-sm font-bold text-charcoal-900 mb-4 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-forest-700" /> KYC Verification Health
                    </h4>
                    <div className="space-y-2">
                      {Object.entries(analytics.verification_breakdown || {}).map(([statusKey, count]) => {
                        const colors = { verified: 'emerald', pending: 'amber', rejected: 'red', unverified: 'slate' };
                        return (
                          <PercentageBar
                            key={statusKey}
                            label={statusKey}
                            value={count}
                            total={analytics.total_users}
                            color={colors[statusKey] || 'slate'}
                          />
                        );
                      })}
                    </div>
                    {(analytics.verification_breakdown?.pending || 0) > 0 && (
                      <button
                        onClick={() => handleTabChange('users')}
                        className="mt-4 w-full flex items-center justify-center gap-1.5 px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-xl text-xs font-bold border border-amber-200 transition-colors"
                      >
                        <AlertCircle className="w-3.5 h-3.5" />
                        Review {analytics.verification_breakdown.pending} pending KYC
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Disputes Breakdown */}
                  <div className="bg-white rounded-panel border border-sand p-6 shadow-sm">
                    <h4 className="text-sm font-bold text-charcoal-900 mb-4 flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-red-600" /> Disputes Resolution Status
                    </h4>
                    <div className="space-y-2">
                      {Object.entries(analytics.disputes_breakdown || {}).map(([dStatus, count]) => {
                        const totalDisputes = Object.values(analytics.disputes_breakdown || {}).reduce((a, b) => a + b, 0);
                        const colors = { OPEN: 'red', IN_REVIEW: 'amber', RESOLVED: 'emerald', CLOSED: 'slate' };
                        return (
                          <PercentageBar key={dStatus} label={dStatus} value={count} total={totalDisputes} color={colors[dStatus] || 'slate'} />
                        );
                      })}
                    </div>
                    {(analytics.disputes_breakdown?.OPEN || 0) > 0 && (
                      <button
                        onClick={() => handleTabChange('disputes')}
                        className="mt-4 w-full flex items-center justify-center gap-1.5 px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl text-xs font-bold border border-red-200 transition-colors"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Resolve {analytics.disputes_breakdown.OPEN} open disputes
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Revenue Breakdown Summary */}
                <div className="bg-white rounded-panel border border-sand p-6 shadow-sm">
                  <h4 className="text-sm font-bold text-charcoal-900 mb-4 flex items-center gap-2">
                    <CircleDollarSign className="w-4 h-4 text-forest-700" /> Revenue Flow Summary
                  </h4>
                  <div className="grid sm:grid-cols-4 gap-4">
                    <div className="bg-gradient-to-br from-forest-800 to-forest-800 rounded-card p-4 text-white relative overflow-hidden">
                      <div className="absolute -bottom-4 -right-4 w-20 h-20 rounded-full bg-white/5" />
                      <p className="text-[10px] font-bold uppercase text-white/70 mb-1">Gross Volume</p>
                      <p className="text-xl font-black">{formatCurrency(analytics.gross_revenue_inr)}</p>
                    </div>
                    <div className="bg-gradient-to-br from-indigo-600 to-violet-600 rounded-card p-4 text-white relative overflow-hidden">
                      <div className="absolute -bottom-4 -right-4 w-20 h-20 rounded-full bg-white/5" />
                      <p className="text-[10px] font-bold uppercase text-white/70 mb-1">Platform Commission</p>
                      <p className="text-xl font-black">{formatCurrency(analytics.net_platform_commission_inr)}</p>
                    </div>
                    <div className="bg-gradient-to-br from-red-500 to-rose-600 rounded-card p-4 text-white relative overflow-hidden">
                      <div className="absolute -bottom-4 -right-4 w-20 h-20 rounded-full bg-white/5" />
                      <p className="text-[10px] font-bold uppercase text-white/70 mb-1">Total Refunds</p>
                      <p className="text-xl font-black">{formatCurrency(analytics.total_refunds_inr)}</p>
                    </div>
                    <div className="bg-gradient-to-br from-sky-600 to-blue-600 rounded-card p-4 text-white relative overflow-hidden">
                      <div className="absolute -bottom-4 -right-4 w-20 h-20 rounded-full bg-white/5" />
                      <p className="text-[10px] font-bold uppercase text-white/70 mb-1">Net Revenue</p>
                      <p className="text-xl font-black">
                        {formatCurrency((analytics.net_platform_commission_inr || 0) - (analytics.total_refunds_inr || 0))}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════════
            TAB 2: USER MANAGEMENT & KYC VERIFICATION
        ════════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            {/* Filters Bar */}
            <div className="bg-white rounded-panel border border-sand p-5 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-1 flex-wrap">
                {/* Search */}
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-charcoal-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    placeholder="Search by name, phone, or email..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-ivory-50 border border-sand rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Role Filter */}
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="px-3 py-2 bg-ivory-50 border border-sand rounded-xl text-xs font-bold text-charcoal-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">All Roles</option>
                  <option value="FARMER">Farmer</option>
                  <option value="EQUIPMENT_OWNER">Equipment Owner</option>
                  <option value="SELLER">Product Seller</option>
                  <option value="ADMIN">Admin</option>
                </select>

                {/* KYC Filter */}
                <select
                  value={userVerifiedFilter}
                  onChange={(e) => setUserVerifiedFilter(e.target.value)}
                  className="px-3 py-2 bg-ivory-50 border border-sand rounded-xl text-xs font-bold text-charcoal-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">All KYC Statuses</option>
                  <option value="true">KYC Verified</option>
                  <option value="false">KYC Pending / Unverified</option>
                </select>
              </div>

              <button
                onClick={fetchUsers}
                className="p-2.5 bg-ivory-50 hover:bg-ivory-100 border border-sand rounded-xl text-charcoal-600 transition-colors shrink-0"
                title="Refresh Users"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {/* Users Table */}
            <div className="bg-white rounded-panel border border-sand overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-sand-light flex items-center justify-between">
                <h3 className="text-sm font-bold text-charcoal-900">
                  Platform Users Directory
                  <span className="ml-2 text-xs font-bold text-charcoal-400">({usersTotal} total)</span>
                </h3>
                <p className="text-[10px] text-charcoal-400 font-bold">
                  Page {userPage} of {userTotalPages || 1}
                </p>
              </div>

              {loadingUsers ? (
                <div className="p-8 text-center">
                  <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
                  <p className="text-xs text-charcoal-400 mt-2">Loading users...</p>
                </div>
              ) : users.length === 0 ? (
                <div className="text-center py-16">
                  <Users className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-sm font-bold text-charcoal-500">No users match your filters</p>
                  <p className="text-xs text-charcoal-400 mt-1">Try adjusting your search or filter criteria.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-ivory-50 text-charcoal-500 font-bold border-b border-sand-light">
                      <tr>
                        <th className="px-5 py-3.5">User</th>
                        <th className="px-5 py-3.5">Contact</th>
                        <th className="px-5 py-3.5">Roles</th>
                        <th className="px-5 py-3.5">KYC Status</th>
                        <th className="px-5 py-3.5">Account</th>
                        <th className="px-5 py-3.5">Joined</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-charcoal-700">
                      {users.map((u) => (
                        <tr key={u.id} className="hover:bg-ivory-50/80 transition-colors">
                          {/* User info */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-black text-xs flex items-center justify-center shadow-sm">
                                {u.first_name?.[0]?.toUpperCase() || 'U'}
                              </div>
                              <div>
                                <p className="font-bold text-charcoal-900">{u.first_name} {u.last_name}</p>
                                <p className="text-[10px] text-charcoal-400 font-mono">ID: {typeof u.id === 'string' ? u.id.slice(0, 8) + '...' : u.id}</p>
                              </div>
                            </div>
                          </td>

                          {/* Contact */}
                          <td className="px-5 py-4 font-medium">
                            <div className="flex items-center gap-1 text-charcoal-800 font-bold">
                              <Phone className="w-3 h-3 text-charcoal-400" /> {u.phone}
                            </div>
                            <div className="flex items-center gap-1 text-[10px] text-charcoal-400 mt-0.5">
                              <Mail className="w-3 h-3" /> {u.email}
                            </div>
                          </td>

                          {/* Roles */}
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap gap-1">
                              {(u.roles || []).map((r) => {
                                const roleColors = {
                                  FARMER: 'bg-forest-50 text-forest-800 border-forest-200',
                                  EQUIPMENT_OWNER: 'bg-violet-50 text-violet-700 border-violet-200',
                                  SELLER: 'bg-orange-50 text-orange-700 border-orange-200',
                                  PRODUCT_SELLER: 'bg-orange-50 text-orange-700 border-orange-200',
                                  ADMIN: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                                };
                                return (
                                  <span key={r} className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase border ${roleColors[r] || 'bg-ivory-100 text-charcoal-700 border-sand'}`}>
                                    {r.replace(/_/g, ' ')}
                                  </span>
                                );
                              })}
                            </div>
                          </td>

                          {/* KYC Status */}
                          <td className="px-5 py-4">
                            {u.is_verified ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-forest-50 text-forest-800 border border-forest-200">
                                <CheckCircle2 className="w-3 h-3" /> Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                <Clock className="w-3 h-3" /> Pending
                              </span>
                            )}
                            {u.verification_status && u.verification_status !== 'pending' && u.verification_status !== 'verified' && (
                              <span className="inline-flex items-center gap-1 ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-600 border border-red-200">
                                {u.verification_status}
                              </span>
                            )}
                          </td>

                          {/* Active / Banned */}
                          <td className="px-5 py-4">
                            {u.is_active ? (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-forest-50 text-forest-800 border border-forest-200">
                                Active
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                                Banned
                              </span>
                            )}
                          </td>

                          {/* Joined */}
                          <td className="px-5 py-4 text-[10px] text-charcoal-400 font-medium">
                            {u.created_at ? formatDate(u.created_at) : '—'}
                          </td>

                          {/* Actions */}
                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {/* View Detail */}
                              <button
                                onClick={() => setSelectedUser(u)}
                                className="p-1.5 rounded-lg border border-sand hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 text-charcoal-400 transition-colors"
                                title="View User Details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* KYC toggle */}
                              {!u.is_verified ? (
                                <button
                                  onClick={() => handleVerifyUser(u.id, 'verified')}
                                  disabled={actionLoadingId === u.id}
                                  className="px-2.5 py-1 rounded-lg bg-forest-800 hover:bg-forest-700 text-white text-[10px] font-bold transition-colors flex items-center gap-1 shadow-sm disabled:opacity-50"
                                  title="Approve KYC"
                                >
                                  {actionLoadingId === u.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <UserCheck className="w-3 h-3" />}
                                  Approve KYC
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleVerifyUser(u.id, 'rejected')}
                                  disabled={actionLoadingId === u.id}
                                  className="px-2.5 py-1 rounded-lg bg-ivory-100 hover:bg-red-50 hover:text-red-700 text-charcoal-600 text-[10px] font-bold transition-colors disabled:opacity-50"
                                  title="Revoke Verification"
                                >
                                  Revoke
                                </button>
                              )}

                              {/* Ban / Activate */}
                              <button
                                onClick={() => handleToggleUserActive(u.id, u.is_active)}
                                disabled={actionLoadingId === u.id}
                                className={`p-1.5 rounded-lg border transition-colors disabled:opacity-50 ${
                                  u.is_active
                                    ? 'border-sand hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-charcoal-400'
                                    : 'border-forest-200 bg-forest-50 text-forest-800'
                                }`}
                                title={u.is_active ? 'Ban Account' : 'Reactivate Account'}
                              >
                                {u.is_active ? <Ban className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              <div className="px-6 py-3 border-t border-sand-light bg-ivory-50/50">
                <Pagination page={userPage} totalPages={userTotalPages} onPageChange={setUserPage} />
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════════
            TAB 3: DISPUTE RESOLUTION CENTER
        ════════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'disputes' && (
          <div className="space-y-6">
            {/* Filters Bar */}
            <div className="bg-white rounded-panel border border-sand p-5 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-wrap flex-1">
                {/* Status Filter */}
                <select
                  value={disputeStatusFilter}
                  onChange={(e) => setDisputeStatusFilter(e.target.value)}
                  className="px-3.5 py-2 bg-ivory-50 border border-sand rounded-xl text-xs font-bold text-charcoal-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">All Statuses</option>
                  <option value="OPEN">Open (Unassigned)</option>
                  <option value="IN_REVIEW">In Review</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </select>

                {/* Priority Filter */}
                <select
                  value={disputePriorityFilter}
                  onChange={(e) => setDisputePriorityFilter(e.target.value)}
                  className="px-3.5 py-2 bg-ivory-50 border border-sand rounded-xl text-xs font-bold text-charcoal-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">All Priorities</option>
                  <option value="HIGH">High Priority</option>
                  <option value="MEDIUM">Medium Priority</option>
                  <option value="LOW">Low Priority</option>
                </select>

                <span className="text-[10px] text-charcoal-400 font-bold">
                  {disputesTotal} dispute{disputesTotal !== 1 ? 's' : ''} found · Page {disputePage} of {disputeTotalPages || 1}
                </span>
              </div>

              <button
                onClick={fetchDisputes}
                className="p-2.5 bg-ivory-50 hover:bg-ivory-100 border border-sand rounded-xl text-charcoal-600 transition-colors shrink-0"
                title="Refresh Disputes"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {/* Disputes List */}
            {loadingDisputes ? (
              <div className="p-8 text-center">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
                <p className="text-xs text-charcoal-400 mt-2">Loading disputes...</p>
              </div>
            ) : disputes.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-panel border border-dashed border-sand">
                <CheckCircle2 className="w-12 h-12 text-forest-600 mx-auto mb-3" />
                <h3 className="text-base font-bold text-charcoal-800">No Active Disputes</h3>
                <p className="text-xs text-charcoal-400 mt-1">All platform transactions and bookings are in good standing.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {disputes.map((d) => (
                  <div
                    key={d.dispute_id}
                    className="bg-white rounded-panel border border-sand p-6 shadow-sm hover:shadow-md transition-all"
                  >
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                            d.priority === 'HIGH' ? 'bg-red-100 text-red-700 border border-red-200' : (d.priority === 'MEDIUM' ? 'bg-amber-100 text-amber-700 border border-amber-200' : 'bg-ivory-100 text-charcoal-600 border border-sand')
                          }`}>
                            {d.priority} Priority
                          </span>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md border border-indigo-200">
                            {d.dispute_type} #{d.reference_id}
                          </span>
                          <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                            d.dispute_status === 'RESOLVED' ? 'bg-forest-100 text-forest-800 border border-forest-200' :
                            d.dispute_status === 'CLOSED' ? 'bg-ivory-100 text-charcoal-600 border border-sand' :
                            d.dispute_status === 'IN_REVIEW' ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                            'bg-red-50 text-red-800 border border-red-200'
                          }`}>
                            {d.dispute_status}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-charcoal-900">{d.dispute_title}</h3>
                        <p className="text-xs text-charcoal-600 line-clamp-2 leading-relaxed">{d.dispute_description}</p>

                        <div className="flex items-center gap-4 text-[11px] text-charcoal-400 pt-1 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> Filed {d.created_at ? formatDate(d.created_at) : '—'}
                          </span>
                          {d.assigned_admin && (
                            <span className="text-indigo-600 font-bold flex items-center gap-1">
                              <UserCog className="w-3 h-3" /> Assigned: {d.assigned_admin}
                            </span>
                          )}
                          {d.resolution_type && (
                            <span className="text-forest-800 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Resolution: {d.resolution_type}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => openDisputeDetail(d)}
                          className="px-3 py-2 rounded-xl bg-ivory-50 hover:bg-ivory-100 border border-sand text-charcoal-700 text-xs font-bold transition-colors flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> Details
                        </button>
                        {d.dispute_status !== 'RESOLVED' && d.dispute_status !== 'CLOSED' && (
                          <>
                            <button
                              onClick={() => handleAssignDispute(d.dispute_id)}
                              className="px-3 py-2 rounded-xl bg-ivory-100 hover:bg-ivory-200 text-charcoal-700 text-xs font-bold transition-colors"
                            >
                              Assign to Me
                            </button>
                            <button
                              onClick={() => {
                                setSelectedDispute(d);
                                setResolveModalOpen(true);
                              }}
                              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors shadow-md shadow-indigo-600/20"
                            >
                              Resolve Dispute
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Complainant & Defendant info if available */}
                    {(d.complainant || d.defendant) && (
                      <div className="mt-4 pt-4 border-t border-sand-light grid sm:grid-cols-2 gap-3">
                        {d.complainant && (
                          <div className="flex items-center gap-3 p-3 bg-sky-50 rounded-xl border border-sky-200">
                            <div className="w-8 h-8 rounded-full bg-sky-500 text-white font-bold text-xs flex items-center justify-center">
                              {d.complainant.first_name?.[0]?.toUpperCase() || '?'}
                            </div>
                            <div>
                              <p className="text-[10px] text-sky-600 font-bold uppercase">Complainant</p>
                              <p className="text-xs font-bold text-charcoal-800">{d.complainant.first_name} {d.complainant.last_name}</p>
                              <p className="text-[10px] text-charcoal-400">{d.complainant.phone}</p>
                            </div>
                          </div>
                        )}
                        {d.defendant && (
                          <div className="flex items-center gap-3 p-3 bg-red-50 rounded-xl border border-red-200">
                            <div className="w-8 h-8 rounded-full bg-red-500 text-white font-bold text-xs flex items-center justify-center">
                              {d.defendant.first_name?.[0]?.toUpperCase() || '?'}
                            </div>
                            <div>
                              <p className="text-[10px] text-red-600 font-bold uppercase">Defendant</p>
                              <p className="text-xs font-bold text-charcoal-800">{d.defendant.first_name} {d.defendant.last_name}</p>
                              <p className="text-[10px] text-charcoal-400">{d.defendant.phone}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            <Pagination page={disputePage} totalPages={disputeTotalPages} onPageChange={setDisputePage} />
          </div>
        )}

      </div>

      {/* ══════════════════════════════════════════════════════════════════════════
          MODAL: Resolve Dispute
      ═══════════════════════════════════════════════════════════════════════════ */}
      {resolveModalOpen && selectedDispute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" onClick={() => setResolveModalOpen(false)}>
          <div className="bg-white rounded-panel border border-sand max-w-lg w-full p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-sand-light">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-indigo-600" />
                <h3 className="text-sm font-bold text-charcoal-900">
                  Resolve Dispute #{selectedDispute.dispute_id}
                </h3>
              </div>
              <button
                onClick={() => setResolveModalOpen(false)}
                className="p-1.5 text-charcoal-400 hover:text-charcoal-600 rounded-lg hover:bg-ivory-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Dispute Summary */}
            <div className="p-3 bg-ivory-50 rounded-card border border-sand-light">
              <p className="text-xs font-bold text-charcoal-800">{selectedDispute.dispute_title}</p>
              <p className="text-[10px] text-charcoal-500 mt-1 line-clamp-2">{selectedDispute.dispute_description}</p>
              <div className="flex items-center gap-3 mt-2">
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                  selectedDispute.priority === 'HIGH' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                }`}>
                  {selectedDispute.priority}
                </span>
                <span className="text-[10px] text-charcoal-400">{selectedDispute.dispute_type} · Ref #{selectedDispute.reference_id}</span>
              </div>
            </div>

            <form onSubmit={handleResolveSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-charcoal-700 mb-1.5">Resolution Action</label>
                <select
                  value={resolveForm.resolution_type}
                  onChange={(e) => setResolveForm((p) => ({ ...p, resolution_type: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-ivory-50 border border-sand rounded-xl font-bold text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="REFUND">Issue Full / Partial Refund</option>
                  <option value="WARNING">Issue Formal Warning to Offender</option>
                  <option value="BAN">Ban / Suspend Offender Account</option>
                  <option value="NO_ACTION">Dismiss / No Action Required</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-charcoal-700 mb-1.5">Resolution Directives &amp; Audit Notes</label>
                <textarea
                  rows="4"
                  placeholder="Explain why this resolution was taken, include any evidence reviewed..."
                  value={resolveForm.resolution}
                  onChange={(e) => setResolveForm((p) => ({ ...p, resolution: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-ivory-50 border border-sand rounded-xl text-charcoal-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-sand-light">
                <button
                  type="button"
                  onClick={() => setResolveModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-charcoal-600 font-bold hover:bg-ivory-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingResolve}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold shadow-md shadow-indigo-600/20 flex items-center gap-1.5 transition-colors"
                >
                  {submittingResolve ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  {submittingResolve ? 'Resolving...' : 'Confirm Resolution'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════
          MODAL: Dispute Detail View
      ═══════════════════════════════════════════════════════════════════════════ */}
      {detailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" onClick={() => { setDetailModalOpen(false); setDetailData(null); }}>
          <div className="bg-white rounded-panel border border-sand max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl space-y-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-sand-light">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <h3 className="text-sm font-bold text-charcoal-900">Dispute Detail</h3>
              </div>
              <button
                onClick={() => { setDetailModalOpen(false); setDetailData(null); }}
                className="p-1.5 text-charcoal-400 hover:text-charcoal-600 rounded-lg hover:bg-ivory-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {detailLoading ? (
              <div className="py-12 text-center">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
                <p className="text-xs text-charcoal-400 mt-2">Loading dispute details...</p>
              </div>
            ) : detailData ? (
              <div className="space-y-5">
                {/* Header badges */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black text-charcoal-900">#{detailData.dispute_id}</span>
                  <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                    detailData.priority === 'HIGH' ? 'bg-red-100 text-red-700 border border-red-200' : (detailData.priority === 'MEDIUM' ? 'bg-amber-100 text-amber-700 border border-amber-200' : 'bg-ivory-100 text-charcoal-600 border border-sand')
                  }`}>
                    {detailData.priority} Priority
                  </span>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md border border-indigo-200">
                    {detailData.dispute_type}
                  </span>
                  <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                    detailData.dispute_status === 'RESOLVED' ? 'bg-forest-100 text-forest-800 border border-forest-200' :
                    detailData.dispute_status === 'CLOSED' ? 'bg-ivory-100 text-charcoal-600 border border-sand' :
                    detailData.dispute_status === 'IN_REVIEW' ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                    'bg-red-50 text-red-800 border border-red-200'
                  }`}>
                    {detailData.dispute_status}
                  </span>
                </div>

                {/* Title & Description */}
                <div>
                  <h4 className="text-base font-bold text-charcoal-900 mb-1">{detailData.dispute_title}</h4>
                  <p className="text-xs text-charcoal-600 leading-relaxed whitespace-pre-wrap">{detailData.dispute_description}</p>
                </div>

                {/* Reference */}
                <div className="bg-ivory-50 rounded-card border border-sand-light p-4">
                  <p className="text-[10px] font-bold text-charcoal-500 uppercase mb-2">Reference</p>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-charcoal-400 font-bold">Type</p>
                      <p className="text-charcoal-800 font-bold">{detailData.dispute_type}</p>
                    </div>
                    <div>
                      <p className="text-charcoal-400 font-bold">Reference ID</p>
                      <p className="text-charcoal-800 font-bold">#{detailData.reference_id}</p>
                    </div>
                    <div>
                      <p className="text-charcoal-400 font-bold">Filed On</p>
                      <p className="text-charcoal-800 font-bold">{detailData.created_at ? formatDate(detailData.created_at) : '—'}</p>
                    </div>
                    <div>
                      <p className="text-charcoal-400 font-bold">Assigned Admin</p>
                      <p className="text-charcoal-800 font-bold">{detailData.assigned_admin || 'Unassigned'}</p>
                    </div>
                  </div>
                </div>

                {/* Parties */}
                <div className="grid sm:grid-cols-2 gap-3">
                  {detailData.complainant && (
                    <div className="p-4 bg-sky-50 rounded-card border border-sky-200">
                      <p className="text-[10px] text-sky-600 font-bold uppercase mb-2">Complainant (Filed By)</p>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-sky-500 text-white font-bold text-sm flex items-center justify-center">
                          {detailData.complainant.first_name?.[0]?.toUpperCase() || '?'}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-charcoal-800">{detailData.complainant.first_name} {detailData.complainant.last_name}</p>
                          <p className="text-[10px] text-charcoal-500">{detailData.complainant.phone} · {detailData.complainant.email}</p>
                          <div className="flex gap-1 mt-1">
                            {(detailData.complainant.roles || []).map(r => (
                              <span key={r} className="text-[9px] px-1.5 py-0.5 bg-sky-100 text-sky-700 rounded font-bold">{r}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  {detailData.defendant && (
                    <div className="p-4 bg-red-50 rounded-card border border-red-200">
                      <p className="text-[10px] text-red-600 font-bold uppercase mb-2">Defendant (Complained Against)</p>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-red-500 text-white font-bold text-sm flex items-center justify-center">
                          {detailData.defendant.first_name?.[0]?.toUpperCase() || '?'}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-charcoal-800">{detailData.defendant.first_name} {detailData.defendant.last_name}</p>
                          <p className="text-[10px] text-charcoal-500">{detailData.defendant.phone} · {detailData.defendant.email}</p>
                          <div className="flex gap-1 mt-1">
                            {(detailData.defendant.roles || []).map(r => (
                              <span key={r} className="text-[9px] px-1.5 py-0.5 bg-red-100 text-red-700 rounded font-bold">{r}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Evidence */}
                {detailData.evidence_url && (
                  <div className="bg-amber-50 rounded-card border border-amber-200 p-4">
                    <p className="text-[10px] text-amber-600 font-bold uppercase mb-1">Evidence Submitted</p>
                    <a href={sanitizeUrl(detailData.evidence_url)} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-600 font-bold hover:underline flex items-center gap-1">
                      <ExternalLink className="w-3 h-3" /> View evidence attachment
                    </a>
                  </div>
                )}

                {/* Resolution (if resolved) */}
                {detailData.resolution && (
                  <div className="bg-forest-50 rounded-card border border-forest-200 p-4">
                    <p className="text-[10px] text-forest-700 font-bold uppercase mb-1">Resolution</p>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-forest-100 text-forest-800 rounded-full">{detailData.resolution_type}</span>
                      {detailData.resolved_at && (
                        <span className="text-[10px] text-charcoal-400">Resolved on {formatDate(detailData.resolved_at)}</span>
                      )}
                    </div>
                    <p className="text-xs text-charcoal-700 leading-relaxed whitespace-pre-wrap">{detailData.resolution}</p>
                  </div>
                )}

                {/* Actions */}
                {detailData.dispute_status !== 'RESOLVED' && detailData.dispute_status !== 'CLOSED' && (
                  <div className="flex items-center gap-3 pt-3 border-t border-sand-light">
                    <button
                      onClick={() => handleAssignDispute(detailData.dispute_id)}
                      className="px-4 py-2.5 rounded-xl bg-ivory-100 hover:bg-ivory-200 text-charcoal-700 text-xs font-bold transition-colors"
                    >
                      Assign to Me
                    </button>
                    <button
                      onClick={() => {
                        setSelectedDispute(detailData);
                        setDetailModalOpen(false);
                        setDetailData(null);
                        setResolveModalOpen(true);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors shadow-md shadow-indigo-600/20"
                    >
                      Resolve This Dispute
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════
          MODAL: User Detail View
      ═══════════════════════════════════════════════════════════════════════════ */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" onClick={() => setSelectedUser(null)}>
          <div className="bg-white rounded-panel border border-sand max-w-md w-full p-6 shadow-2xl space-y-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-sand-light">
              <h3 className="text-sm font-bold text-charcoal-900 flex items-center gap-2">
                <UserCog className="w-4 h-4 text-indigo-600" /> User Profile
              </h3>
              <button
                onClick={() => setSelectedUser(null)}
                className="p-1.5 text-charcoal-400 hover:text-charcoal-600 rounded-lg hover:bg-ivory-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Avatar & Name */}
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-card bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-black text-xl flex items-center justify-center shadow-lg">
                {selectedUser.first_name?.[0]?.toUpperCase() || 'U'}
              </div>
              <div>
                <h4 className="text-lg font-bold text-charcoal-900">{selectedUser.first_name} {selectedUser.last_name}</h4>
                <p className="text-[10px] text-charcoal-400 font-mono">ID: {selectedUser.id}</p>
              </div>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-ivory-50 rounded-xl border border-sand-light">
                <p className="text-[10px] text-charcoal-400 font-bold uppercase mb-0.5">Phone</p>
                <p className="text-xs font-bold text-charcoal-800 flex items-center gap-1"><Phone className="w-3 h-3 text-charcoal-400" /> {selectedUser.phone}</p>
              </div>
              <div className="p-3 bg-ivory-50 rounded-xl border border-sand-light">
                <p className="text-[10px] text-charcoal-400 font-bold uppercase mb-0.5">Email</p>
                <p className="text-xs font-bold text-charcoal-800 truncate flex items-center gap-1"><Mail className="w-3 h-3 text-charcoal-400" /> {selectedUser.email}</p>
              </div>
              <div className="p-3 bg-ivory-50 rounded-xl border border-sand-light">
                <p className="text-[10px] text-charcoal-400 font-bold uppercase mb-0.5">Gender</p>
                <p className="text-xs font-bold text-charcoal-800 capitalize">{selectedUser.gender || '—'}</p>
              </div>
              <div className="p-3 bg-ivory-50 rounded-xl border border-sand-light">
                <p className="text-[10px] text-charcoal-400 font-bold uppercase mb-0.5">Joined</p>
                <p className="text-xs font-bold text-charcoal-800">{selectedUser.created_at ? formatDate(selectedUser.created_at) : '—'}</p>
              </div>
            </div>

            {/* Roles */}
            <div>
              <p className="text-[10px] text-charcoal-400 font-bold uppercase mb-2">Roles</p>
              <div className="flex flex-wrap gap-1.5">
                {(selectedUser.roles || []).map(r => {
                  const roleColors = {
                    FARMER: 'bg-forest-50 text-forest-800 border-forest-200',
                    EQUIPMENT_OWNER: 'bg-violet-50 text-violet-700 border-violet-200',
                    SELLER: 'bg-orange-50 text-orange-700 border-orange-200',
                    PRODUCT_SELLER: 'bg-orange-50 text-orange-700 border-orange-200',
                    ADMIN: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                  };
                  return (
                    <span key={r} className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border ${roleColors[r] || 'bg-ivory-100 text-charcoal-700 border-sand'}`}>
                      {r.replace(/_/g, ' ')}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Status Badges */}
            <div className="flex items-center gap-3">
              {selectedUser.is_verified ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-forest-50 text-forest-800 border border-forest-200">
                  <CheckCircle2 className="w-4 h-4" /> KYC Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  <Clock className="w-4 h-4" /> KYC Pending
                </span>
              )}
              {selectedUser.is_active ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-forest-50 text-forest-800 border border-forest-200">
                  Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-red-50 text-red-700 border border-red-200">
                  <Ban className="w-3.5 h-3.5" /> Banned
                </span>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-3 border-t border-sand-light">
              {!selectedUser.is_verified ? (
                <button
                  onClick={() => { handleVerifyUser(selectedUser.id, 'verified'); setSelectedUser(null); }}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-forest-800 hover:bg-forest-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                >
                  <UserCheck className="w-4 h-4" /> Approve KYC
                </button>
              ) : (
                <button
                  onClick={() => { handleVerifyUser(selectedUser.id, 'rejected'); setSelectedUser(null); }}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-ivory-100 hover:bg-red-50 hover:text-red-700 text-charcoal-600 text-xs font-bold transition-colors"
                >
                  Revoke Verification
                </button>
              )}
              <button
                onClick={() => { handleToggleUserActive(selectedUser.id, selectedUser.is_active); setSelectedUser(null); }}
                className={`flex-1 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                  selectedUser.is_active
                    ? 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200'
                    : 'bg-forest-50 hover:bg-forest-100 text-forest-800 border border-forest-200'
                }`}
              >
                {selectedUser.is_active ? <><Ban className="w-4 h-4" /> Ban Account</> : <><Check className="w-4 h-4" /> Activate</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
