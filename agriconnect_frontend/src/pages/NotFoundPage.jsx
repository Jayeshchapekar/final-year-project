import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Tractor, ArrowLeft, Home, ShoppingBag, TrendingUp, CloudSun, Compass } from 'lucide-react';

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16 bg-ivory-50">
      <div className="max-w-xl w-full text-center">
        {/* Animated Badge Icon */}
        <div className="relative inline-flex items-center justify-center mb-6">
          <div className="w-20 h-20 bg-forest-100/80 text-forest-700 rounded-panel flex items-center justify-center shadow-lg shadow-emerald-600/10 border border-forest-200">
            <Tractor className="w-10 h-10" />
          </div>
          <span className="absolute -top-2 -right-2 px-2 py-0.5 bg-amber-500 text-white text-[10px] font-black rounded-full shadow uppercase">
            404
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black text-charcoal-900 tracking-tight">
          Page Not Found
        </h1>
        
        <p className="text-charcoal-600 text-xs sm:text-sm mt-2 max-w-md mx-auto leading-relaxed">
          The field you are looking for doesn't exist, was harvested, or the link may be outdated. Use the quick links below to get back on track.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
          <button
            onClick={() => navigate(-1)}
            className="px-5 py-2.5 bg-white border border-sand hover:bg-ivory-100 text-charcoal-700 font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Go Back
          </button>
          <Link
            to="/"
            className="px-6 py-2.5 bg-forest-800 hover:bg-forest-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-1.5"
          >
            <Home className="w-3.5 h-3.5" /> Back to Home
          </Link>
        </div>

        {/* Quick Access Navigation Cards */}
        <div className="mt-10 pt-8 border-t border-sand">
          <p className="text-[11px] font-bold text-charcoal-500 uppercase tracking-wider mb-4 flex items-center justify-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-forest-700" /> Popular Destinations
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
            <Link
              to="/equipment"
              className="p-3 bg-white rounded-xl border border-sand hover:border-forest-600 hover:bg-forest-50/50 transition-all group"
            >
              <Tractor className="w-4 h-4 text-forest-700 mb-1.5 group-hover:scale-110 transition-transform" />
              <p className="text-xs font-bold text-charcoal-800">Rent Equipment</p>
              <p className="text-[10px] text-charcoal-500">Tractors & Implements</p>
            </Link>

            <Link
              to="/marketplace"
              className="p-3 bg-white rounded-xl border border-sand hover:border-forest-600 hover:bg-forest-50/50 transition-all group"
            >
              <ShoppingBag className="w-4 h-4 text-forest-700 mb-1.5 group-hover:scale-110 transition-transform" />
              <p className="text-xs font-bold text-charcoal-800">Agri Market</p>
              <p className="text-[10px] text-charcoal-500">Seeds & Inputs</p>
            </Link>

            <Link
              to="/mandi"
              className="p-3 bg-white rounded-xl border border-sand hover:border-forest-600 hover:bg-forest-50/50 transition-all group"
            >
              <TrendingUp className="w-4 h-4 text-forest-700 mb-1.5 group-hover:scale-110 transition-transform" />
              <p className="text-xs font-bold text-charcoal-800">Mandi Rates</p>
              <p className="text-[10px] text-charcoal-500">Live APMC Prices</p>
            </Link>

            <Link
              to="/weather"
              className="p-3 bg-white rounded-xl border border-sand hover:border-forest-600 hover:bg-forest-50/50 transition-all group"
            >
              <CloudSun className="w-4 h-4 text-forest-700 mb-1.5 group-hover:scale-110 transition-transform" />
              <p className="text-xs font-bold text-charcoal-800">Weather</p>
              <p className="text-[10px] text-charcoal-500">Crop Advisories</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
