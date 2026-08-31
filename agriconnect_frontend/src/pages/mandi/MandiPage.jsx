import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { mandiApi } from '../../api/mandiApi';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { useLanguageStore } from '../../context/useLanguageStore';
import { toast } from 'react-hot-toast';
import {
  TrendingUp, Calculator, Search, MapPin, Navigation, ArrowRight,
  Sparkles, CheckCircle2, ChevronRight, RefreshCw, BarChart3,
  Truck, ShieldCheck, DollarSign, Award, Layers, Sliders, AlertCircle,
  HelpCircle, ChevronDown, ChevronUp, Loader2, ArrowUpRight
} from 'lucide-react';

const COMMON_DISTRICTS = [
  'Pune', 'Nashik', 'Mumbai', 'Solapur', 'Kolhapur', 'Nagpur',
  'Latur', 'Ahmednagar', 'Sangli', 'Indore', 'Delhi', 'Ahmedabad', 'Bengaluru'
];

export default function MandiPage() {
  const { t } = useLanguageStore();
  const [activeTab, setActiveTab] = useState('arbitrage'); // 'arbitrage' | 'rates'
  const [commodities, setCommodities] = useState([]);
  const [states, setStates] = useState([]);

  // ── Arbitrage Calculator State ──────────────────────────────────────────────
  const [calcForm, setCalcForm] = useState({
    commodity: 'Onion',
    quantity_quintals: 50,
    district: 'Pune',
    state: 'Maharashtra',
    user_latitude: null,
    user_longitude: null,
    max_radius_km: 250,
    transport_cost_per_km: 18.0,
    mandi_cess_percent: 1.0,
  });

  const [usingGps, setUsingGps] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [arbitrageResult, setArbitrageResult] = useState(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // ── Live Rates State ────────────────────────────────────────────────────────
  const [ratesCommodity, setRatesCommodity] = useState('Onion');
  const [ratesState, setRatesState] = useState('');
  const [livePrices, setLivePrices] = useState([]);
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [ratesSearchQ, setRatesSearchQ] = useState('');

  // ── 1. Fetch initial commodities & states ───────────────────────────────────
  useEffect(() => {
    mandiApi.getCommodities()
      .then((res) => {
        if (res?.commodities) setCommodities(res.commodities);
        if (res?.states) setStates(res.states);
      })
      .catch(() => {});
  }, []);

  // ── 2. Run initial Arbitrage Calculation on mount ───────────────────────────
  const runArbitrage = useCallback(async (formToUse) => {
    setCalculating(true);
    try {
      const payload = {
        commodity: formToUse.commodity,
        quantity_quintals: Number(formToUse.quantity_quintals),
        district: formToUse.user_latitude ? undefined : formToUse.district,
        state: formToUse.state,
        user_latitude: formToUse.user_latitude || undefined,
        user_longitude: formToUse.user_longitude || undefined,
        max_radius_km: Number(formToUse.max_radius_km),
        transport_cost_per_km: Number(formToUse.transport_cost_per_km),
        mandi_cess_percent: Number(formToUse.mandi_cess_percent),
      };
      const res = await mandiApi.computeArbitrage(payload);
      setArbitrageResult(res);
    } catch {
      toast.error('Failed to calculate mandi arbitrage');
    } finally {
      setCalculating(false);
    }
  }, []);

  useEffect(() => {
    runArbitrage(calcForm);
  }, []);

  // ── 3. Fetch Live Rates ─────────────────────────────────────────────────────
  const fetchLiveRates = useCallback(async () => {
    setLoadingPrices(true);
    try {
      const res = await mandiApi.getLivePrices({
        commodity: ratesCommodity,
        state: ratesState || undefined,
      });
      setLivePrices(Array.isArray(res) ? res : []);
    } catch {
      toast.error('Failed to fetch live mandi prices');
    } finally {
      setLoadingPrices(false);
    }
  }, [ratesCommodity, ratesState]);

  useEffect(() => {
    if (activeTab === 'rates') {
      fetchLiveRates();
    }
  }, [activeTab, fetchLiveRates]);

  // ── 4. GPS Geolocation handler ──────────────────────────────────────────────
  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    setUsingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCalcForm((prev) => ({
          ...prev,
          user_latitude: pos.coords.latitude,
          user_longitude: pos.coords.longitude,
        }));
        toast.success(`📍 Located: (${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)})`);
        setUsingGps(false);
      },
      () => {
        toast.error('Unable to fetch GPS position. Using district fallback.');
        setUsingGps(false);
      }
    );
  };

  const handleCalcSubmit = (e) => {
    e.preventDefault();
    runArbitrage(calcForm);
  };

  const filteredPrices = livePrices.filter((p) => {
    if (!ratesSearchQ) return true;
    const q = ratesSearchQ.toLowerCase();
    return (
      p.market?.toLowerCase().includes(q) ||
      p.district?.toLowerCase().includes(q) ||
      p.variety?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* ── Hero Header ──────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/" className="hover:text-emerald-400">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">APMC Mandi Intelligence</span>
          </div>

          <div className="flex items-start justify-between flex-wrap gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-emerald-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <BarChart3 className="w-3.5 h-3.5" /> Market Price Intelligence
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                {t('mandiTitle') || "APMC Mandi Price Arbitrage & Profit Maximizer"}
              </h1>
              <p className="text-slate-400 text-sm mt-2 max-w-xl">
                {t('mandiSubtitle') || "Compare APMC market rates across regions, calculate transport logistics costs, and sell your produce where you make the highest net profit."}
              </p>
            </div>

            {/* Quick feature tags */}
            <div className="flex flex-col gap-2 text-xs text-slate-300">
              <span className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                Live Agmarknet Data (data.gov.in)
              </span>
              <span className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                <Truck className="w-4 h-4 text-amber-400 shrink-0" />
                Haversine Road Distance Matrix
              </span>
              <span className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
                Net Profit Arbitrage Engine
              </span>
            </div>
          </div>

          {/* Tab Switcher */}
          <div className="flex items-center gap-2 mt-8 border-b border-white/10 pb-1">
            <button
              onClick={() => setActiveTab('arbitrage')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold transition-all ${
                activeTab === 'arbitrage'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Calculator className="w-4 h-4" /> {t('tabArbitrage') || "Profit Arbitrage Calculator"}
            </button>
            <button
              onClick={() => setActiveTab('rates')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold transition-all ${
                activeTab === 'rates'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <TrendingUp className="w-4 h-4" /> {t('tabLiveRates') || "Live Mandi Rates Explorer"}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* ═══════════════════════════════════════════════════════════════════════
            TAB 1: PROFIT ARBITRAGE CALCULATOR
        ════════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'arbitrage' && (
          <div className="grid lg:grid-cols-12 gap-8">

            {/* ── Inputs Card (Left 4 cols) ─────────────────────────────────── */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
                  <Calculator className="w-5 h-5 text-emerald-600" />
                  <h2 className="text-sm font-extrabold text-slate-900">{t('calcFormHeading') || "Arbitrage Parameters"}</h2>
                </div>

                <form onSubmit={handleCalcSubmit} className="space-y-4">
                  {/* Commodity */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">{t('selectCommodity') || "Crop / Commodity"}</label>
                    <select
                      value={calcForm.commodity}
                      onChange={(e) => setCalcForm((p) => ({ ...p, commodity: e.target.value }))}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {(commodities.length > 0
                        ? commodities.map((c) => c.name)
                        : ['Onion', 'Wheat', 'Tomato', 'Soybean', 'Potato', 'Cotton']
                      ).map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  {/* Quantity */}
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-xs font-bold text-slate-700">{t('quantityQuintals') || "Harvest Quantity"}</label>
                      <span className="text-[10px] text-slate-400">1 Quintal = 100 kg</span>
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={calcForm.quantity_quintals}
                        onChange={(e) => setCalcForm((p) => ({ ...p, quantity_quintals: e.target.value }))}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">Quintals</span>
                    </div>
                  </div>

                  {/* Location */}
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-xs font-bold text-slate-700">{t('yourDistrict') || "Your Location / Farm"}</label>
                      <button
                        type="button"
                        onClick={handleGetLocation}
                        disabled={usingGps}
                        className="text-[10px] text-emerald-600 font-extrabold hover:underline flex items-center gap-1"
                      >
                        <Navigation className="w-3 h-3" />
                        {usingGps ? (t('locatingGps') || 'Locating...') : (t('useGpsLocation') || 'Use GPS')}
                      </button>
                    </div>

                    {calcForm.user_latitude ? (
                      <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-between">
                        <span>📍 GPS: {calcForm.user_latitude.toFixed(2)}, {calcForm.user_longitude.toFixed(2)}</span>
                        <button
                          type="button"
                          onClick={() => setCalcForm((p) => ({ ...p, user_latitude: null, user_longitude: null }))}
                          className="text-[10px] text-red-500 font-bold hover:underline"
                        >
                          Clear
                        </button>
                      </div>
                    ) : (
                      <select
                        value={calcForm.district}
                        onChange={(e) => setCalcForm((p) => ({ ...p, district: e.target.value }))}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        {COMMON_DISTRICTS.map((d) => (
                          <option key={d} value={d}>{d} District</option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* Advanced Logistics Settings Accordion */}
                  <div className="border border-slate-100 rounded-2xl overflow-hidden bg-slate-50/50">
                    <button
                      type="button"
                      onClick={() => setShowAdvanced((p) => !p)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-slate-700 hover:bg-slate-100/60"
                    >
                      <span className="flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-emerald-600" />
                        {t('advancedParams') || "Logistics & Transport Cost"}
                      </span>
                      {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {showAdvanced && (
                      <div className="p-3.5 space-y-3 border-t border-slate-100 text-xs">
                        <div>
                          <div className="flex justify-between text-[11px] mb-1">
                            <span className="text-slate-600 font-medium">{t('maxSearchRadius') || "Search Radius"}</span>
                            <span className="font-extrabold text-slate-800">{calcForm.max_radius_km} km</span>
                          </div>
                          <input
                            type="range"
                            min="50"
                            max="500"
                            step="25"
                            value={calcForm.max_radius_km}
                            onChange={(e) => setCalcForm((p) => ({ ...p, max_radius_km: e.target.value }))}
                            className="w-full accent-emerald-600"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] mb-1">
                            <span className="text-slate-600 font-medium">{t('transportCostPerKm') || "Transport Rate"} (₹/km roundtrip)</span>
                            <span className="font-extrabold text-slate-800">₹{calcForm.transport_cost_per_km}/km</span>
                          </div>
                          <input
                            type="number"
                            step="1"
                            value={calcForm.transport_cost_per_km}
                            onChange={(e) => setCalcForm((p) => ({ ...p, transport_cost_per_km: e.target.value }))}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] mb-1">
                            <span className="text-slate-600 font-medium">{t('mandiCessPercent') || "Mandi Cess / Tax"}</span>
                            <span className="font-extrabold text-slate-800">{calcForm.mandi_cess_percent}%</span>
                          </div>
                          <input
                            type="number"
                            step="0.1"
                            value={calcForm.mandi_cess_percent}
                            onChange={(e) => setCalcForm((p) => ({ ...p, mandi_cess_percent: e.target.value }))}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={calculating}
                    className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 hover:scale-[1.01]"
                  >
                    {calculating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    {calculating ? (t('calculatingArbitrage') || 'Analyzing Mandis...') : (t('btnCalculateArbitrage') || 'Maximize My Profit')}
                  </button>
                </form>
              </div>
            </div>

            {/* ── Results Display (Right 8 cols) ────────────────────────────── */}
            <div className="lg:col-span-8 space-y-6">
              {calculating ? (
                <div className="space-y-4">
                  <div className="h-32 bg-white rounded-3xl border border-slate-200 animate-pulse" />
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="h-44 bg-white rounded-3xl border border-slate-200 animate-pulse" />
                    <div className="h-44 bg-white rounded-3xl border border-slate-200 animate-pulse" />
                  </div>
                  <div className="h-64 bg-white rounded-3xl border border-slate-200 animate-pulse" />
                </div>
              ) : arbitrageResult ? (
                <>
                  {/* 1. Extra Profit Callout Banner */}
                  {arbitrageResult.extra_profit_gain > 0 && arbitrageResult.best_option && (
                    <div className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-3xl p-6 shadow-xl shadow-emerald-600/20 relative overflow-hidden">
                      <div className="relative z-10 flex items-start justify-between gap-4 flex-wrap">
                        <div>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 text-white text-[11px] font-black uppercase tracking-wider rounded-full mb-2">
                            <Sparkles className="w-3.5 h-3.5" /> Profit Optimization Found
                          </span>
                          <h3 className="text-xl sm:text-2xl font-black">
                            {t('extraProfitBadge') ? `${t('extraProfitBadge')}: +${formatCurrency(arbitrageResult.extra_profit_gain)}` : `Earn +${formatCurrency(arbitrageResult.extra_profit_gain)} Extra Net Profit!`}
                          </h3>
                          <p className="text-emerald-100 text-xs mt-1 max-w-lg leading-relaxed">
                            Selling at <strong>{arbitrageResult.best_option.mandi_name}</strong> yields higher returns even after factoring in an additional {Math.round(arbitrageResult.best_option.distance_km - (arbitrageResult.nearest_option?.distance_km || 0))} km of transport.
                          </p>
                        </div>

                        <div className="px-4 py-3 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 text-right">
                          <p className="text-[10px] text-emerald-200 uppercase font-bold">Recommended Mandi Rate</p>
                          <p className="text-2xl font-black text-white">
                            {formatCurrency(arbitrageResult.best_option.modal_price_per_quintal)}<span className="text-xs font-normal">/Q</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 2. Side-by-Side Comparison: Best vs Nearest */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    {/* Best Option Card */}
                    {arbitrageResult.best_option && (
                      <div className="bg-white rounded-3xl border-2 border-emerald-500 p-5 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[10px] font-extrabold uppercase px-3 py-1 rounded-bl-xl tracking-wider">
                          {t('recommendedMandi') || "🏆 Best Net Profit"}
                        </div>

                        <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Top Choice</p>
                        <h4 className="text-base font-black text-slate-900 mt-1 truncate">
                          {arbitrageResult.best_option.mandi_name}
                        </h4>
                        <p className="text-xs text-slate-400">
                          {arbitrageResult.best_option.district}, {arbitrageResult.best_option.state} · <strong>{arbitrageResult.best_option.distance_km} km away</strong>
                        </p>

                        <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-slate-100">
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase font-bold">{t('modalPrice') || "Modal Price"}</p>
                            <p className="text-sm font-extrabold text-slate-800">
                              {formatCurrency(arbitrageResult.best_option.modal_price_per_quintal)}/Q
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase font-bold">{t('freightCost') || "Transport Cost"}</p>
                            <p className="text-sm font-bold text-red-500">
                              -{formatCurrency(arbitrageResult.best_option.transport_cost)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 p-3 bg-emerald-50 rounded-2xl flex items-center justify-between border border-emerald-100">
                          <span className="text-xs font-extrabold text-emerald-900">{t('netEarnings') || "Estimated Net Profit"}</span>
                          <span className="text-base font-black text-emerald-700">
                            {formatCurrency(arbitrageResult.best_option.net_profit)}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Nearest Option Card */}
                    {arbitrageResult.nearest_option && (
                      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Local Option</p>
                          <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-md">
                            {t('nearestMandi') || "📍 Nearest Market"}
                          </span>
                        </div>

                        <h4 className="text-base font-black text-slate-900 mt-1 truncate">
                          {arbitrageResult.nearest_option.mandi_name}
                        </h4>
                        <p className="text-xs text-slate-400">
                          {arbitrageResult.nearest_option.district}, {arbitrageResult.nearest_option.state} · <strong>{arbitrageResult.nearest_option.distance_km} km away</strong>
                        </p>

                        <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-slate-100">
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase font-bold">{t('modalPrice') || "Modal Price"}</p>
                            <p className="text-sm font-extrabold text-slate-800">
                              {formatCurrency(arbitrageResult.nearest_option.modal_price_per_quintal)}/Q
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase font-bold">{t('freightCost') || "Transport Cost"}</p>
                            <p className="text-sm font-bold text-red-500">
                              -{formatCurrency(arbitrageResult.nearest_option.transport_cost)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 p-3 bg-slate-100 rounded-2xl flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700">{t('netEarnings') || "Estimated Net Profit"}</span>
                          <span className="text-base font-black text-slate-900">
                            {formatCurrency(arbitrageResult.nearest_option.net_profit)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 3. Ranked Mandis Table */}
                  <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900">{t('compareMandis') || "Candidate Mandis Ranked by Net Profit"}</h3>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Evaluated {arbitrageResult.candidate_mandis_count} APMC markets within {calcForm.max_radius_km} km
                        </p>
                      </div>
                      <span className="text-[10px] px-2.5 py-1 bg-slate-100 rounded-full font-bold text-slate-600">
                        DataSource: {arbitrageResult.data_source}
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 font-extrabold border-b border-slate-100">
                          <tr>
                            <th className="px-4 py-3">Rank &amp; Mandi</th>
                            <th className="px-4 py-3">{t('distanceKm') || "Distance"}</th>
                            <th className="px-4 py-3">{t('modalPrice') || "Modal Rate"}</th>
                            <th className="px-4 py-3">{t('grossRevenue') || "Gross Revenue"}</th>
                            <th className="px-4 py-3">{t('freightCost') || "Transport"}</th>
                            <th className="px-4 py-3 text-right">{t('netEarnings') || "Net Profit"}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                          {arbitrageResult.candidate_mandis.map((mandi, idx) => (
                            <tr
                              key={mandi.mandi_name}
                              className={`hover:bg-slate-50/80 transition-colors ${
                                mandi.is_recommended ? 'bg-emerald-50/40 font-bold' : ''
                              }`}
                            >
                              <td className="px-4 py-3.5">
                                <div className="flex items-center gap-2">
                                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                                    idx === 0 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                                  }`}>
                                    {idx + 1}
                                  </span>
                                  <div>
                                    <p className="font-extrabold text-slate-900">{mandi.mandi_name}</p>
                                    <p className="text-[10px] text-slate-400">{mandi.district}, {mandi.state}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3.5 font-bold text-slate-600">
                                {mandi.distance_km} km
                              </td>
                              <td className="px-4 py-3.5">
                                <span className="font-extrabold text-slate-900">
                                  {formatCurrency(mandi.modal_price_per_quintal)}
                                </span>
                                <span className="text-[10px] text-slate-400 block">{mandi.variety}</span>
                              </td>
                              <td className="px-4 py-3.5">
                                {formatCurrency(mandi.gross_revenue)}
                              </td>
                              <td className="px-4 py-3.5 text-red-500 font-semibold">
                                -{formatCurrency(mandi.transport_cost)}
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <span className="text-sm font-black text-emerald-600 block">
                                  {formatCurrency(mandi.net_profit)}
                                </span>
                                <span className="text-[10px] text-slate-400 font-semibold">
                                  {mandi.profit_margin_percent}% margin
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              ) : null}
            </div>

          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════════
            TAB 2: LIVE MANDI RATES EXPLORER
        ════════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'rates' && (
          <div className="space-y-6">
            {/* Filters Bar */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-wrap flex-1">
                {/* Commodity chips */}
                {['Onion', 'Wheat', 'Tomato', 'Soybean', 'Potato', 'Cotton'].map((c) => (
                  <button
                    key={c}
                    onClick={() => setRatesCommodity(c)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition-all ${
                      ratesCommodity === c
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-emerald-300'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder={t('liveMandiSearch') || "Search market / district..."}
                    value={ratesSearchQ}
                    onChange={(e) => setRatesSearchQ(e.target.value)}
                    className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <button
                  onClick={fetchLiveRates}
                  className="p-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-600 transition-colors"
                  title="Refresh rates"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Rates Grid */}
            {loadingPrices ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="h-44 bg-white rounded-3xl border border-slate-200 animate-pulse" />
                ))}
              </div>
            ) : filteredPrices.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                <BarChart3 className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                <h3 className="text-sm font-extrabold text-slate-700">No market rate records found</h3>
                <p className="text-xs text-slate-400 mt-1">Try selecting another commodity or clearing search filters.</p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredPrices.map((price, idx) => (
                  <div
                    key={`${price.market}-${idx}`}
                    className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">
                          {price.commodity} · {price.variety || 'Standard'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {price.arrival_date || 'Today'}
                        </span>
                      </div>

                      <h4 className="text-base font-extrabold text-slate-900 leading-snug">
                        {price.market}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {price.district}, {price.state}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100">
                      <div className="flex items-baseline justify-between">
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-bold">{t('modalPrice') || "Modal Price"}</p>
                          <p className="text-xl font-black text-slate-900">
                            {formatCurrency(price.modal_price)}
                            <span className="text-xs font-normal text-slate-400">/Quintal</span>
                          </p>
                        </div>

                        <div className="text-right text-[11px] text-slate-500 font-semibold">
                          <p>{t('minPrice') || "Min"}: <span className="font-bold text-slate-700">{formatCurrency(price.min_price)}</span></p>
                          <p>{t('maxPrice') || "Max"}: <span className="font-bold text-slate-700">{formatCurrency(price.max_price)}</span></p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
