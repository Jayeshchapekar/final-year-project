import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../context/useAuthStore';
import { useCartStore } from '../../context/useCartStore';
import { useLanguageStore } from '../../context/useLanguageStore';
import CartDrawer from '../marketplace/CartDrawer';
import NotificationsDrawer from './NotificationsDrawer';
import {
  Tractor, User, LogOut, ShoppingBag, CloudSun, Calendar,
  Phone, Search, Globe, ChevronDown, PackageCheck,
  LayoutDashboard, CalendarCheck, Settings, ShoppingCart,
  Tag, Package, MessageSquare, TrendingUp, Shield,
  CreditCard, Star, Menu, X, Bot, Leaf
} from 'lucide-react';

/* ─── Click-outside hook ─── */
function useClickOutside(ref, handler) {
  useEffect(() => {
    function listener(e) {
      if (!ref.current || ref.current.contains(e.target)) return;
      handler();
    }
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler]);
}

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

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [advisoryMenuOpen, setAdvisoryMenuOpen] = useState(false);

  const navigate = useNavigate();
  const isOwner  = hasRole('EQUIPMENT_OWNER');
  const isSeller = hasRole('SELLER');
  const isAdmin  = hasRole('ADMIN');

  const userMenuRef = useRef(null);
  const advisoryMenuRef = useRef(null);

  useClickOutside(userMenuRef, () => setUserMenuOpen(false));
  useClickOutside(advisoryMenuRef, () => setAdvisoryMenuOpen(false));

  const handleLogout = React.useCallback(() => {
    logout();
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
    navigate('/login');
  }, [logout, navigate]);

  const closeMobile = () => setMobileMenuOpen(false);

  return (
    <>
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-sand">

      {/* ─── Utility Bar (Desktop only) ─── */}
      <div className="bg-forest-950 text-sm py-1.5 px-4 hidden sm:block">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4 text-forest-200">
            <span className="flex items-center gap-1.5 font-medium">
              <Phone className="w-3.5 h-3.5" />
              {t('helpline')}: <strong className="text-white">1800-3000-2434</strong>
            </span>
            <span className="text-forest-700">|</span>
            <Link to="/owner/register" className="hover:text-white transition-colors">
              {t('listEquipment')}
            </Link>
            <span className="text-forest-700">|</span>
            <Link to="/seller/register" className="hover:text-white transition-colors">
              {t('bulkInquiries')}
            </Link>
          </div>

          {/* Language Selector */}
          <div className="flex items-center gap-2">
            <Globe className="w-3.5 h-3.5 text-forest-400" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Select display language"
              className="bg-forest-900 text-forest-100 text-sm border border-forest-700 rounded-btn px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-forest-500 font-medium cursor-pointer"
            >
              <option value="English">English</option>
              <option value="Hindi">हिंदी (Hindi)</option>
              <option value="Marathi">मराठी (Marathi)</option>
              <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
            </select>
          </div>
        </div>
      </div>

      {/* ─── Main Navigation Bar ─── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">

        {/* Mobile Hamburger */}
        <button
          onClick={() => setMobileMenuOpen(o => !o)}
          className="md:hidden p-2 text-charcoal-600 hover:text-forest-800 hover:bg-forest-50 rounded-btn transition-colors"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        {/* ─── Brand Logo ─── */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-10 h-10 rounded-card bg-forest-800 flex items-center justify-center text-white shadow-sm group-hover:bg-forest-700 transition-colors">
            <Tractor className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xl font-bold text-charcoal-900 tracking-tight font-heading block leading-none">
              AgriConnect
            </span>
            <span className="block text-[10px] uppercase tracking-widest text-forest-800 font-semibold mt-0.5">
              {t('tagline')}
            </span>
          </div>
        </Link>

        {/* ─── Desktop Search ─── */}
        <div className="hidden lg:flex items-center flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={t('searchPlaceholder')}
              aria-label="Search equipment and agricultural products"
              className="w-full pl-9 pr-4 py-2.5 bg-ivory-100 border border-sand rounded-btn text-sm text-charcoal-900 placeholder:text-charcoal-400 focus:outline-none focus:ring-2 focus:ring-forest-600 focus:border-forest-600 focus:bg-white transition-all"
            />
          </div>
        </div>

        {/* ─── Desktop Navigation ─── */}
        <nav className="hidden md:flex items-center gap-1 text-sm font-medium text-charcoal-700">
          <Link to="/equipment" className="px-3 py-2 hover:text-forest-800 hover:bg-forest-50 rounded-btn transition-colors">
            {t('navEquipment')}
          </Link>
          <Link to="/marketplace" className="px-3 py-2 hover:text-forest-800 hover:bg-forest-50 rounded-btn transition-colors">
            {t('navMarketplace')}
          </Link>

          {/* Advisory dropdown */}
          <div className="relative" ref={advisoryMenuRef}>
            <button
              onClick={() => setAdvisoryMenuOpen(o => !o)}
              className="px-3 py-2 hover:text-forest-800 hover:bg-forest-50 rounded-btn transition-colors flex items-center gap-1"
            >
              Advisory
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${advisoryMenuOpen ? 'rotate-180' : ''}`} />
            </button>
            {advisoryMenuOpen && (
              <div className="absolute left-0 top-full mt-1 w-52 bg-white rounded-card border border-sand shadow-lg py-1.5 z-50">
                <Link
                  to="/crop-doctor"
                  onClick={() => setAdvisoryMenuOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-charcoal-700 hover:bg-forest-50 hover:text-forest-800 transition-colors"
                >
                  <Leaf className="w-4 h-4 text-forest-600" />
                  {t('navCropDoctor')}
                  <span className="ml-auto px-1.5 py-0.5 rounded text-[10px] font-semibold bg-forest-50 text-forest-800 border border-forest-200">AI</span>
                </Link>
                <Link
                  to="/crop-calendar"
                  onClick={() => setAdvisoryMenuOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-charcoal-700 hover:bg-forest-50 hover:text-forest-800 transition-colors"
                >
                  <CalendarCheck className="w-4 h-4 text-forest-600" />
                  {t('navCropCalendar')}
                </Link>
              </div>
            )}
          </div>

          <Link to="/mandi" className="px-3 py-2 hover:text-forest-800 hover:bg-forest-50 rounded-btn transition-colors">
            {t('navMandi')}
          </Link>
          <Link to="/weather" className="px-3 py-2 hover:text-forest-800 hover:bg-forest-50 rounded-btn transition-colors">
            {t('navWeather')}
          </Link>
        </nav>

        {/* ─── Right-side Controls ─── */}
        <div className="flex items-center gap-2">

          {/* AgriBot trigger */}
          <button
            onClick={() => {
              const btn = document.getElementById('agribot-launcher-btn');
              if (btn) btn.click();
            }}
            className="hidden md:flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-forest-800 bg-forest-50 hover:bg-forest-100 rounded-btn border border-forest-200 transition-colors cursor-pointer"
            title="Open AgriBot Assistant"
          >
            <Bot className="w-4 h-4 text-forest-700" />
            <span>AgriBot</span>
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">

              {/* Cart */}
              <button
                onClick={toggleCart}
                className="relative flex items-center justify-center w-9 h-9 rounded-btn text-charcoal-600 hover:bg-forest-50 hover:text-forest-800 border border-sand hover:border-forest-200 transition-all"
                title={t('cart')}
                aria-label={t('cart')}
              >
                <ShoppingCart className="w-4.5 h-4.5" />
                {itemCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-forest-800 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 shadow-sm">
                    {itemCount > 99 ? '99+' : itemCount}
                  </span>
                )}
              </button>

              <NotificationsDrawer />

              {/* ─── User Profile Menu ─── */}
              <div className="relative" ref={userMenuRef}>
                <button
                  id="user-profile-menu-button"
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 pl-1 pr-3 py-1.5 rounded-btn bg-forest-50 hover:bg-forest-100 text-charcoal-800 border border-forest-200 transition-all font-medium text-sm cursor-pointer"
                  title="My Profile"
                  aria-label="My Profile"
                >
                  <div className="w-7 h-7 rounded-full bg-forest-800 text-white font-semibold text-xs flex items-center justify-center">
                    {user?.first_name ? user.first_name[0].toUpperCase() : 'U'}
                  </div>
                  <span className="max-w-[110px] truncate hidden sm:inline">
                    {user?.first_name || 'Profile'}
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 text-forest-700 transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown */}
                {userMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-card shadow-lg border border-sand py-1.5 z-50">

                    {/* User info header */}
                    <div className="px-4 py-3 border-b border-sand-light">
                      <p className="text-sm font-semibold text-charcoal-900 truncate">
                        {user?.first_name} {user?.last_name || ''}
                      </p>
                      <p className="text-xs text-charcoal-500 truncate mt-0.5">
                        {user?.email || user?.phone || 'Verified Farmer'}
                      </p>
                      <span className="inline-block mt-1.5 px-2 py-0.5 text-[11px] font-semibold rounded badge-forest">
                        {user?.roles?.[0]?.role_name || user?.role_code || 'Farmer'}
                      </span>
                    </div>

                    {/* Navigation links */}
                    <div className="py-1">
                      <Link
                        to="/profile"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-forest-800 hover:bg-forest-50 transition-colors"
                      >
                        <User className="w-4 h-4 text-forest-600" />
                        <span>My Profile &amp; KYC</span>
                      </Link>
                      <Link
                        to="/dashboard"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-charcoal-700 hover:bg-forest-50 hover:text-forest-800 transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4 text-charcoal-400" />
                        <span>{t('myDashboard')}</span>
                      </Link>
                      <Link
                        to="/my-bookings"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-charcoal-700 hover:bg-forest-50 hover:text-forest-800 transition-colors"
                      >
                        <Calendar className="w-4 h-4 text-charcoal-400" />
                        <span>{t('myBookings')}</span>
                      </Link>
                      <Link
                        to="/chat"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-charcoal-700 hover:bg-forest-50 hover:text-forest-800 transition-colors"
                      >
                        <MessageSquare className="w-4 h-4 text-charcoal-400" />
                        <span>{t('directMessages')}</span>
                      </Link>
                      <Link
                        to="/my-orders"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-charcoal-700 hover:bg-forest-50 hover:text-forest-800 transition-colors"
                      >
                        <Package className="w-4 h-4 text-charcoal-400" />
                        <span>My Orders</span>
                      </Link>
                      <Link
                        to="/payments"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-charcoal-700 hover:bg-forest-50 hover:text-forest-800 transition-colors"
                      >
                        <CreditCard className="w-4 h-4 text-charcoal-400" />
                        <span>{t('paymentsInvoices')}</span>
                      </Link>
                      <Link
                        to="/my-reviews"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-charcoal-700 hover:bg-forest-50 hover:text-forest-800 transition-colors"
                      >
                        <Star className="w-4 h-4 text-charcoal-400" />
                        <span>{t('myReviews')}</span>
                      </Link>
                    </div>

                    {/* Role-specific portals */}
                    {(isOwner || isSeller || isAdmin) && (
                      <div className="border-t border-sand-light py-1">
                        {isOwner && (
                          <>
                            <Link to="/owner/dashboard" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-charcoal-700 hover:bg-forest-50 hover:text-forest-800 transition-colors">
                              <Tractor className="w-4 h-4 text-forest-600" />
                              <span>{t('ownerPortal')}</span>
                            </Link>
                            <Link to="/owner/equipment" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-charcoal-700 hover:bg-forest-50 hover:text-forest-800 transition-colors pl-11">
                              <span>{t('myEquipment')}</span>
                            </Link>
                            <Link to="/owner/bookings/received" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-charcoal-700 hover:bg-forest-50 hover:text-forest-800 transition-colors pl-11">
                              <span>{t('receivedBookings')}</span>
                            </Link>
                          </>
                        )}
                        {isSeller && (
                          <>
                            <Link to="/seller/products" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-charcoal-700 hover:bg-forest-50 hover:text-forest-800 transition-colors">
                              <Tag className="w-4 h-4 text-harvest" />
                              <span>{t('sellerPortal')}</span>
                            </Link>
                            <Link to="/seller/orders" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-charcoal-700 hover:bg-forest-50 hover:text-forest-800 transition-colors pl-11">
                              <span>{t('receivedOrders')}</span>
                            </Link>
                          </>
                        )}
                        {isAdmin && (
                          <Link to="/admin/dashboard" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-charcoal-700 hover:bg-forest-50 hover:text-forest-800 transition-colors">
                            <Shield className="w-4 h-4 text-charcoal-400" />
                            <span>{t('adminPanel')}</span>
                          </Link>
                        )}
                      </div>
                    )}

                    {/* Logout */}
                    <div className="border-t border-sand-light pt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-terracotta hover:bg-terracotta-soft transition-colors text-left cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>{t('logOut')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* ─── Logged-out state ─── */
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3 py-2 text-sm font-medium text-charcoal-700 hover:text-forest-800 transition-colors"
              >
                {t('logIn')}
              </Link>
              <Link
                to="/register"
                className="hidden sm:inline-flex px-3 py-2 text-sm font-medium text-charcoal-700 hover:text-forest-800 transition-colors"
              >
                {t('getStarted')}
              </Link>
              <Link
                to="/equipment"
                id="navbar-primary-rent-cta"
                className="px-4 py-2 text-sm font-semibold text-white bg-forest-800 hover:bg-forest-700 rounded-btn shadow-sm transition-all flex items-center gap-1.5"
              >
                <Tractor className="w-4 h-4" />
                <span>Rent Equipment</span>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* ─── Mobile Menu Drawer ─── */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-sand px-4 pt-3 pb-6 space-y-3 shadow-lg">

          {/* Mobile Language */}
          <div className="flex items-center justify-between py-2 border-b border-sand-light">
            <span className="text-sm text-charcoal-500 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-forest-700" /> Language:
            </span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-ivory-100 text-charcoal-800 text-sm border border-sand rounded-btn px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-forest-600 font-medium"
            >
              <option value="English">English</option>
              <option value="Hindi">हिंदी (Hindi)</option>
              <option value="Marathi">मराठी (Marathi)</option>
              <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
            </select>
          </div>

          {/* Mobile nav links */}
          <div className="grid grid-cols-2 gap-2 text-sm font-medium text-charcoal-700">
            <Link to="/equipment" onClick={closeMobile} className="flex items-center gap-2 p-3 rounded-btn bg-ivory-50 hover:bg-forest-50 hover:text-forest-800 border border-sand-light transition-colors">
              <Tractor className="w-4 h-4 text-forest-700" />
              {t('navEquipment')}
            </Link>
            <Link to="/marketplace" onClick={closeMobile} className="flex items-center gap-2 p-3 rounded-btn bg-ivory-50 hover:bg-forest-50 hover:text-forest-800 border border-sand-light transition-colors">
              <ShoppingBag className="w-4 h-4 text-forest-700" />
              {t('navMarketplace')}
            </Link>
            <Link to="/crop-doctor" onClick={closeMobile} className="flex items-center gap-2 p-3 rounded-btn bg-ivory-50 hover:bg-forest-50 hover:text-forest-800 border border-sand-light transition-colors">
              <Leaf className="w-4 h-4 text-forest-700" />
              {t('navCropDoctor')}
            </Link>
            <Link to="/crop-calendar" onClick={closeMobile} className="flex items-center gap-2 p-3 rounded-btn bg-ivory-50 hover:bg-forest-50 hover:text-forest-800 border border-sand-light transition-colors">
              <CalendarCheck className="w-4 h-4 text-forest-700" />
              {t('navCropCalendar')}
            </Link>
            <Link to="/mandi" onClick={closeMobile} className="flex items-center gap-2 p-3 rounded-btn bg-ivory-50 hover:bg-forest-50 hover:text-forest-800 border border-sand-light transition-colors">
              <TrendingUp className="w-4 h-4 text-forest-700" />
              {t('navMandi')}
            </Link>
            <Link to="/weather" onClick={closeMobile} className="flex items-center gap-2 p-3 rounded-btn bg-ivory-50 hover:bg-forest-50 hover:text-forest-800 border border-sand-light transition-colors">
              <CloudSun className="w-4 h-4 text-forest-700" />
              {t('navWeather')}
            </Link>
            <button
              onClick={() => {
                closeMobile();
                const btn = document.getElementById('agribot-launcher-btn');
                if (btn) btn.click();
              }}
              className="col-span-2 flex items-center gap-2 p-3 rounded-btn bg-forest-50 text-forest-800 font-medium border border-forest-200 transition-colors cursor-pointer w-full text-left"
            >
              <Bot className="w-4 h-4 text-forest-700" />
              <span>AgriBot AI Assistant</span>
            </button>
          </div>

          {/* Mobile user links */}
          {isAuthenticated && (
            <div className="pt-2 border-t border-sand-light space-y-1 text-sm font-medium text-charcoal-700">
              <Link to="/profile" onClick={closeMobile} className="flex items-center gap-2.5 p-2.5 rounded-btn bg-forest-50 text-forest-800 border border-forest-200">
                <div className="w-7 h-7 rounded-full bg-forest-800 text-white font-semibold text-xs flex items-center justify-center">
                  {user?.first_name ? user.first_name[0].toUpperCase() : 'U'}
                </div>
                <div className="flex-1">
                  <p className="leading-tight font-semibold">{user?.first_name} {user?.last_name || ''}</p>
                  <span className="text-xs text-forest-700">View &amp; Edit Profile →</span>
                </div>
              </Link>
              <Link to="/dashboard" onClick={closeMobile} className="flex items-center gap-2 p-2.5 rounded-btn hover:bg-forest-50 text-forest-800">
                <LayoutDashboard className="w-4 h-4" /> {t('myDashboard')}
              </Link>
              <Link to="/my-bookings" onClick={closeMobile} className="flex items-center gap-2 p-2.5 rounded-btn hover:bg-ivory-100">
                <Calendar className="w-4 h-4 text-forest-700" /> {t('myBookings')}
              </Link>
              <Link to="/chat" onClick={closeMobile} className="flex items-center gap-2 p-2.5 rounded-btn hover:bg-ivory-100">
                <MessageSquare className="w-4 h-4 text-forest-700" /> {t('directMessages')}
              </Link>
              <Link to="/payments" onClick={closeMobile} className="flex items-center gap-2 p-2.5 rounded-btn hover:bg-ivory-100">
                <CreditCard className="w-4 h-4 text-forest-700" /> {t('paymentsInvoices')}
              </Link>
              <Link to="/my-reviews" onClick={closeMobile} className="flex items-center gap-2 p-2.5 rounded-btn hover:bg-ivory-100">
                <Star className="w-4 h-4 text-harvest" /> {t('myReviews')}
              </Link>
              {isOwner && (
                <Link to="/owner/dashboard" onClick={closeMobile} className="flex items-center gap-2 p-2.5 rounded-btn bg-ivory-100 text-forest-800 border border-sand-light">
                  <Tractor className="w-4 h-4" /> {t('ownerPortal')}
                </Link>
              )}
              {isSeller && (
                <Link to="/seller/products" onClick={closeMobile} className="flex items-center gap-2 p-2.5 rounded-btn bg-ivory-100 text-forest-800 border border-sand-light">
                  <Tag className="w-4 h-4" /> {t('sellerPortal')}
                </Link>
              )}
              {isAdmin && (
                <Link to="/admin/dashboard" onClick={closeMobile} className="flex items-center gap-2 p-2.5 rounded-btn bg-ivory-100 text-forest-800 border border-sand-light">
                  <Shield className="w-4 h-4" /> {t('adminPanel')}
                </Link>
              )}

              <button
                onClick={() => { closeMobile(); handleLogout(); }}
                className="w-full flex items-center gap-2 p-2.5 rounded-btn hover:bg-terracotta-soft text-terracotta font-medium transition-colors text-left"
              >
                <LogOut className="w-4 h-4" /> {t('logOut')}
              </button>
            </div>
          )}

          {/* Legal links */}
          <div className="pt-3 border-t border-sand-light flex items-center justify-center gap-4 text-sm text-charcoal-400">
            <Link to="/privacy-policy" onClick={closeMobile} className="hover:text-forest-800">
              Privacy Policy
            </Link>
            <span>·</span>
            <Link to="/terms-and-conditions" onClick={closeMobile} className="hover:text-forest-800">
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
