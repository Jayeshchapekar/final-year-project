import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../context/useAuthStore';
import { useCartStore } from '../../context/useCartStore';
import { useLanguageStore } from '../../context/useLanguageStore';
import CartDrawer from '../marketplace/CartDrawer';
import NotificationsDrawer from './NotificationsDrawer';
import { Tractor, User, LogOut, ShoppingBag, CloudSun, Calendar, Phone, Search, Globe, ChevronDown, PackageCheck, LayoutDashboard, CalendarCheck, Settings, ShoppingCart, Tag, Package, MessageSquare, TrendingUp, Shield, CreditCard, Star } from 'lucide-react';

export default function Navbar() {
  const { user, isAuthenticated, logout, hasRole } = useAuthStore();
  const { itemCount, toggleCart } = useCartStore();
  const { language, setLanguage, t } = useLanguageStore();
  const [trackPhone, setTrackPhone] = useState('');
  const [ownerMenuOpen, setOwnerMenuOpen] = useState(false);
  const [sellerMenuOpen, setSellerMenuOpen] = useState(false);
  const navigate = useNavigate();
  const isOwner  = hasRole('EQUIPMENT_OWNER');
  const isSeller = hasRole('SELLER');
  const isAdmin  = hasRole('ADMIN');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
      {/* BigHaat Style Top Notification / Helpline Bar */}
      <div className="bg-slate-900 text-slate-300 text-xs py-1.5 px-4 hidden sm:block border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
              <Phone className="w-3.5 h-3.5" />
              {t('helpline')}: <strong>1800-3000-2434</strong> ({t('tollFree')})
            </span>
            <span className="text-slate-600">|</span>
            <Link to="/owner/register" className="hover:text-emerald-400 transition-colors">
              {t('listEquipment')}
            </Link>
            <span className="text-slate-600">|</span>
            <Link to="/seller/register" className="hover:text-emerald-400 transition-colors">
              {t('bulkInquiries')}
            </Link>
          </div>

          {/* Language Selector */}
          <div className="flex items-center gap-2">
            <Globe className="w-3.5 h-3.5 text-emerald-400" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-slate-800 text-slate-200 text-xs border border-slate-700 rounded px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium cursor-pointer"
            >
              <option value="English">English</option>
              <option value="Hindi">हिंदी (Hindi)</option>
              <option value="Marathi">मराठी (Marathi)</option>
              <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Navbar Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
            <Tractor className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xl font-extrabold bg-gradient-to-r from-emerald-800 to-teal-700 bg-clip-text text-transparent">
              AgriConnect
            </span>
            <span className="block text-[10px] uppercase tracking-widest text-emerald-600 font-semibold -mt-1">
              {t('tagline')}
            </span>
          </div>
        </Link>

        {/* BigHaat Style Central Search Bar */}
        <div className="hidden lg:flex items-center flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder={t('searchPlaceholder')}
              className="w-full pl-9 pr-4 py-2 bg-slate-100/80 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
            />
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-slate-700">
          <Link to="/equipment" className="hover:text-emerald-600 flex items-center gap-1 transition-colors">
            <Tractor className="w-4 h-4 text-emerald-500" />
            {t('navEquipment')}
          </Link>
          <Link to="/marketplace" className="hover:text-emerald-600 flex items-center gap-1 transition-colors">
            <ShoppingBag className="w-4 h-4 text-emerald-500" />
            {t('navMarketplace')}
          </Link>
          <Link to="/crop-doctor" className="hover:text-emerald-600 flex items-center gap-1.5 transition-colors relative group">
            <span className="flex items-center gap-1">
              <span className="text-sm">🌿</span>
              <span>{t('navCropDoctor')}</span>
            </span>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-extrabold bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-xs animate-pulse">
              AI
            </span>
          </Link>
          <Link to="/crop-calendar" className="hover:text-emerald-600 flex items-center gap-1 transition-colors">
            <CalendarCheck className="w-4 h-4 text-emerald-500" />
            {t('navCropCalendar')}
          </Link>
          <Link to="/mandi" className="hover:text-emerald-600 flex items-center gap-1 transition-colors">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            {t('navMandi')}
          </Link>
          <Link to="/weather" className="hover:text-emerald-600 flex items-center gap-1 transition-colors">
            <CloudSun className="w-4 h-4 text-emerald-500" />
            {t('navWeather')}
          </Link>
        </nav>

        {/* Auth / Profile Controls */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <div className="flex items-center gap-3">

              {/* My Dashboard — visible for all authenticated users */}
              <Link
                to="/dashboard"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors"
                title={t('myDashboard')}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">{t('myDashboard')}</span>
              </Link>

              {/* Owner Portal Dropdown — only for equipment owners */}
              {isOwner && (
                <div className="relative">
                  <button
                    onClick={() => setOwnerMenuOpen(o => !o)}
                    onBlur={() => setTimeout(() => setOwnerMenuOpen(false), 150)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 rounded-lg border border-violet-200 transition-colors"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    {t('ownerPortal')}
                    <ChevronDown className={`w-3 h-3 transition-transform ${ownerMenuOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {ownerMenuOpen && (
                    <div className="absolute right-0 top-full mt-1.5 w-48 bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/60 overflow-hidden z-50">
                      <Link
                        to="/owner/dashboard"
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5 text-emerald-500" /> {t('ownerDashboard')}
                      </Link>
                      <Link
                        to="/owner/equipment"
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                      >
                        <Tractor className="w-3.5 h-3.5 text-emerald-500" /> {t('myEquipment')}
                      </Link>
                      <Link
                        to="/owner/bookings/received"
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                      >
                        <CalendarCheck className="w-3.5 h-3.5 text-emerald-500" /> {t('receivedBookings')}
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* Seller Portal Dropdown */}
              {isSeller && (
                <div className="relative">
                  <button
                    onClick={() => setSellerMenuOpen(o => !o)}
                    onBlur={() => setTimeout(() => setSellerMenuOpen(false), 150)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg border border-orange-200 transition-colors"
                  >
                    <Tag className="w-3.5 h-3.5" />
                    {t('sellerPortal')}
                    <ChevronDown className={`w-3 h-3 transition-transform ${sellerMenuOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {sellerMenuOpen && (
                    <div className="absolute right-0 top-full mt-1.5 w-52 bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/60 overflow-hidden z-50">
                      <Link to="/seller/products" className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:text-orange-700 transition-colors">
                        <Tag className="w-3.5 h-3.5 text-orange-500" /> {t('myProducts')}
                      </Link>
                      <Link to="/seller/orders" className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:text-orange-700 transition-colors">
                        <Package className="w-3.5 h-3.5 text-orange-500" /> {t('receivedOrders')}
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* Admin Portal Button — only for platform admins */}
              {isAdmin && (
                <Link
                  to="/admin/dashboard"
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition-colors"
                  title={t('adminPanel')}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">{t('adminPanel')}</span>
                </Link>
              )}

              {/* Cart button with badge */}
              <button
                onClick={toggleCart}
                className="relative flex items-center justify-center w-9 h-9 rounded-xl text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-200 hover:border-emerald-200 transition-all"
                title={t('cart')}
                aria-label={t('cart')}
              >
                <ShoppingCart className="w-4.5 h-4.5" />
                {itemCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-emerald-600 text-white text-[10px] font-extrabold rounded-full flex items-center justify-center px-1 shadow-md">
                    {itemCount > 99 ? '99+' : itemCount}
                  </span>
                )}
              </button>

              <NotificationsDrawer />

              <Link
                to="/chat"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 hover:text-emerald-700 rounded-lg border border-slate-200 transition-colors"
                title={t('directMessages')}
              >
                <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden sm:inline">{t('directMessages')}</span>
              </Link>

              <Link
                to="/my-bookings"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('myBookings')}</span>
              </Link>

              <Link
                to="/payments"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 hover:text-emerald-700 rounded-lg border border-slate-200 transition-colors"
                title={t('paymentsInvoices')}
              >
                <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden md:inline">{t('paymentsInvoices')}</span>
              </Link>

              <Link
                to="/my-reviews"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 hover:text-amber-700 rounded-lg border border-slate-200 transition-colors"
                title={t('myReviews')}
              >
                <Star className="w-3.5 h-3.5 text-amber-500" />
                <span className="hidden md:inline">{t('myReviews')}</span>
              </Link>
              
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <Link
                  to="/profile"
                  className="w-8 h-8 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shadow-inner hover:bg-emerald-700 transition-colors"
                  title="My Profile"
                >
                  {user?.first_name ? user.first_name[0].toUpperCase() : 'U'}
                </Link>
                <button
                  onClick={handleLogout}
                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  title={t('logOut')}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
              >
                {t('logIn')}
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-md shadow-emerald-600/20 transition-all hover:shadow-lg"
              >
                {t('getStarted')}
              </Link>
            </div>
          )}
        </div>

      </div>
    </header>
    <CartDrawer />
    </>
  );
}
