import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../context/useAuthStore';
import { useCartStore } from '../../context/useCartStore';
import { useLanguageStore } from '../../context/useLanguageStore';
import CartDrawer from '../marketplace/CartDrawer';
import NotificationsDrawer from './NotificationsDrawer';
import { Tractor, User, LogOut, ShoppingBag, CloudSun, Calendar, Phone, Search, Globe, ChevronDown, PackageCheck, LayoutDashboard, CalendarCheck, Settings, ShoppingCart, Tag, Package, MessageSquare, TrendingUp, Shield, CreditCard, Star, Menu, X, Bot } from 'lucide-react';

export default function Navbar() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const logout = useAuthStore((s) => s.logout);
  const hasRole = useAuthStore((s) => s.hasRole);

  const itemCount = useCartStore((s) => s.itemCount);
  const toggleCart = useCartStore((s) => s.toggleCart);

  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const t = useLanguageStore((s) => s.t);

  const [ownerMenuOpen, setOwnerMenuOpen] = useState(false);
  const [sellerMenuOpen, setSellerMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const navigate = useNavigate();
  const isOwner  = hasRole('EQUIPMENT_OWNER');
  const isSeller = hasRole('SELLER');
  const isAdmin  = hasRole('ADMIN');

  const handleLogout = React.useCallback(() => {
    logout();
    setMobileMenuOpen(false);
    navigate('/login');
  }, [logout, navigate]);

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
              aria-label="Select display language"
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        
        {/* Mobile Hamburger Button */}
        <button
          onClick={() => setMobileMenuOpen(o => !o)}
          className="md:hidden p-2 text-slate-600 hover:text-emerald-600 hover:bg-slate-100 rounded-xl transition-colors"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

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

        {/* Central Search Bar */}
        <div className="hidden lg:flex items-center flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder={t('searchPlaceholder')}
              aria-label="Search equipment and agricultural products"
              className="w-full pl-9 pr-4 py-2 bg-slate-100/80 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
            />
          </div>
        </div>

        {/* Navigation Links (Desktop) */}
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
          <button
            onClick={() => {
              const btn = document.getElementById('agribot-launcher-btn');
              if (btn) btn.click();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200 transition-colors cursor-pointer"
            title="Open AgriBot Assistant"
          >
            <Bot className="w-3.5 h-3.5 text-teal-600" />
            <span>AgriBot</span>
          </button>
        </nav>

        {/* Auth / Profile Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {isAuthenticated ? (
            <div className="flex items-center gap-2 sm:gap-3">

              {/* My Dashboard — visible for all authenticated users */}
              <Link
                to="/dashboard"
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors"
                title={t('myDashboard')}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">{t('myDashboard')}</span>
              </Link>

              {/* Owner Portal Dropdown — only for equipment owners */}
              {isOwner && (
                <div className="relative hidden md:block">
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
                <div className="relative hidden md:block">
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
                  className="hidden md:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition-colors"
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
                className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 hover:text-emerald-700 rounded-lg border border-slate-200 transition-colors"
                title={t('directMessages')}
              >
                <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                <span>{t('directMessages')}</span>
              </Link>

              <Link
                to="/my-bookings"
                className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>{t('myBookings')}</span>
              </Link>

              {/* ── User Account & Profile Dropdown ── */}
              <div className="relative flex items-center gap-2 pl-2 border-l border-slate-200">
                <button
                  id="user-profile-menu-button"
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 pl-1 pr-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-slate-800 hover:text-emerald-900 border border-emerald-300 transition-all font-bold text-xs shadow-xs cursor-pointer"
                  title="My Profile"
                  aria-label="My Profile"
                >
                  <div className="w-7 h-7 rounded-full bg-emerald-600 text-white font-extrabold text-xs flex items-center justify-center shadow-xs">
                    {user?.first_name ? user.first_name[0].toUpperCase() : 'U'}
                  </div>
                  <span className="max-w-[110px] truncate">
                    {user?.first_name || 'My Profile'}
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 text-emerald-700 transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Card */}
                {userMenuOpen && (
                  <div
                    className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-150"
                  >
                    <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/80 rounded-t-2xl">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {user?.first_name} {user?.last_name || ''}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {user?.email || user?.phone || 'Verified Farmer'}
                      </p>
                      <span className="inline-block mt-1.5 px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                        {user?.roles?.[0]?.role_name || user?.role_code || 'Farmer'}
                      </span>
                    </div>

                    <div className="py-1.5">
                      <Link
                        to="/profile"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
                      >
                        <User className="w-4 h-4 text-emerald-600" />
                        <span>My Profile &amp; KYC</span>
                      </Link>

                      <Link
                        to="/dashboard"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4 text-slate-500" />
                        <span>{t('myDashboard')}</span>
                      </Link>

                      <Link
                        to="/my-bookings"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition-colors"
                      >
                        <Calendar className="w-4 h-4 text-slate-500" />
                        <span>{t('myBookings')}</span>
                      </Link>

                      <Link
                        to="/chat"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition-colors"
                      >
                        <MessageSquare className="w-4 h-4 text-slate-500" />
                        <span>{t('directMessages')}</span>
                      </Link>

                      <Link
                        to="/payments"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition-colors"
                      >
                        <CreditCard className="w-4 h-4 text-slate-500" />
                        <span>{t('paymentsInvoices')}</span>
                      </Link>
                    </div>

                    <div className="border-t border-slate-100 pt-1.5 mt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          handleLogout();
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50 transition-colors text-left cursor-pointer"
                      >
                        <LogOut className="w-4 h-4 text-red-500" />
                        <span>{t('logOut')}</span>
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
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
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-700 transition-colors"
              >
                {t('logIn')}
              </Link>
              <Link
                to="/register"
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-700 transition-colors"
              >
                {t('getStarted')}
              </Link>
              <Link
                to="/equipment"
                id="navbar-primary-rent-cta"
                className="px-3.5 sm:px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md shadow-emerald-600/20 transition-all hover:shadow-lg flex items-center gap-1.5"
              >
                <Tractor className="w-3.5 h-3.5" />
                <span>Rent Equipment</span>
              </Link>
            </div>
          )}
        </div>

      </div>

      {/* Responsive Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-6 space-y-4 shadow-xl animate-in slide-in-from-top duration-200">
          {/* Mobile Language Selector */}
          <div className="flex items-center justify-between py-2 border-b border-slate-100">
            <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-emerald-600" /> Language:
            </span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-slate-100 text-slate-800 text-xs border border-slate-200 rounded px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-semibold"
            >
              <option value="English">English</option>
              <option value="Hindi">हिंदी (Hindi)</option>
              <option value="Marathi">मराठी (Marathi)</option>
              <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
            </select>
          </div>

          {/* Navigation Grid for Mobile */}
          <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-700">
            <Link
              to="/equipment"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
            >
              <Tractor className="w-4 h-4 text-emerald-600" />
              {t('navEquipment')}
            </Link>
            <Link
              to="/marketplace"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
            >
              <ShoppingBag className="w-4 h-4 text-emerald-600" />
              {t('navMarketplace')}
            </Link>
            <Link
              to="/crop-doctor"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
            >
              <span>🌿</span>
              {t('navCropDoctor')}
            </Link>
            <Link
              to="/crop-calendar"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
            >
              <CalendarCheck className="w-4 h-4 text-emerald-600" />
              {t('navCropCalendar')}
            </Link>
            <Link
              to="/mandi"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
            >
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              {t('navMandi')}
            </Link>
            <Link
              to="/weather"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
            >
              <CloudSun className="w-4 h-4 text-emerald-600" />
              {t('navWeather')}
            </Link>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                const btn = document.getElementById('agribot-launcher-btn');
                if (btn) btn.click();
              }}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-teal-50 text-teal-800 font-semibold transition-colors cursor-pointer w-full text-left"
            >
              <Bot className="w-4 h-4 text-teal-600" />
              <span>AgriBot AI Assistant (कृषी मित्र)</span>
            </button>
          </div>

          {/* User Links on Mobile */}
          {isAuthenticated && (
            <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs font-semibold text-slate-700">
              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 p-2 rounded-xl bg-emerald-50/80 text-emerald-800 border border-emerald-200 font-bold"
              >
                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                  {user?.first_name ? user.first_name[0].toUpperCase() : 'U'}
                </div>
                <div className="flex-1">
                  <p className="leading-tight">{user?.first_name} {user?.last_name || ''}</p>
                  <span className="text-[10px] text-emerald-600 font-medium">View &amp; Edit Profile →</span>
                </div>
              </Link>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-emerald-50 text-emerald-700"
              >
                <LayoutDashboard className="w-4 h-4" /> {t('myDashboard')}
              </Link>
              <Link
                to="/my-bookings"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50"
              >
                <Calendar className="w-4 h-4 text-emerald-600" /> {t('myBookings')}
              </Link>
              <Link
                to="/chat"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50"
              >
                <MessageSquare className="w-4 h-4 text-emerald-600" /> {t('directMessages')}
              </Link>
              <Link
                to="/payments"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50"
              >
                <CreditCard className="w-4 h-4 text-emerald-600" /> {t('paymentsInvoices')}
              </Link>
              <Link
                to="/my-reviews"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50"
              >
                <Star className="w-4 h-4 text-amber-500" /> {t('myReviews')}
              </Link>
              {isOwner && (
                <Link
                  to="/owner/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 p-2 rounded-lg bg-violet-50 text-violet-700"
                >
                  <Tractor className="w-4 h-4" /> {t('ownerPortal')}
                </Link>
              )}
              {isSeller && (
                <Link
                  to="/seller/products"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 p-2 rounded-lg bg-orange-50 text-orange-700"
                >
                  <Tag className="w-4 h-4" /> {t('sellerPortal')}
                </Link>
              )}
              {isAdmin && (
                <Link
                  to="/admin/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 p-2 rounded-lg bg-indigo-50 text-indigo-700"
                >
                  <Shield className="w-4 h-4" /> {t('adminPanel')}
                </Link>
              )}

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-red-50 text-red-600 font-semibold transition-colors text-left"
              >
                <LogOut className="w-4 h-4" /> {t('logOut')}
              </button>
            </div>
          )}

          {/* Quick Legal Links on Mobile */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-center gap-4 text-xs text-slate-500">
            <Link to="/privacy-policy" onClick={() => setMobileMenuOpen(false)} className="hover:text-emerald-700 font-medium">
              Privacy Policy
            </Link>
            <span>·</span>
            <Link to="/terms-and-conditions" onClick={() => setMobileMenuOpen(false)} className="hover:text-emerald-700 font-medium">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      )}
    </header>
    <CartDrawer />
    </>
  );
}

