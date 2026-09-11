import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './context/useAuthStore';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import CookieConsentBanner from './components/common/CookieConsentBanner';
import ProtectedRoute from './components/auth/ProtectedRoute';
import RoleGuard from './components/auth/RoleGuard';

// Route-level code splitting via React.lazy() to reduce initial bundle size
const HomePage = lazy(() => import('./pages/HomePage'));
const EquipmentCatalogPage = lazy(() => import('./pages/equipment/EquipmentCatalogPage'));
const EquipmentDetailPage = lazy(() => import('./pages/equipment/EquipmentDetailPage'));
const MyBookingsPage = lazy(() => import('./pages/MyBookingsPage'));
const ProfilePage = lazy(() => import('./pages/auth/ProfilePage'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const VerifyPhonePage = lazy(() => import('./pages/auth/VerifyPhonePage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const OwnerDashboardPage = lazy(() => import('./pages/owner/OwnerDashboardPage'));
const MyEquipmentPage = lazy(() => import('./pages/owner/MyEquipmentPage'));
const ReceivedBookingsPage = lazy(() => import('./pages/owner/ReceivedBookingsPage'));
const AvailabilityPage = lazy(() => import('./pages/owner/AvailabilityPage'));

// Marketplace
const MarketplacePage = lazy(() => import('./pages/marketplace/MarketplacePage'));
const ProductDetailPage = lazy(() => import('./pages/marketplace/ProductDetailPage'));
const CheckoutPage = lazy(() => import('./pages/marketplace/CheckoutPage'));
const MyOrdersPage = lazy(() => import('./pages/marketplace/MyOrdersPage'));

// Seller
const MyProductsPage = lazy(() => import('./pages/seller/MyProductsPage'));
const SellerOrdersPage = lazy(() => import('./pages/seller/SellerOrdersPage'));

// Advisory, Chat, Mandi, Weather & Admin
const ChatPage = lazy(() => import('./pages/chat/ChatPage'));
const MandiPage = lazy(() => import('./pages/mandi/MandiPage'));
const WeatherPage = lazy(() => import('./pages/weather/WeatherPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const PaymentsLedgerPage = lazy(() => import('./pages/payments/PaymentsLedgerPage'));
const InvoiceViewPage = lazy(() => import('./pages/payments/InvoiceViewPage'));
const CropDoctorPage = lazy(() => import('./pages/advisory/CropDoctorPage'));
const CropCalendarPage = lazy(() => import('./pages/advisory/CropCalendarPage'));
const MyReviewsPage = lazy(() => import('./pages/reviews/MyReviewsPage'));
const ReviewsPage = lazy(() => import('./pages/reviews/ReviewsPage'));
const FarmerDashboardPage = lazy(() => import('./pages/dashboard/FarmerDashboardPage'));

// Legal Pages
const PrivacyPolicyPage = lazy(() => import('./pages/legal/PrivacyPolicyPage'));
const TermsPage = lazy(() => import('./pages/legal/TermsPage'));

// AI AgriBot Assistant
const AgriBotWidget = lazy(() => import('./components/chatbot/AgriBotWidget'));

function PageLoadingFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-8" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-2xl border-4 border-emerald-200 border-t-emerald-600 animate-spin" />
        <span className="text-xs font-semibold text-slate-500">Loading page...</span>
      </div>
    </div>
  );
}

export default function App() {
  const fetchUser = useAuthStore((state) => state.fetchUser);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  return (
    <Router>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 overflow-x-hidden">
        {/* WCAG AA Skip to Main Content link */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-emerald-600 focus:text-white focus:rounded-xl focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-emerald-400 text-xs font-bold"
        >
          Skip to main content
        </a>

        <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
        <Navbar />

        <main id="main-content" className="flex-1" tabIndex={-1}>
          <Suspense fallback={<PageLoadingFallback />}>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/equipment" element={<EquipmentCatalogPage />} />
              <Route path="/equipment/:id" element={<EquipmentDetailPage />} />
              <Route path="/marketplace" element={<MarketplacePage />} />
              <Route path="/marketplace/:id" element={<ProductDetailPage />} />
              <Route path="/mandi" element={<MandiPage />} />
              <Route path="/weather" element={<WeatherPage />} />
              <Route path="/crop-doctor" element={<CropDoctorPage />} />
              <Route path="/advisory/crop-doctor" element={<CropDoctorPage />} />
              <Route path="/crop-calendar" element={<CropCalendarPage />} />
              <Route path="/advisory/crop-calendar" element={<CropCalendarPage />} />
              <Route path="/reviews/:reviewType/:referenceId" element={<ReviewsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/owner/register" element={<RegisterPage defaultRole="EQUIPMENT_OWNER" />} />
              <Route path="/seller/register" element={<RegisterPage defaultRole="SELLER" />} />
              <Route path="/verify-phone" element={<VerifyPhonePage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />

              {/* Legal Canonical Routes & Compatibility Redirects */}
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/terms-and-conditions" element={<TermsPage />} />
              <Route path="/privacy" element={<Navigate to="/privacy-policy" replace />} />
              <Route path="/terms" element={<Navigate to="/terms-and-conditions" replace />} />

              {/* Protected routes — require login */}
              <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<FarmerDashboardPage />} />
                <Route path="/farmer/dashboard" element={<FarmerDashboardPage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/my-bookings" element={<MyBookingsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/my-orders" element={<MyOrdersPage />} />
                <Route path="/payments" element={<PaymentsLedgerPage />} />
                <Route path="/payments/history" element={<PaymentsLedgerPage />} />
                <Route path="/invoices/:id" element={<InvoiceViewPage />} />
                <Route path="/my-reviews" element={<MyReviewsPage />} />
              </Route>

              {/* Owner-only routes — require EQUIPMENT_OWNER role */}
              <Route element={<RoleGuard requiredRole="EQUIPMENT_OWNER" />}>
                <Route path="/owner/dashboard" element={<OwnerDashboardPage />} />
                <Route path="/owner/equipment" element={<MyEquipmentPage />} />
                <Route path="/owner/bookings/received" element={<ReceivedBookingsPage />} />
                <Route path="/owner/equipment/:id/availability" element={<AvailabilityPage />} />
              </Route>

              {/* Seller-only routes — require SELLER role */}
              <Route element={<RoleGuard requiredRole="SELLER" />}>
                <Route path="/seller/products" element={<MyProductsPage />} />
                <Route path="/seller/orders" element={<SellerOrdersPage />} />
              </Route>

              {/* Admin-only routes — require ADMIN role */}
              <Route element={<RoleGuard requiredRole="ADMIN" />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                <Route path="/admin/users" element={<AdminDashboardPage />} />
                <Route path="/admin/disputes" element={<AdminDashboardPage />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </main>

        <Footer />
        <CookieConsentBanner />
        <Suspense fallback={null}>
          <AgriBotWidget />
        </Suspense>
      </div>
    </Router>
  );
}
