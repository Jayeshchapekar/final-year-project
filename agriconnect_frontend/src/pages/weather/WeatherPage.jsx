import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { weatherApi } from '../../api/weatherApi';
import { useLanguageStore } from '../../context/useLanguageStore';
import { toast } from 'react-hot-toast';
import {
  CloudSun, CloudRain, Sun, Wind, Droplets, Thermometer,
  MapPin, Navigation, Search, Sparkles, AlertTriangle,
  CheckCircle2, Info, ShieldAlert, Sprout, ChevronRight,
  RefreshCw, Calendar, Loader2, Gauge,
  Activity, ArrowUpRight, Check, AlertCircle
} from 'lucide-react';

const COMMON_CITIES = [
  'Shirpur', 'Nashik', 'Pune', 'Nagpur', 'Jalgaon',
  'Indore', 'Kolhapur', 'Solapur', 'Ahmedabad', 'Kolar'
];

const SUPPORTED_CROPS = [
  { code: 'wheat', name: 'Wheat (गेहूं)', icon: '🌾', season: 'Rabi' },
  { code: 'rice', name: 'Rice / Paddy (धान)', icon: '🌱', season: 'Kharif' },
  { code: 'cotton', name: 'Cotton (कपास)', icon: '☁️', season: 'Kharif' },
  { code: 'sugarcane', name: 'Sugarcane (गन्ना)', icon: '🎋', season: 'Annual' },
  { code: 'soybean', name: 'Soybean (सोयाबीन)', icon: '🫘', season: 'Kharif' },
  { code: 'tomato', name: 'Tomato (टमाटर)', icon: '🍅', season: 'All Season' },
];

export default function WeatherPage() {
  const t = useLanguageStore((s) => s.t);
  const [activeTab, setActiveTab] = useState('forecast'); // 'forecast' | 'advisory' | 'suitability'
  const [searchCity, setSearchCity] = useState('Shirpur');
  const [inputCity, setInputCity] = useState('Shirpur');
  const [gpsCoords, setGpsCoords] = useState(null); // { lat, lon }
  const [locating, setLocating] = useState(false);

  // Data states
  const [currentWeather, setCurrentWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [advisories, setAdvisories] = useState(null);
  const [selectedCrop, setSelectedCrop] = useState('wheat');
  const [suitability, setSuitability] = useState(null);

  // Loading states
  const [loadingWeather, setLoadingWeather] = useState(true);
  const [loadingSuitability, setLoadingSuitability] = useState(false);

  // ── Fetch all weather & advisory data ────────────────────────────────────────
  const fetchAllData = useCallback(async (params) => {
    setLoadingWeather(true);
    try {
      const [currentRes, forecastRes, advisoryRes] = await Promise.all([
        weatherApi.getCurrentWeather(params),
        weatherApi.getForecast(params),
        weatherApi.getCropAdvisories(params),
      ]);
      setCurrentWeather(currentRes);
      setForecast(forecastRes);
      setAdvisories(advisoryRes);
    } catch {
      toast.error('Unable to fetch weather data. Please try again.');
    } finally {
      setLoadingWeather(false);
    }
  }, []);

  // ── Fetch crop suitability ──────────────────────────────────────────────────
  const fetchCropSuitability = useCallback(async (cropCode, params) => {
    setLoadingSuitability(true);
    try {
      const res = await weatherApi.getCropSuitability(cropCode, params);
      setSuitability(res);
    } catch {
      toast.error(`Could not evaluate suitability for ${cropCode}`);
    } finally {
      setLoadingSuitability(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    const params = gpsCoords ? { lat: gpsCoords.lat, lon: gpsCoords.lon } : { city: searchCity };
    fetchAllData(params);
  }, [searchCity, gpsCoords, fetchAllData]);

  // Load suitability lazily when tab is suitability or selected crop changes
  useEffect(() => {
    if (activeTab !== 'suitability') return;
    const params = gpsCoords ? { lat: gpsCoords.lat, lon: gpsCoords.lon } : { city: searchCity };
    fetchCropSuitability(selectedCrop, params);
  }, [activeTab, selectedCrop, searchCity, gpsCoords, fetchCropSuitability]);

  // ── Handle City Search Form ─────────────────────────────────────────────────
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!inputCity.trim()) return;
    setGpsCoords(null);
    setSearchCity(inputCity.trim());
  };

  // ── Handle Quick City Select ────────────────────────────────────────────────
  const handleQuickCity = (city) => {
    setGpsCoords(null);
    setInputCity(city);
    setSearchCity(city);
  };

  // ── Handle GPS Geolocation ──────────────────────────────────────────────────
  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        setGpsCoords(coords);
        setInputCity(`GPS (${coords.lat.toFixed(2)}, ${coords.lon.toFixed(2)})`);
        toast.success(`📍 Located farm at (${coords.lat.toFixed(2)}, ${coords.lon.toFixed(2)})`);
        setLocating(false);
      },
      () => {
        toast.error('Unable to retrieve GPS coordinates. Defaulting to city.');
        setLocating(false);
      }
    );
  };

  // ── Helper: Weather icon renderer ───────────────────────────────────────────
  const renderWeatherIcon = (condition, size = 'w-8 h-8') => {
    const cond = (condition || '').toLowerCase();
    if (cond.includes('rain') || cond.includes('drizzle')) {
      return <CloudRain className={`${size} text-blue-400`} />;
    }
    if (cond.includes('cloud')) {
      return <CloudSun className={`${size} text-harvest`} />;
    }
    return <Sun className={`${size} text-harvest animate-pulse`} />;
  };

  // ── Helper: Advisory severity styling ───────────────────────────────────────
  const getSeverityBadge = (severity) => {
    switch (severity) {
      case 'CRITICAL':
        return {
          bg: 'bg-red-50 border-red-200 text-red-700',
          badge: 'bg-red-600 text-white',
          icon: <ShieldAlert className="w-4 h-4 text-red-600" />,
        };
      case 'HIGH':
        return {
          bg: 'bg-amber-50 border-amber-200 text-amber-900',
          badge: 'bg-amber-600 text-white',
          icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
        };
      case 'MEDIUM':
        return {
          bg: 'bg-yellow-50 border-yellow-200 text-yellow-900',
          badge: 'bg-yellow-500 text-charcoal-900',
          icon: <AlertCircle className="w-4 h-4 text-yellow-600" />,
        };
      default:
        return {
          bg: 'bg-forest-50 border-forest-200 text-forest-900',
          badge: 'bg-forest-800 text-white',
          icon: <CheckCircle2 className="w-4 h-4 text-forest-700" />,
        };
    }
  };

  // ── Helper: Suitability score color ─────────────────────────────────────────
  const getSuitabilityColor = (level, score) => {
    if (level === 'OPTIMAL' || score >= 80) return 'text-forest-600 border-forest-600 bg-forest-50';
    if (level === 'MODERATE' || score >= 50) return 'text-harvest border-amber-500 bg-amber-50';
    return 'text-red-500 border-red-500 bg-red-50';
  };

  return (
    <div className="bg-ivory-50 min-h-screen">
      {/* ── Hero Header ──────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center gap-2 text-xs text-charcoal-400 mb-4">
            <Link to="/" className="hover:text-forest-400">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">Weather &amp; Crop Advisory</span>
          </div>

          <div className="flex items-start justify-between flex-wrap gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-forest-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <CloudSun className="w-3.5 h-3.5" /> Precision Agro-Meteorology
              </span>
              <h1 className="text-2xl sm:text-4xl font-bold leading-tight">
                {t('weatherTitle') || "Weather & Smart Crop Advisory"}<br />
                <span className="text-forest-400">Farm Intelligence System</span>
              </h1>
              <p className="text-charcoal-400 text-sm mt-2 max-w-xl">
                {t('weatherSubtitle') || "Location-based micro-climate forecasts, automated spray & irrigation alerts, and crop growth suitability evaluations."}
              </p>
            </div>

            {/* Weather Quick Stats Bar */}
            {currentWeather && !loadingWeather && (
              <div className="flex items-center gap-4 bg-white/5 border border-white/10 backdrop-blur-md p-4 rounded-panel">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-white/10 rounded-card">
                    {renderWeatherIcon(currentWeather.condition, 'w-8 h-8')}
                  </div>
                  <div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-black">{currentWeather.temperature}°C</span>
                      <span className="text-xs text-charcoal-400">({currentWeather.condition})</span>
                    </div>
                    <p className="text-xs text-forest-400 font-semibold flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {currentWeather.city}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Search & Location Bar */}
          <div className="mt-8 pt-6 border-t border-white/10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 max-w-md w-full">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-charcoal-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder={t('searchCityPlaceholder') || "Enter district / city (e.g. Shirpur, Nashik, Pune)..."}
                  value={inputCity}
                  onChange={(e) => setInputCity(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white/10 border border-white/15 rounded-card text-xs font-semibold text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-forest-600 focus:bg-white/15 transition-all"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 bg-forest-800 hover:bg-forest-700 font-bold text-xs rounded-card shadow-md transition-colors"
              >
                Search
              </button>
              <button
                type="button"
                onClick={handleGetLocation}
                disabled={locating}
                className="p-2.5 bg-white/10 hover:bg-white/20 border border-white/15 rounded-card text-forest-400 transition-colors flex items-center justify-center shrink-0"
                title="Use Current GPS"
              >
                {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
              </button>
            </form>

            {/* Quick Regional Hub Chips */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] text-charcoal-400 font-semibold mr-1 hidden sm:inline">Regions:</span>
              {COMMON_CITIES.slice(0, 6).map((city) => (
                <button
                  key={city}
                  onClick={() => handleQuickCity(city)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all ${
                    searchCity.toLowerCase() === city.toLowerCase() && !gpsCoords
                      ? 'bg-forest-800 text-white border-forest-600 shadow-sm'
                      : 'bg-white/5 text-charcoal-400 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 mt-8 border-b border-white/10 pb-1 overflow-x-auto">
            <button
              onClick={() => setActiveTab('forecast')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'forecast'
                  ? 'bg-forest-800 text-white shadow-lg shadow-emerald-600/30'
                  : 'text-charcoal-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <CloudSun className="w-4 h-4" /> {t('tabForecast') || "5-Day Agro Forecast"}
            </button>
            <button
              onClick={() => setActiveTab('advisory')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'advisory'
                  ? 'bg-forest-800 text-white shadow-lg shadow-emerald-600/30'
                  : 'text-charcoal-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Sparkles className="w-4 h-4" /> {t('tabAdvisory') || "Smart Crop Advisories"}
              {advisories?.advisories_count > 0 && (
                <span className="ml-1 px-1.5 py-0.2 bg-forest-900 text-white text-[10px] rounded-full">
                  {advisories.advisories_count}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('suitability')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === 'suitability'
                  ? 'bg-forest-800 text-white shadow-lg shadow-emerald-600/30'
                  : 'text-charcoal-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Sprout className="w-4 h-4" /> {t('tabSuitability') || "Crop Suitability AI"}
            </button>
          </div>
        </div>
      </div>

      {/* ── Main Content Area ─────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {loadingWeather ? (
          <div className="space-y-6">
            <div className="h-44 bg-white rounded-panel border border-sand animate-pulse" />
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="h-40 bg-white rounded-panel border border-sand animate-pulse" />
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* ═══════════════════════════════════════════════════════════════════
                TAB 1: 5-DAY AGRO-WEATHER FORECAST & CURRENT CONDITIONS
            ════════════════════════════════════════════════════════════════════ */}
            {activeTab === 'forecast' && currentWeather && (
              <div className="space-y-6">

                {/* Current Weather Highlight Card */}
                <div className="bg-white rounded-panel border border-sand p-6 shadow-sm">
                  <div className="flex items-center justify-between flex-wrap gap-4 pb-4 border-b border-sand-light">
                    <div>
                      <span className="text-xs font-bold text-forest-800 bg-forest-50 px-2.5 py-1 rounded-full border border-forest-200">
                        {t('currentWeatherHero') || "Live Conditions"}
                      </span>
                      <h2 className="text-xl font-bold text-charcoal-900 mt-2">
                        {currentWeather.city}, {currentWeather.country}
                      </h2>
                      <p className="text-xs text-charcoal-400 mt-0.5 capitalize">
                        {currentWeather.description} · Source: {currentWeather.data_source}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => {
                          const params = gpsCoords ? { lat: gpsCoords.lat, lon: gpsCoords.lon } : { city: searchCity };
                          fetchAllData(params);
                          toast.success('Weather refreshed');
                        }}
                        className="p-2.5 bg-ivory-50 hover:bg-ivory-100 border border-sand rounded-card text-charcoal-600 transition-colors"
                        title="Refresh"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Current Weather Key Metrics Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mt-6">
                    {/* Temperature */}
                    <div className="p-4 rounded-card bg-amber-50/50 border border-amber-100 flex items-center gap-3">
                      <div className="p-2.5 bg-amber-100 rounded-xl text-amber-700">
                        <Thermometer className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-amber-800 uppercase">{t('temperature') || "Temperature"}</p>
                        <p className="text-base font-black text-charcoal-900">{currentWeather.temperature}°C</p>
                        <p className="text-[10px] text-charcoal-500">Feels {currentWeather.feels_like}°C</p>
                      </div>
                    </div>

                    {/* Humidity */}
                    <div className="p-4 rounded-card bg-blue-50/50 border border-blue-100 flex items-center gap-3">
                      <div className="p-2.5 bg-blue-100 rounded-xl text-blue-700">
                        <Droplets className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-blue-800 uppercase">{t('humidity') || "Humidity"}</p>
                        <p className="text-base font-black text-charcoal-900">{currentWeather.humidity}%</p>
                        <p className="text-[10px] text-charcoal-500">{currentWeather.humidity > 70 ? 'High' : 'Moderate'}</p>
                      </div>
                    </div>

                    {/* Wind Speed */}
                    <div className="p-4 rounded-card bg-teal-50/50 border border-teal-100 flex items-center gap-3">
                      <div className="p-2.5 bg-teal-100 rounded-xl text-teal-700">
                        <Wind className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-teal-800 uppercase">{t('windSpeed') || "Wind Speed"}</p>
                        <p className="text-base font-black text-charcoal-900">{currentWeather.wind_speed} km/h</p>
                        <p className="text-[10px] text-charcoal-500">{currentWeather.wind_speed > 20 ? 'Breezy' : 'Gentle'}</p>
                      </div>
                    </div>

                    {/* Rain Probability */}
                    <div className="p-4 rounded-card bg-indigo-50/50 border border-indigo-100 flex items-center gap-3">
                      <div className="p-2.5 bg-indigo-100 rounded-xl text-indigo-700">
                        <CloudRain className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-indigo-800 uppercase">{t('rainProbability') || "Rain Chance"}</p>
                        <p className="text-base font-black text-charcoal-900">{currentWeather.rain_probability}%</p>
                        <p className="text-[10px] text-charcoal-500">{currentWeather.rainfall_1h_mm} mm/hr</p>
                      </div>
                    </div>

                    {/* Temp Range */}
                    <div className="p-4 rounded-card bg-orange-50/50 border border-orange-100 flex items-center gap-3">
                      <div className="p-2.5 bg-orange-100 rounded-xl text-orange-700">
                        <Activity className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-orange-800 uppercase">Min / Max</p>
                        <p className="text-base font-black text-charcoal-900">{currentWeather.temp_min}° / {currentWeather.temp_max}°</p>
                        <p className="text-[10px] text-charcoal-500">Daily Span</p>
                      </div>
                    </div>

                    {/* Agriculture Index */}
                    <div className="p-4 rounded-card bg-forest-50/50 border border-forest-100 flex items-center gap-3">
                      <div className="p-2.5 bg-forest-100 rounded-xl text-forest-800">
                        <Gauge className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-forest-800 uppercase">Field Action</p>
                        <p className="text-sm font-black text-forest-800">
                          {currentWeather.wind_speed > 20 ? 'Hold Spray' : (currentWeather.rain_probability > 50 ? 'Hold Irrigation' : 'Favorable')}
                        </p>
                        <p className="text-[10px] text-charcoal-500">Agro Status</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 5-Day Forecast Grid */}
                {forecast?.forecast_days && (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-forest-700" />
                        <h3 className="text-base font-bold text-charcoal-900">{t('forecastHeading') || "5-Day Agricultural Weather Outlook"}</h3>
                      </div>
                      <span className="text-xs text-charcoal-400">Daily forecast at 12:00 PM</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                      {forecast.forecast_days.map((day, idx) => (
                        <div
                          key={day.date}
                          className={`bg-white rounded-panel border p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${
                            idx === 0 ? 'border-forest-600 ring-1 ring-forest-600/20' : 'border-sand'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-xs font-bold text-charcoal-900">
                                {idx === 0 ? 'Today' : (idx === 1 ? 'Tomorrow' : new Date(day.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }))}
                              </span>
                              <span className="text-[10px] text-charcoal-400 font-semibold">{day.date}</span>
                            </div>

                            <div className="flex items-center gap-3 my-3">
                              <div className="p-2.5 bg-ivory-50 rounded-card">
                                {renderWeatherIcon(day.condition, 'w-6 h-6')}
                              </div>
                              <div>
                                <p className="text-xl font-black text-charcoal-900">{day.temp_day}°C</p>
                                <p className="text-xs text-charcoal-500 capitalize">{day.description}</p>
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 pt-3 border-t border-sand-light space-y-1.5 text-xs text-charcoal-600">
                            <div className="flex justify-between">
                              <span className="text-charcoal-400">Range:</span>
                              <span className="font-bold text-charcoal-800">{day.temp_min}°C – {day.temp_max}°C</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-charcoal-400">Humidity:</span>
                              <span className="font-bold text-charcoal-800">{day.humidity}%</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-charcoal-400">Wind:</span>
                              <span className="font-bold text-charcoal-800">{day.wind_speed} km/h</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-charcoal-400">Rain Prob:</span>
                              <span className={`font-bold ${day.rain_probability > 40 ? 'text-blue-600' : 'text-charcoal-800'}`}>
                                {day.rain_probability}%
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* ═══════════════════════════════════════════════════════════════════
                TAB 2: AUTOMATED SMART CROP ADVISORIES
            ════════════════════════════════════════════════════════════════════ */}
            {activeTab === 'advisory' && advisories && (
              <div className="space-y-6">

                {/* Advisories Banner */}
                <div className="bg-gradient-to-r from-forest-900 to-teal-800 text-white rounded-panel p-6 shadow-xl shadow-emerald-700/10">
                  <div className="flex items-start justify-between flex-wrap gap-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 text-white text-[11px] font-black uppercase tracking-wider rounded-full mb-2">
                        <Sparkles className="w-3.5 h-3.5" /> AI Rules Engine
                      </span>
                      <h2 className="text-xl sm:text-2xl font-black">
                        {t('tabAdvisory') || "Smart Agricultural Advisories"} for {advisories.city}
                      </h2>
                      <p className="text-forest-100 text-xs mt-1 max-w-xl">
                        Generated automatically using current micro-climate metrics ({advisories.current_temperature}°C, {advisories.current_humidity}% Humidity, {advisories.wind_speed} km/h Wind).
                      </p>
                    </div>

                    <div className="px-4 py-3 bg-white/10 rounded-card border border-white/20 text-right">
                      <p className="text-[10px] text-forest-200 uppercase font-bold">Active Advisories</p>
                      <p className="text-2xl font-black text-white">{advisories.advisories_count}</p>
                    </div>
                  </div>
                </div>

                {/* Advisories List Cards */}
                {advisories.advisories.length === 0 ? (
                  <div className="text-center py-16 bg-white rounded-panel border border-dashed border-sand">
                    <CheckCircle2 className="w-12 h-12 text-forest-600 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-charcoal-800">All Weather Conditions Normal</h3>
                    <p className="text-xs text-charcoal-400 mt-1">No severe weather risks or spraying blocks detected at this time.</p>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {advisories.advisories.map((item, idx) => {
                      const style = getSeverityBadge(item.severity);
                      return (
                        <div
                          key={idx}
                          className={`rounded-panel border p-6 shadow-sm transition-all hover:shadow-md ${style.bg}`}
                        >
                          <div className="flex items-start justify-between flex-wrap gap-3">
                            <div className="flex items-center gap-3">
                              <div className="p-2.5 bg-white rounded-card shadow-xs">
                                {style.icon}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${style.badge}`}>
                                    {item.severity} SEVERITY
                                  </span>
                                  <span className="text-xs font-bold text-charcoal-500 uppercase tracking-wider">
                                    {item.category}
                                  </span>
                                </div>
                                <h3 className="text-base font-bold text-charcoal-900 mt-1">
                                  {item.title}
                                </h3>
                              </div>
                            </div>

                            <span className="text-[11px] px-3 py-1 bg-white/80 rounded-full font-bold text-charcoal-600 border border-sand/60">
                              Trigger: {item.condition_trigger}
                            </span>
                          </div>

                          <p className="text-xs text-charcoal-700 mt-4 leading-relaxed bg-white/70 p-4 rounded-card border border-sand/50">
                            {item.advice}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

              </div>
            )}

            {/* ═══════════════════════════════════════════════════════════════════
                TAB 3: CROP SUITABILITY AI EVALUATOR
            ════════════════════════════════════════════════════════════════════ */}
            {activeTab === 'suitability' && (
              <div className="space-y-6">

                {/* Crop Selector Chips */}
                <div className="bg-white rounded-panel border border-sand p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-bold text-charcoal-700 uppercase tracking-wider">Select Crop to Evaluate</h3>
                    <span className="text-[11px] text-charcoal-400">Evaluating against: {searchCity}</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {SUPPORTED_CROPS.map((crop) => (
                      <button
                        key={crop.code}
                        onClick={() => setSelectedCrop(crop.code)}
                        className={`p-3 rounded-card border text-left transition-all ${
                          selectedCrop === crop.code
                            ? 'bg-forest-50 border-forest-600 ring-2 ring-forest-600/20 shadow-sm'
                            : 'bg-ivory-50 border-sand hover:border-forest-200'
                        }`}
                      >
                        <div className="text-2xl mb-1">{crop.icon}</div>
                        <p className="text-xs font-black text-charcoal-900 truncate">{crop.name}</p>
                        <p className="text-[10px] text-charcoal-400 font-semibold">{crop.season}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Evaluation Result Card */}
                {loadingSuitability ? (
                  <div className="h-64 bg-white rounded-panel border border-sand animate-pulse" />
                ) : suitability ? (
                  <div className="bg-white rounded-panel border border-sand p-6 shadow-sm">
                    <div className="flex items-start justify-between flex-wrap gap-6 pb-6 border-b border-sand-light">
                      <div>
                        <span className="text-xs font-bold text-forest-800 bg-forest-50 px-2.5 py-1 rounded-full border border-forest-200">
                          {t('suitabilityScore') || "Suitability Assessment"}
                        </span>
                        <h2 className="text-2xl font-black text-charcoal-900 mt-2">
                          {suitability.crop_name}
                        </h2>
                        <p className="text-xs text-charcoal-500 mt-0.5">
                          Ideal Season: <strong>{suitability.season}</strong> · Ideal Temp: <strong>{suitability.ideal_temp_range}</strong>
                        </p>
                      </div>

                      {/* Suitability Score Gauge Card */}
                      <div className="flex items-center gap-4 p-4 rounded-panel bg-ivory-50 border border-sand">
                        <div className={`w-16 h-16 rounded-card border-4 flex flex-col items-center justify-center font-black ${getSuitabilityColor(suitability.suitability_level, suitability.suitability_score)}`}>
                          <span className="text-lg leading-none">{suitability.suitability_score}</span>
                          <span className="text-[9px] uppercase tracking-wider font-bold">/ 100</span>
                        </div>
                        <div>
                          <p className="text-[10px] text-charcoal-400 uppercase font-bold">Suitability Level</p>
                          <p className={`text-base font-black uppercase ${
                            suitability.suitability_level === 'OPTIMAL' ? 'text-forest-700' : (suitability.suitability_level === 'MODERATE' ? 'text-amber-600' : 'text-red-600')
                          }`}>
                            {suitability.suitability_level}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Meteorological Comparison */}
                    <div className="grid sm:grid-cols-2 gap-4 my-6">
                      <div className="p-4 rounded-card bg-ivory-50 border border-sand">
                        <p className="text-[11px] font-bold text-charcoal-400 uppercase">Current Farm Temperature</p>
                        <p className="text-xl font-black text-charcoal-900 mt-1">{suitability.current_temperature}°C</p>
                        <p className="text-xs text-charcoal-500 mt-0.5">Ideal: {suitability.ideal_temp_range}</p>
                      </div>
                      <div className="p-4 rounded-card bg-ivory-50 border border-sand">
                        <p className="text-[11px] font-bold text-charcoal-400 uppercase">Current Relative Humidity</p>
                        <p className="text-xl font-black text-charcoal-900 mt-1">{suitability.current_humidity}%</p>
                        <p className="text-xs text-charcoal-500 mt-0.5">Micro-climate humidity rating</p>
                      </div>
                    </div>

                    {/* Agronomic Recommendations */}
                    <div>
                      <h4 className="text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-3">
                        Agronomic Recommendations &amp; Field Directives
                      </h4>
                      <div className="space-y-2.5">
                        {suitability.recommendations.map((rec, i) => (
                          <div key={i} className="flex items-start gap-3 p-3.5 rounded-card bg-forest-50/60 border border-forest-100 text-xs text-charcoal-700">
                            <Check className="w-4 h-4 text-forest-700 shrink-0 mt-0.5" />
                            <span className="leading-relaxed font-medium">{rec}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : null}

              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
}
