import React from 'react';
import { Link } from 'react-router-dom';
import {
  Tractor, ShieldCheck, Truck, Headphones, CheckCircle2,
  Star, MapPin, ArrowRight,
  TrendingUp, Users, Award,
  Zap, BarChart2, CloudSun, ShoppingBag,
  Sparkles, Globe2, Quote, PhoneCall,
  User, LayoutDashboard, Calendar, LogOut,
  Sprout, BadgeCheck, Clock, Check
} from 'lucide-react';
import HeroCarousel from '../components/home/HeroCarousel';
import CategoryBar from '../components/home/CategoryBar';
import TrustBadges from '../components/home/TrustBadges';
import { useLanguageStore } from '../context/useLanguageStore';
import { useAuthStore } from '../context/useAuthStore';

// ─── Sub-components ───────────────────────────────────────────────────────────

function EquipmentSpotlightCard({ name, category, rate, rating, reviews, available, badge, bookNowText, availableText, bookedText }) {
  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden hover:border-emerald-600/40 transition-all duration-300 flex flex-col md:flex-row group">
      <div className="md:w-5/12 bg-slate-100 flex items-center justify-center p-8 relative overflow-hidden border-b md:border-b-0 md:border-r border-slate-200/80">
        <Tractor className="w-24 h-24 text-emerald-800/70 group-hover:scale-105 transition-transform duration-300" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {available ? (
            <span className="text-[10px] font-bold px-2.5 py-0.5 bg-emerald-700 text-white rounded-md tracking-wide">
              {availableText || "Available"}
            </span>
          ) : (
            <span className="text-[10px] font-bold px-2.5 py-0.5 bg-slate-600 text-white rounded-md">
              {bookedText || "Booked"}
            </span>
          )}
          <span className="text-[10px] font-bold px-2.5 py-0.5 bg-amber-600 text-white rounded-md">
            {badge}
          </span>
        </div>
      </div>
      <div className="p-6 md:w-7/12 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">{category}</span>
            <div className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span className="text-xs font-bold text-slate-900">{rating}</span>
              <span className="text-[11px] text-slate-500">({reviews})</span>
            </div>
          </div>
          <h3 className="text-xl font-bold text-slate-900 mt-2 font-heading group-hover:text-emerald-800 transition-colors">
            {name}
          </h3>
          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
            Full-service agricultural workhorse equipped with high-torque engine, GPS tracking, and verified certified machine operator.
          </p>
          <div className="grid grid-cols-2 gap-2 mt-4 text-[11px] text-slate-600">
            <div className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>Fuel Efficient</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>Certified Driver</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>Rotavator Ready</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>Same-Day Dispatch</span>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-100">
          <div>
            <span className="text-xs text-slate-500 block">Rate tariff</span>
            <span className="text-xl font-black text-slate-900 font-heading">{rate}</span>
          </div>
          <Link
            to="/equipment"
            className="text-xs font-bold px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg shadow-2xs hover:shadow-xs transition-all active:scale-95"
          >
            {bookNowText || "Book Now"}
          </Link>
        </div>
      </div>
    </div>
  );
}

function EquipmentCompactCard({ name, category, rate, rating, reviews, available, badge, bookNowText, availableText, bookedText }) {
  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden hover:border-emerald-600/40 transition-all duration-300 flex flex-col group">
      <div className="h-36 bg-slate-100 flex items-center justify-center relative overflow-hidden border-b border-slate-200/70">
        <Tractor className="w-14 h-14 text-emerald-800/60 group-hover:scale-105 transition-transform duration-300" />
        <div className="absolute top-2.5 left-2.5 flex gap-1.5">
          {available ? (
            <span className="text-[9px] font-bold px-2 py-0.5 bg-emerald-700 text-white rounded">
              {availableText || "Available"}
            </span>
          ) : (
            <span className="text-[9px] font-bold px-2 py-0.5 bg-slate-600 text-white rounded">
              {bookedText || "Booked"}
            </span>
          )}
          <span className="text-[9px] font-bold px-2 py-0.5 bg-amber-600 text-white rounded">
            {badge}
          </span>
        </div>
      </div>
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">{category}</div>
          <h4 className="text-sm font-bold text-slate-900 mt-1 group-hover:text-emerald-800 transition-colors font-heading">
            {name}
          </h4>
          <div className="flex items-center gap-1 mt-1">
            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
            <span className="text-xs font-bold text-slate-800">{rating}</span>
            <span className="text-[10px] text-slate-400">({reviews})</span>
          </div>
        </div>
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
          <div>
            <span className="text-sm font-black text-slate-900 font-heading">{rate}</span>
          </div>
          <Link
            to="/equipment"
            className="text-[11px] font-bold px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-md transition-all active:scale-95"
          >
            {bookNowText || "Book Now"}
          </Link>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function HomePage() {
  const { t, language } = useLanguageStore();
  const { user, isAuthenticated, logout } = useAuthStore();

  const stats = [
    { value: '12,000+', label: t('statFarmers'), sub: 'Verified Indian producers', icon: Users },
    { value: '3,400+', label: t('statEquipment'), sub: 'Harvesters, tractors & drones', icon: Tractor },
    { value: '₹4.2Cr+', label: t('statSavings'), sub: 'Cumulative farmer capital saved', icon: TrendingUp },
    { value: '18 States', label: t('statStates'), sub: 'Interstate APMC connectivity', icon: Globe2 },
  ];

  const steps = [
    {
      step: '01',
      title: t('step1Title'),
      description: t('step1Desc'),
      icon: Users,
    },
    {
      step: '02',
      title: t('step2Title'),
      description: t('step2Desc'),
      icon: Tractor,
    },
    {
      step: '03',
      title: t('step3Title'),
      description: t('step3Desc'),
      icon: ShieldCheck,
    },
    {
      step: '04',
      title: t('step4Title'),
      description: t('step4Desc'),
      icon: TrendingUp,
    },
  ];

  const equipmentHighlights = [
    { name: 'Mahindra 575 DI', category: 'Heavy Tractor (50 HP)', rate: '₹750/hr', rating: 4.9, reviews: 48, available: true, badge: 'Top Rated' },
    { name: 'John Deere 5310', category: 'High-Torque Tractor (55 HP)', rate: '₹900/hr', rating: 4.8, reviews: 36, available: true, badge: 'Premium' },
    { name: 'New Holland TC5.30', category: 'Multi-Crop Harvester', rate: '₹2,200/hr', rating: 4.7, reviews: 21, available: false, badge: 'In Demand' },
    { name: 'Boom Sprayer 3000L', category: 'Precision Agri-Drone', rate: '₹450/hr', rating: 4.8, reviews: 61, available: true, badge: 'Best Value' },
  ];

  return (
    <div className="bg-slate-50 min-h-screen">

      {/* 0. Logged-In User Quick Bar */}
      {isAuthenticated && (
        <div className="bg-[#05170f] text-white border-b border-emerald-900/70 px-4 py-3 shadow-xs">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-900/80 border border-emerald-700/50 text-white font-bold flex items-center justify-center text-xs shadow-xs">
                {user?.first_name ? user.first_name[0].toUpperCase() : 'U'}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white font-heading">
                    Namaste, {user?.first_name || 'Farmer'}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-700/40">
                    Active Session
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  {user?.email || user?.phone ? `Account: ${user.email || user.phone}` : 'Connected to AgriConnect Portal'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Link
                to="/profile"
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs rounded-md shadow-xs transition-all"
              >
                <User className="w-3.5 h-3.5" />
                <span>My Profile &amp; KYC</span>
              </Link>
              <Link
                to="/dashboard"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-md border border-slate-700 transition-all"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </Link>
              <Link
                to="/my-bookings"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-md border border-slate-700 transition-all"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Bookings</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-red-950/80 hover:bg-red-900 text-red-200 hover:text-white font-semibold text-xs rounded-md border border-red-800/40 transition-all ml-1 cursor-pointer"
                title="Log Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. Hero Carousel */}
      <HeroCarousel />

      {/* 2. Stats Bar: Clean Metric Integration (Eliminated blocky cards, integrated hairline dividers) */}
      <section className="py-10 bg-white border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 lg:divide-x divide-slate-200/90 border border-slate-200/90 rounded-2xl bg-white">
            {stats.map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="p-6 sm:p-8 flex flex-col justify-between hover:bg-slate-50/60 transition-colors">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest font-heading">
                      {stat.label}
                    </span>
                    <div className="w-8 h-8 rounded-md bg-emerald-900/10 text-emerald-800 flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <div className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight font-heading">
                      {stat.value}
                    </div>
                    <div className="text-xs text-slate-500 mt-1 font-normal">
                      {stat.sub}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Category Bar */}
      <CategoryBar />

      {/* 4. Core Features: Asymmetric Grid Architecture (Breaking visual boilerplates) */}
      <section className="py-20 bg-slate-50 border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Section Header with Custom Editorial Typography */}
          <div className="max-w-3xl mb-14">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-900/10 text-emerald-800 text-xs font-bold uppercase tracking-wider rounded-md border border-emerald-800/20 mb-3.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
              <span>{t('featSectionTag')}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight font-serif-brand leading-tight">
              {t('featSectionTitle')}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed font-normal">
              {t('featSectionSubtitle')}
            </p>
          </div>

          {/* Asymmetric Bento Architecture: Core Value Proposition physically dominant */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Primary Flagship (Spans 7 cols): On-Demand Machinery Fleet */}
            <div className="lg:col-span-7 bg-[#071d13] text-white border border-emerald-900/70 rounded-2xl p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden group">
              <div 
                className="absolute inset-0 pointer-events-none opacity-10"
                style={{
                  backgroundImage: 'radial-gradient(rgba(16, 185, 129, 0.4) 1px, transparent 1px)',
                  backgroundSize: '24px 24px'
                }}
              />
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 bg-emerald-950 text-emerald-300 rounded-md border border-emerald-700/50">
                    Flagship Infrastructure · Escrow Backed
                  </span>
                  <div className="w-12 h-12 rounded-xl bg-emerald-900/60 border border-emerald-700/50 text-emerald-400 flex items-center justify-center">
                    <Tractor className="w-6 h-6" />
                  </div>
                </div>

                <div className="mt-8">
                  <h3 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white font-serif-brand leading-tight">
                    {t('featEquipmentTitle')}
                  </h3>
                  <p className="text-slate-300 text-sm sm:text-base mt-3 leading-relaxed max-w-xl">
                    {t('featEquipmentDesc')}
                  </p>
                </div>

                {/* Direct Telemetry Badges */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-8 pt-6 border-t border-emerald-900/80">
                  <div className="p-3 bg-emerald-950/70 rounded-lg border border-emerald-800/40">
                    <div className="text-[11px] text-slate-400">Tariff Model</div>
                    <div className="text-xs font-bold text-white font-heading mt-0.5">Pay-Per-Hour / Acre</div>
                  </div>
                  <div className="p-3 bg-emerald-950/70 rounded-lg border border-emerald-800/40">
                    <div className="text-[11px] text-slate-400">Inspection Protocol</div>
                    <div className="text-xs font-bold text-white font-heading mt-0.5">Pre-Work Verification</div>
                  </div>
                  <div className="p-3 bg-emerald-950/70 rounded-lg border border-emerald-800/40">
                    <div className="text-[11px] text-slate-400">Payment Security</div>
                    <div className="text-xs font-bold text-emerald-300 font-heading mt-0.5">100% Escrow Hold</div>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-4 relative z-10 flex items-center justify-between">
                <Link
                  to="/equipment"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg shadow-sm transition-all hover:translate-x-0.5"
                >
                  <span>Explore Machinery Fleet</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <span className="text-xs text-emerald-400 font-medium">Over 3,400 active units</span>
              </div>
            </div>

            {/* Secondary Anchor (Spans 5 cols): Certified Agri-Inputs Marketplace */}
            <div className="lg:col-span-5 bg-[#0a1826] text-white border border-slate-800 rounded-2xl p-8 flex flex-col justify-between relative overflow-hidden group">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 bg-slate-900 text-amber-300 rounded-md border border-amber-500/30">
                    Government Certified · Direct Delivery
                  </span>
                  <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-700 text-amber-400 flex items-center justify-center">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                </div>

                <div className="mt-8">
                  <h3 className="text-2xl sm:text-3xl font-bold text-white font-serif-brand leading-tight">
                    {t('featMarketplaceTitle')}
                  </h3>
                  <p className="text-slate-300 text-sm mt-3 leading-relaxed">
                    {t('featMarketplaceDesc')}
                  </p>
                </div>

                <ul className="mt-6 space-y-2.5 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Lab-tested hybrid seeds with certified germination rate</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Bio-fertilizers &amp; organic pesticides from licensed distributors</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Doorstep farm delivery across major agricultural blocks</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-800 flex items-center justify-between">
                <Link
                  to="/marketplace"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-lg border border-slate-700 transition-all"
                >
                  <span>Browse Agri-Inputs</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <span className="text-xs text-slate-400 font-medium">100% Genuine Guarantee</span>
              </div>
            </div>

            {/* Subordinate Feature 1 (Spans 6 cols): Live Mandi APMC Rates */}
            <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-7 flex flex-col justify-between hover:border-slate-300 transition-all shadow-2xs">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 bg-blue-50 text-blue-800 rounded-md border border-blue-200/60 font-heading">
                    Real-Time Mandi Intelligence
                  </span>
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center border border-blue-200/60">
                    <BarChart2 className="w-5 h-5" />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mt-5 font-serif-brand">
                  {t('featMandiTitle')}
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed font-normal">
                  {t('featMandiDesc')}
                </p>

                {/* Mandi Preview Ticker */}
                <div className="mt-5 p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-900 font-heading">Wheat (Kalyan)</span>
                    <span className="text-slate-500 block text-[11px]">APMC Anand, GJ</span>
                  </div>
                  <div className="text-right">
                    <span className="font-extrabold text-slate-900 font-heading">₹2,280/q</span>
                    <span className="text-emerald-700 font-bold block text-[11px]">+3.2% Today</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link
                  to="/mandi"
                  className="text-xs font-bold text-emerald-800 hover:text-emerald-900 flex items-center gap-1.5"
                >
                  <span>Check Live Mandi Prices</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <span className="text-[11px] text-slate-400">Agmarknet synced</span>
              </div>
            </div>

            {/* Subordinate Feature 2 (Spans 6 cols): Hyperlocal Weather Advisory */}
            <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-7 flex flex-col justify-between hover:border-slate-300 transition-all shadow-2xs">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 bg-teal-50 text-teal-800 rounded-md border border-teal-200/60 font-heading">
                    Micro-Climate Forecast
                  </span>
                  <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-800 flex items-center justify-center border border-teal-200/60">
                    <CloudSun className="w-5 h-5" />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mt-5 font-serif-brand">
                  {t('featWeatherTitle')}
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed font-normal">
                  {t('featWeatherDesc')}
                </p>

                {/* Weather Preview Ticker */}
                <div className="mt-5 p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-900 font-heading">Optimal Spray Window</span>
                    <span className="text-slate-500 block text-[11px]">Next 48 Hours: Low Wind (&lt;8 km/h)</span>
                  </div>
                  <div className="text-right">
                    <span className="font-extrabold text-emerald-800 font-heading">Favorable</span>
                    <span className="text-slate-500 block text-[11px]">Rain probability 5%</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link
                  to="/weather"
                  className="text-xs font-bold text-emerald-800 hover:text-emerald-900 flex items-center gap-1.5"
                >
                  <span>View Farm Weather Forecast</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <span className="text-[11px] text-slate-400">IMD radar updated</span>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 5. Featured Equipment Highlights (Breaking 4-column symmetry) */}
      <section className="py-20 bg-white border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-900/10 text-emerald-800 text-xs font-bold uppercase tracking-wider rounded-md border border-emerald-800/20 mb-2.5">
                <Tractor className="w-3.5 h-3.5 text-emerald-700" />
                <span>{t('navEquipment')}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight font-serif-brand">
                {t('heroSlide1Title')}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">{t('badgeVerifiedDesc')}</p>
            </div>
            <Link
              to="/equipment"
              className="group inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-emerald-800 hover:text-emerald-900 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg transition-all self-start sm:self-auto shadow-2xs"
            >
              <span>{t('viewDetails')}</span>
              <span className="group-hover:translate-x-0.5 transition-transform">→</span>
            </Link>
          </div>

          {/* Asymmetric layout: 1 Spotlight Featured Heavy Machine + 3 Complementary Machinery units */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6">
              <EquipmentSpotlightCard
                {...equipmentHighlights[0]}
                bookNowText={t('bookNow')}
                availableText={t('inStock')}
                bookedText={t('outOfStock')}
              />
            </div>
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-4">
              {equipmentHighlights.slice(1).map((eq, i) => (
                <EquipmentCompactCard
                  key={i}
                  {...eq}
                  bookNowText={t('bookNow')}
                  availableText={t('inStock')}
                  bookedText={t('outOfStock')}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. How It Works (Alternating Workflow Pipeline replacing 4 floating circle cards) */}
      <section className="py-20 bg-[#05140d] text-white relative overflow-hidden border-b border-emerald-950">
        <div 
          className="absolute inset-0 pointer-events-none opacity-10"
          style={{
            backgroundImage: 'radial-gradient(rgba(16, 185, 129, 0.3) 1px, transparent 1px)',
            backgroundSize: '30px 30px'
          }}
        />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-950 text-emerald-300 text-xs font-bold uppercase tracking-wider rounded-md mb-3 border border-emerald-800/40">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('howItWorksTag')}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-serif-brand tracking-tight text-white">
              {t('howItWorksTitle')}
            </h2>
            <p className="text-sm text-slate-300 mt-2.5 max-w-lg mx-auto font-normal">
              {t('howItWorksSubtitle')}
            </p>
          </div>

          {/* Sequential Architectural Pipeline with Subtle Hairline Dividers */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 lg:divide-x divide-emerald-950/80 border border-emerald-900/60 rounded-2xl bg-[#081f14]">
            {steps.map((stepItem, i) => {
              const Icon = stepItem.icon;
              return (
                <div key={i} className="p-7 sm:p-8 flex flex-col justify-between hover:bg-emerald-950/40 transition-colors">
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <span className="text-2xl font-black font-heading text-emerald-400/90 tracking-tight">
                        {stepItem.step}
                      </span>
                      <div className="w-10 h-10 rounded-lg bg-emerald-900/60 text-emerald-300 border border-emerald-700/50 flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>
                    <h3 className="text-base font-bold text-white font-heading tracking-tight">
                      {stepItem.title}
                    </h3>
                    <p className="text-xs text-slate-300 mt-2 leading-relaxed font-normal">
                      {stepItem.description}
                    </p>
                  </div>
                  <div className="mt-6 pt-3 border-t border-emerald-950 text-[11px] text-emerald-400 font-medium">
                    Verified milestone
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-12 text-center">
            <Link
              to="/equipment"
              id="home-primary-rent-btn"
              className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg shadow-sm transition-all"
            >
              <span>Explore Farm Fleet</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 7. Testimonials: Asymmetric Farmer Voice Architecture */}
      <section className="py-20 bg-white border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-800 text-xs font-bold uppercase tracking-wider rounded-md mb-3 border border-amber-200">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>{t('testimonialsTag')}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 font-serif-brand tracking-tight">
              {t('testimonialsTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-lg mx-auto">{t('testimonialsSubtitle')}</p>
          </div>

          {/* Asymmetric Case Study & Testimonial Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Featured Wide In-Depth Testimonial */}
            <div className="lg:col-span-7 bg-slate-50 border border-slate-200/90 rounded-2xl p-8 flex flex-col justify-between relative">
              <Quote className="absolute top-6 right-6 w-10 h-10 text-slate-200 pointer-events-none" />
              <div>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-emerald-800 text-white font-bold text-sm flex items-center justify-center shrink-0">
                    R
                  </div>
                  <div>
                    <div className="text-base font-bold text-slate-900 font-heading">Rajesh Patel</div>
                    <div className="flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-emerald-700" /> Anand, Gujarat
                    </div>
                  </div>
                  <span className="ml-auto inline-flex items-center gap-1 text-[11px] px-3 py-1 bg-emerald-100 text-emerald-800 rounded-md font-semibold">
                    <Sprout className="w-3 h-3 text-emerald-700" /> Wheat Cultivator
                  </span>
                </div>
                <div className="flex gap-1 mt-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-500 text-amber-500" />
                  ))}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed mt-4 font-serif-brand italic">
                  "{language === 'Hindi'
                    ? 'एग्रीकनेक्ट ने इस सीजन में मेरे ₹80,000 बचाए! मैंने ₹18 लाख की नई मशीन खरीदने के बजाय सिर्फ ₹950/घंटा में कंबाइन हार्वेस्टर किराए पर लिया।'
                    : language === 'Marathi'
                    ? 'अ‍ॅग्रीकनेक्टमुळे या हंगामात माझे ₹८०,००० वाचले! १८ लाख रुपयांचे यंत्र खरेदी करण्याऐवजी फक्त ₹९५०/तास दराने हार्वेस्टर भाड्याने मिळाले.'
                    : 'AgriConnect saved me ₹80,000 this season! I rented a combine harvester for just ₹950/hour instead of buying one for ₹18 lakh.'}"
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                <span>Verified Escrow Booking · Rented Combine Harvester</span>
                <span className="font-bold text-emerald-800">Saved 42% on Harvesting</span>
              </div>
            </div>

            {/* Two Stacked Verified Testimonials */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              
              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-teal-800 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      S
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 font-heading">Sunita Devi</div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500">
                        <MapPin className="w-3 h-3 text-emerald-700" /> Nashik, Maharashtra
                      </div>
                    </div>
                    <span className="ml-auto inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 bg-teal-100 text-teal-800 rounded font-semibold">
                      <Tractor className="w-3 h-3 text-teal-700" /> Fleet Owner
                    </span>
                  </div>
                  <div className="flex gap-1 mt-2.5">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-amber-500 text-amber-500" />
                    ))}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed mt-2.5 italic">
                    "{language === 'Hindi'
                      ? 'मैंने अपना खाली ट्रैक्टर लिस्ट किया और अब ऑफ-सीजन में हर महीने ₹25,000 अतिरिक्त कमाती हूँ।'
                      : language === 'Marathi'
                      ? 'माझा रिकामा ट्रॅक्टर लिस्ट केला आणि आता दरमहा ₹२५,००० अतिरिक्त उत्पन्न मिळते.'
                      : 'I listed my idle tractor and now earn ₹25,000 extra per month during off-season. Payouts are on time.'}"
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-amber-800 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      M
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 font-heading">Mohan Kumar</div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500">
                        <MapPin className="w-3 h-3 text-emerald-700" /> Ludhiana, Punjab
                      </div>
                    </div>
                    <span className="ml-auto inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 bg-amber-100 text-amber-800 rounded font-semibold">
                      <TrendingUp className="w-3 h-3 text-amber-700" /> APMC Trader
                    </span>
                  </div>
                  <div className="flex gap-1 mt-2.5">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-amber-500 text-amber-500" />
                    ))}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed mt-2.5 italic">
                    "{language === 'Hindi'
                      ? 'लाइव मंडी भाव फीचर बहुत उपयोगी है। एग्रीकनेक्ट के अलर्ट से मैंने अपना गेहूं ₹2,200/क्विंटल में बेचा।'
                      : language === 'Marathi'
                      ? 'थेट बाजारभाव सुविधेमुळे मला गव्हासाठी प्रति क्विंटल ₹२,२०० भाव मिळाला.'
                      : 'The live mandi prices feature is a game changer. I waited 3 days and sold at ₹2,200/quintal.'}"
                  </p>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* 8. Trust Badges (Integrated Assurance Ledger) */}
      <TrustBadges />

      {/* 9. CTA Banner: Solid Enterprise Brand Styling (Zero emoji watermarks) */}
      <section className="py-20 bg-[#072418] border-t border-emerald-900/60 relative overflow-hidden">
        {/* Architectural Subtle Pattern */}
        <div 
          className="absolute inset-0 pointer-events-none opacity-10"
          style={{
            backgroundImage: 'radial-gradient(rgba(16, 185, 129, 0.35) 1px, transparent 1px)',
            backgroundSize: '28px 28px'
          }}
        />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-950 text-emerald-300 text-xs font-bold uppercase tracking-wider rounded-md mb-6 border border-emerald-800/40">
            <BadgeCheck className="w-4 h-4 text-emerald-400" />
            <span>AgriConnect National Farm Network</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-bold text-white leading-tight font-serif-brand tracking-tight">
            {t('ctaTitle')}
          </h2>

          <p className="text-slate-300 text-sm sm:text-base mt-4 max-w-2xl mx-auto leading-relaxed font-normal">
            {t('ctaSubtitle')}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-8">
            <Link
              to="/equipment"
              id="home-cta-rent-btn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-lg transition-all"
            >
              <span>Rent Equipment Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/owner/register"
              id="home-cta-equipment-btn"
              className="w-full sm:w-auto px-7 py-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-sm rounded-lg transition-all"
            >
              {t('ctaRegisterOwner')} →
            </Link>
          </div>

          <div className="mt-8 flex items-center justify-center gap-2 text-slate-300 text-xs">
            <PhoneCall className="w-4 h-4 text-emerald-400" />
            <span>{t('helpline')} ({t('tollFree')}): <strong className="text-white font-semibold">1800-3000-2434</strong> · 24/7 Dedicated Support Line</span>
          </div>
        </div>
      </section>

    </div>
  );
}
