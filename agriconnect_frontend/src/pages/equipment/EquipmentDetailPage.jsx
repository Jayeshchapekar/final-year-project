import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { equipmentApi } from '../../api/equipmentApi';
import { useAuthStore } from '../../context/useAuthStore';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import { reviewsApi } from '../../api/reviewsApi';
import RatingSummaryCard from '../../components/reviews/RatingSummaryCard';
import ReviewList from '../../components/reviews/ReviewList';
import WriteReviewModal from '../../components/reviews/WriteReviewModal';
import {
  Tractor, Star, MapPin, ShieldCheck, User, Clock, Calendar,
  CheckCircle2, Phone, Tag, Info, Loader2, ArrowLeft, ChevronLeft,
  ChevronRight, Zap, Award, Truck, Headphones, BadgeCheck,
  MessageSquare, TrendingUp, ImageOff, CalendarDays, DollarSign,
  Share2, Heart, ExternalLink
} from 'lucide-react';

// ─── Mini Components ──────────────────────────────────────────────────────────

const SpecItem = React.memo(function SpecItem({ icon: Icon, label, value, highlight }) {
  return (
    <div className={`flex items-start gap-3 p-3 rounded-xl border transition-all ${
      highlight ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-slate-100 hover:border-slate-200'
    }`}>
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
        highlight ? 'bg-emerald-100' : 'bg-white border border-slate-200'
      }`}>
        <Icon className={`w-4 h-4 ${highlight ? 'text-emerald-600' : 'text-slate-500'}`} />
      </div>
      <div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
        <p className={`text-sm font-bold mt-0.5 ${highlight ? 'text-emerald-700' : 'text-slate-800'}`}>{value}</p>
      </div>
    </div>
  );
});

const TrustItem = React.memo(function TrustItem({ icon: Icon, text }) {
  return (
    <div className="flex items-center gap-2 text-xs text-slate-600">
      <Icon className="w-4 h-4 text-emerald-500 shrink-0" />
      <span>{text}</span>
    </div>
  );
});

// ─── Availability Mini Calendar ───────────────────────────────────────────────

const AvailabilityCalendar = React.memo(function AvailabilityCalendar({ slots }) {
  const [monthOffset, setMonthOffset] = useState(0);

  const now = new Date();
  const displayMonth = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const monthName = displayMonth.toLocaleString('en-IN', { month: 'long', year: 'numeric' });

  const firstDay = displayMonth.getDay();
  const daysInMonth = new Date(displayMonth.getFullYear(), displayMonth.getMonth() + 1, 0).getDate();

  // Build a set of available date strings (YYYY-MM-DD) memoized on slots
  const availableDates = useMemo(() => {
    const dates = new Set();
    (slots || []).forEach((slot) => {
      const start = new Date(slot.available_start);
      const end = new Date(slot.available_end);
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        dates.add(d.toISOString().slice(0, 10));
      }
    });
    return dates;
  }, [slots]);

  const todayStr = now.toISOString().slice(0, 10);

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const getDateStr = (day) => {
    const m = String(displayMonth.getMonth() + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${displayMonth.getFullYear()}-${m}-${dd}`;
  };

  const isPast = (day) => getDateStr(day) < todayStr;
  const isAvailable = (day) => availableDates.has(getDateStr(day));
  const isToday = (day) => getDateStr(day) === todayStr;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-emerald-600" />
          Availability Calendar
        </h3>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setMonthOffset((p) => p - 1)}
            disabled={monthOffset <= 0}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-slate-700 px-2 min-w-[110px] text-center">{monthName}</span>
          <button
            onClick={() => setMonthOffset((p) => p + 1)}
            disabled={monthOffset >= 2}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <div key={d} className="text-center text-[10px] font-bold text-slate-400 py-1">{d}</div>
        ))}
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((day, idx) => {
          if (!day) return <div key={`blank-${idx}`} />;
          const past = isPast(day);
          const avail = isAvailable(day);
          const today = isToday(day);
          return (
            <div
              key={day}
              title={avail ? 'Available' : past ? 'Past' : 'Unavailable'}
              className={`aspect-square flex items-center justify-center rounded-lg text-xs font-semibold transition-all ${
                today
                  ? 'ring-2 ring-emerald-500 bg-emerald-50 text-emerald-700 font-extrabold'
                  : avail && !past
                  ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-300'
                  : past
                  ? 'text-slate-300'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              {day}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mt-4 pt-3 border-t border-slate-100">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-emerald-500" />
          <span className="text-[10px] text-slate-500 font-medium">Available</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-slate-200" />
          <span className="text-[10px] text-slate-500 font-medium">Unavailable</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded ring-2 ring-emerald-500 bg-emerald-50" />
          <span className="text-[10px] text-slate-500 font-medium">Today</span>
        </div>
      </div>
    </div>
  );
});

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function EquipmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  const [equipment, setEquipment] = useState(null);
  const [services, setServices] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);
  const [activeImg, setActiveImg] = useState(0);
  const [saved, setSaved] = useState(false);

  // Reviews state
  const [ratingSummary, setRatingSummary] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [writeReviewOpen, setWriteReviewOpen] = useState(false);

  const [form, setForm] = useState({
    service_id: '',
    booking_start: '',
    booking_end: '',
    operator_selected: false,
    booking_note: '',
  });

  const fetchReviewsData = async () => {
    try {
      const [sumRes, revRes] = await Promise.all([
        reviewsApi.getRatingSummary('EQUIPMENT', Number(id)).catch(() => null),
        reviewsApi.getReviews('EQUIPMENT', Number(id)).catch(() => ({ items: [] })),
      ]);
      setRatingSummary(sumRes);
      setReviews(revRes?.items || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchDetails();
    fetchReviewsData();
  }, [id]);

  const fetchDetails = async () => {
    setLoading(true);
    try {
      const [eqRes, svcRes, availRes] = await Promise.all([
        equipmentApi.getEquipmentById(id),
        equipmentApi.getServices().catch(() => []),
        equipmentApi.getAvailability(id).catch(() => []),
      ]);
      setEquipment(eqRes);
      setServices(Array.isArray(svcRes) ? svcRes : []);
      setAvailability(Array.isArray(availRes) ? availRes : []);
      if (eqRes?.pricing?.length > 0) {
        setForm((f) => ({ ...f, service_id: eqRes.pricing[0].service_id }));
      }
    } catch {
      toast.error('Equipment not found');
      navigate('/equipment');
    } finally {
      setLoading(false);
    }
  };

  // ── Cost Calculator (Memoized) ─────────────────────────────
  const selectedPricing = equipment?.pricing?.find((p) => p.service_id === form.service_id);

  const cost = useMemo(() => {
    if (!form.booking_start || !form.booking_end || !selectedPricing) return null;
    const ms = new Date(form.booking_end) - new Date(form.booking_start);
    const hours = ms / (1000 * 60 * 60);
    if (hours <= 0) return null;
    const machineCharge = (selectedPricing.price || 0) * hours;
    const operatorCharge =
      form.operator_selected && equipment?.operator_charge
        ? equipment.operator_charge * hours
        : 0;
    return {
      hours: hours.toFixed(1),
      machine: machineCharge,
      operator: operatorCharge,
      total: machineCharge + operatorCharge,
    };
  }, [form.booking_start, form.booking_end, form.operator_selected, selectedPricing, equipment?.operator_charge]);

  // ── Booking Submit ─────────────────────────────────────────
  const handleBook = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please login to book equipment');
      navigate('/login');
      return;
    }
    if (!form.service_id) { toast.error('Select a service type'); return; }
    if (!form.booking_start || !form.booking_end) { toast.error('Select booking start and end time'); return; }
    if (new Date(form.booking_end) <= new Date(form.booking_start)) {
      toast.error('End time must be after start time');
      return;
    }

    setIsBooking(true);
    try {
      await equipmentApi.bookEquipment(id, { equipment_id: id, ...form });
      toast.success('🎉 Booking request sent! The owner will confirm shortly.');
      navigate('/my-bookings');
    } catch {
      // handled by axios interceptor
    } finally {
      setIsBooking(false);
    }
  };

  // ── Loading State ──────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4 text-slate-400">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-500 flex items-center justify-center shadow-xl shadow-emerald-500/20 animate-pulse">
            <Tractor className="w-8 h-8 text-white" />
          </div>
          <div className="text-center">
            <p className="text-sm font-bold text-slate-600">Loading Equipment Details</p>
            <p className="text-xs text-slate-400 mt-1">Fetching verified machinery info...</p>
          </div>
          <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
        </div>
      </div>
    );
  }

  if (!equipment) return null;

  const images =
    equipment.images?.length > 0
      ? equipment.images.map((img) => img.image_url)
      : [null];

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* ── Breadcrumb Bar ───────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-100 py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 text-xs text-slate-500">
          <Link to="/" className="hover:text-emerald-600 transition-colors">Home</Link>
          <ChevronRight className="w-3 h-3" />
          <Link to="/equipment" className="hover:text-emerald-600 transition-colors">Equipment</Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-slate-800 font-semibold truncate max-w-[200px]">{equipment.equipment_name}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* ── Back + Actions Row ───────────────────────────────────────── */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-emerald-600 transition-colors group"
          >
            <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center group-hover:border-emerald-300 group-hover:bg-emerald-50 transition-all shadow-sm">
              <ArrowLeft className="w-4 h-4" />
            </div>
            Back to Equipment
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setSaved((s) => !s); toast.success(saved ? 'Removed from saved' : 'Saved to wishlist!'); }}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-all ${
                saved ? 'bg-red-50 border-red-200 text-red-600' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-red-500 text-red-500' : ''}`} />
              {saved ? 'Saved' : 'Save'}
            </button>
            <button
              onClick={() => { navigator.clipboard.writeText(window.location.href); toast.success('Link copied!'); }}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-slate-300 transition-all"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* ══ LEFT COLUMN ══════════════════════════════════════════════ */}
          <div className="lg:col-span-2 space-y-6">

            {/* Image Gallery */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="relative h-72 sm:h-96 bg-gradient-to-br from-slate-100 to-emerald-50 flex items-center justify-center group">
                {images[activeImg] ? (
                  <img
                    src={images[activeImg]}
                    alt={equipment.equipment_name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-3 text-slate-300">
                    <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center">
                      <Tractor className="w-12 h-12 text-emerald-400" />
                    </div>
                    <span className="text-sm">No photos yet</span>
                  </div>
                )}

                {/* Overlays */}
                <div className="absolute top-4 left-4 flex flex-col gap-2">
                  <span className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/95 backdrop-blur-md text-white text-xs font-bold rounded-xl shadow-lg">
                    <ShieldCheck className="w-3.5 h-3.5" /> VERIFIED OWNER
                  </span>
                  {equipment.status === 'Available' && (
                    <span className="flex items-center gap-1 px-2.5 py-1 bg-white/90 backdrop-blur-md text-emerald-700 text-xs font-bold rounded-xl shadow border border-emerald-100">
                      <Zap className="w-3 h-3" /> Available Now
                    </span>
                  )}
                </div>

                <div className="absolute top-4 right-4 bg-black/50 backdrop-blur-md text-white text-xs font-bold px-3 py-1.5 rounded-xl">
                  {activeImg + 1} / {images.length}
                </div>

                {/* Image nav arrows */}
                {images.length > 1 && (
                  <>
                    <button
                      onClick={() => setActiveImg((p) => (p === 0 ? images.length - 1 : p - 1))}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center backdrop-blur-md transition-all opacity-0 group-hover:opacity-100"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setActiveImg((p) => (p + 1) % images.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center backdrop-blur-md transition-all opacity-0 group-hover:opacity-100"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {images.length > 1 && (
                <div className="flex gap-2 p-3 overflow-x-auto bg-slate-50 border-t border-slate-100">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImg(idx)}
                      className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                        activeImg === idx ? 'border-emerald-500 shadow-md shadow-emerald-200' : 'border-slate-200 opacity-70 hover:opacity-100'
                      }`}
                    >
                      {img ? (
                        <img
                          src={img}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                          alt={`${equipment.equipment_name || 'Equipment'} thumbnail ${idx + 1}`}
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        />
                      ) : (
                        <div className="w-full h-full bg-slate-100 flex items-center justify-center">
                          <Tractor className="w-5 h-5 text-slate-300" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Equipment Header Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-start justify-between mb-2 flex-wrap gap-3">
                <div>
                  <span className="text-xs font-extrabold text-emerald-600 uppercase tracking-widest">
                    {equipment.brand_name || 'AgriConnect Certified'}
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1 leading-tight">
                    {equipment.equipment_name}
                  </h1>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-100 px-3 py-1.5 rounded-xl">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span className="text-sm font-extrabold text-amber-700">4.8</span>
                    <span className="text-xs text-slate-400">(24 reviews)</span>
                  </div>
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-emerald-500" />
                    Booked 47 times this month
                  </span>
                </div>
              </div>

              <p className="text-slate-600 text-sm leading-relaxed mt-3 border-t border-slate-100 pt-4">
                {equipment.description ||
                  'Heavy-duty agricultural machinery suitable for a wide range of farm operations. Verified owner, maintained regularly with service records.'}
              </p>

              {/* Specs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">
                <SpecItem icon={MapPin} label="District" value={equipment.district || 'Nearby'} />
                <SpecItem icon={User} label="Operator" value={equipment.operator_requirement || 'Optional'} />
                <SpecItem icon={Tag} label="Category" value={equipment.category?.category_name || 'Machinery'} />
                <SpecItem icon={Clock} label="Min. Booking" value="1 Hour" />
                <SpecItem icon={BadgeCheck} label="KYC Verified" value="Yes" highlight />
                <SpecItem icon={CheckCircle2} label="Status" value={equipment.status || 'Available'} highlight />
              </div>
            </div>

            {/* Pricing Table */}
            {equipment.pricing?.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-emerald-600" />
                  Service &amp; Pricing
                  <span className="ml-auto text-[10px] px-2 py-1 bg-emerald-100 text-emerald-700 rounded-full font-bold uppercase tracking-wide">
                    Escrow Protected
                  </span>
                </h2>
                <div className="space-y-2">
                  {equipment.pricing.map((p) => {
                    const svc = services.find((s) => s.id === p.service_id);
                    return (
                      <div
                        key={p.service_id}
                        onClick={() => setForm((f) => ({ ...f, service_id: p.service_id }))}
                        className={`flex items-center justify-between py-3.5 px-4 rounded-xl border cursor-pointer transition-all ${
                          form.service_id === p.service_id
                            ? 'bg-emerald-50 border-emerald-300 shadow-sm'
                            : 'bg-slate-50 border-slate-200 hover:border-emerald-200 hover:bg-emerald-50/50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${
                            form.service_id === p.service_id ? 'border-emerald-600' : 'border-slate-300'
                          }`}>
                            {form.service_id === p.service_id && <div className="w-2 h-2 rounded-full bg-emerald-600" />}
                          </div>
                          <span className="text-sm font-semibold text-slate-800">
                            {svc?.service_name || 'Service'}
                          </span>
                        </div>
                        <span className="text-sm font-extrabold text-emerald-700">
                          {formatCurrency(p.price)}{' '}
                          <span className="text-xs font-normal text-slate-400">/ hr</span>
                        </span>
                      </div>
                    );
                  })}
                  {equipment.operator_charge > 0 && (
                    <div className="flex items-center justify-between py-3.5 px-4 bg-amber-50 rounded-xl border border-amber-200">
                      <span className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                        <User className="w-4 h-4 text-amber-600" /> Operator Charge
                      </span>
                      <span className="text-sm font-extrabold text-amber-700">
                        +{formatCurrency(equipment.operator_charge)}{' '}
                        <span className="text-xs font-normal text-slate-400">/ hr</span>
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Availability Calendar */}
            <AvailabilityCalendar slots={availability} />

            {/* Owner Info Card */}
            {equipment.owner && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <User className="w-5 h-5 text-emerald-600" />
                  Equipment Owner
                </h2>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-500 text-white font-bold text-xl flex items-center justify-center shadow-md shadow-emerald-200">
                    {equipment.owner.first_name?.[0]?.toUpperCase() || 'O'}
                  </div>
                  <div className="flex-1">
                    <p className="text-base font-bold text-slate-900">
                      {equipment.owner.first_name} {equipment.owner.last_name}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                      <MapPin className="w-3 h-3" /> {equipment.district || 'Nearby District'}
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                        <BadgeCheck className="w-3 h-3" /> KYC Verified
                      </span>
                      <span className="text-xs text-slate-400">Member since 2024</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        if (!isAuthenticated) {
                          navigate('/login');
                          return;
                        }
                        const targetId = equipment.owner.id || equipment.owner_id;
                        if (targetId) navigate(`/chat?targetUserId=${targetId}`);
                      }}
                      className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-200 transition-colors"
                      title="Chat with Owner"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Message
                    </button>
                    <a
                      href={`tel:${equipment.owner.phone}`}
                      className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors shadow-md shadow-emerald-600/20"
                    >
                      <Phone className="w-3.5 h-3.5" /> Call
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* Trust Footer */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">AgriConnect Assurance</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TrustItem icon={ShieldCheck} text="100% Escrow payment protection" />
                <TrustItem icon={Truck} text="Hyper-local dispatch & on-site delivery" />
                <TrustItem icon={BadgeCheck} text="Owner KYC & document verified" />
                <TrustItem icon={Headphones} text="24/7 Helpline: 1800-3000-2434" />
              </div>
            </div>

            {/* Ratings & Customer Reviews Section */}
            <div className="space-y-4 pt-2">
              <RatingSummaryCard
                summary={ratingSummary}
                onWriteReview={() => {
                  if (!isAuthenticated) {
                    toast.error('Please log in to rate this equipment');
                    navigate('/login');
                    return;
                  }
                  setWriteReviewOpen(true);
                }}
                title="Customer Ratings & Performance Feedback"
              />

              <ReviewList
                reviews={reviews}
                onRefresh={fetchReviewsData}
                canReply={Boolean(user && (user.id === equipment.owner_id || user.id === equipment.owner?.id))}
                emptyMessage="No farmer reviews for this equipment yet. Be the first to rent and review it!"
              />
            </div>

            {/* Write Review Modal */}
            <WriteReviewModal
              isOpen={writeReviewOpen}
              onClose={() => setWriteReviewOpen(false)}
              reviewType="EQUIPMENT"
              referenceId={id}
              itemName={equipment.name}
              onReviewSubmitted={fetchReviewsData}
            />

          </div>

          {/* ══ RIGHT COLUMN — Booking Panel ═════════════════════════════ */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-4">

              {/* Price Summary */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Starting from</span>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="text-3xl font-extrabold text-slate-900">
                        {equipment.pricing?.length > 0
                          ? formatCurrency(Math.min(...equipment.pricing.map((p) => p.price)))
                          : '₹750'}
                      </span>
                      <span className="text-sm text-slate-500 font-medium">/ hour</span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-200">
                    Save 20%
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span className="text-xs font-bold text-slate-700">4.8</span>
                  <span className="text-xs text-slate-400">(24 reviews)</span>
                  <span className="mx-1 text-slate-300">·</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-xs text-slate-500">Instant Confirmation</span>
                </div>
              </div>

              {/* Booking Form */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
                <div className="bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 p-5 text-white">
                  <div className="flex items-center gap-2 mb-1">
                    <Zap className="w-4 h-4 text-emerald-300" />
                    <h2 className="text-base font-extrabold">Book This Equipment</h2>
                  </div>
                  <p className="text-emerald-200 text-xs">Owner confirms within 2 hours · Escrow secured</p>
                </div>

                <form onSubmit={handleBook} className="p-5 space-y-4">

                  {/* Service */}
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                      Service Type
                    </label>
                    <select
                      id="booking-service"
                      value={form.service_id}
                      onChange={(e) => setForm({ ...form, service_id: e.target.value })}
                      required
                      className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                    >
                      <option value="">— Choose Service Type —</option>
                      {equipment.pricing?.map((p) => {
                        const svc = services.find((s) => s.id === p.service_id);
                        return (
                          <option key={p.service_id} value={p.service_id}>
                            {svc?.service_name || 'Service'} — {formatCurrency(p.price)}/hr
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Date-Time: Start */}
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Booking Start
                    </label>
                    <input
                      id="booking-start"
                      type="datetime-local"
                      value={form.booking_start}
                      min={new Date().toISOString().slice(0, 16)}
                      onChange={(e) => setForm({ ...form, booking_start: e.target.value })}
                      required
                      className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                    />
                  </div>

                  {/* Date-Time: End */}
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Booking End
                    </label>
                    <input
                      id="booking-end"
                      type="datetime-local"
                      value={form.booking_end}
                      min={form.booking_start || new Date().toISOString().slice(0, 16)}
                      onChange={(e) => setForm({ ...form, booking_end: e.target.value })}
                      required
                      className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                    />
                  </div>

                  {/* Operator Toggle */}
                  {equipment.operator_charge > 0 && (
                    <label className="flex items-center justify-between p-3.5 bg-amber-50 border border-amber-200 rounded-xl cursor-pointer hover:bg-amber-100 transition-all">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
                          <User className="w-4 h-4 text-amber-600" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800">Add Certified Operator</p>
                          <p className="text-[10px] text-slate-500">+{formatCurrency(equipment.operator_charge)}/hr</p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={form.operator_selected}
                        onChange={(e) => setForm({ ...form, operator_selected: e.target.checked })}
                        className="w-4 h-4 accent-emerald-600"
                      />
                    </label>
                  )}

                  {/* Notes */}
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                      Special Notes <span className="font-normal normal-case text-slate-400">(optional)</span>
                    </label>
                    <textarea
                      rows={2}
                      placeholder="e.g. field location, crop type, specific requirements..."
                      value={form.booking_note}
                      onChange={(e) => setForm({ ...form, booking_note: e.target.value })}
                      className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all resize-none"
                    />
                  </div>

                  {/* Live Cost Preview */}
                  {cost && (
                    <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-4">
                      <p className="text-[10px] font-extrabold text-emerald-800 uppercase tracking-widest mb-3 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" /> Estimated Cost
                      </p>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs text-slate-600">
                          <span>Machine ({cost.hours} hrs)</span>
                          <span className="font-semibold">{formatCurrency(cost.machine)}</span>
                        </div>
                        {cost.operator > 0 && (
                          <div className="flex justify-between text-xs text-slate-600">
                            <span>Operator ({cost.hours} hrs)</span>
                            <span className="font-semibold">{formatCurrency(cost.operator)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-sm font-extrabold text-emerald-900 border-t border-emerald-200 pt-2 mt-2">
                          <span>Total Estimate</span>
                          <span>{formatCurrency(cost.total)}</span>
                        </div>
                      </div>
                      <p className="text-[10px] text-emerald-600 flex items-center gap-1 mt-2">
                        <Info className="w-3 h-3" /> Paid via escrow after work completion
                      </p>
                    </div>
                  )}

                  {/* Submit */}
                  <button
                    type="submit"
                    id="book-equipment-btn"
                    disabled={isBooking}
                    className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl shadow-lg shadow-emerald-600/20 transition-all hover:scale-[1.01] flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isBooking ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Sending Request...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Send Booking Request
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-2 text-xs text-slate-400 justify-center">
                    <Phone className="w-3.5 h-3.5" />
                    <span>
                      Need help?{' '}
                      <a href="tel:18003000-2434" className="text-emerald-600 font-bold hover:underline">
                        1800-3000-2434
                      </a>
                    </span>
                  </div>
                </form>
              </div>

              {/* Similar Equipment Nudge */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <p className="text-xs text-slate-500 text-center">
                  Looking for more options?{' '}
                  <Link to="/equipment" className="text-emerald-600 font-bold hover:underline">
                    Browse all equipment →
                  </Link>
                </p>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
