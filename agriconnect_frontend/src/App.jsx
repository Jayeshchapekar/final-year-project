import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './context/useAuthStore';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import ProtectedRoute from './components/auth/ProtectedRoute';
import RoleGuard from './components/auth/RoleGuard';
import HomePage from './pages/HomePage';
import EquipmentCatalogPage from './pages/equipment/EquipmentCatalogPage';
import EquipmentDetailPage from './pages/equipment/EquipmentDetailPage';
import MyBookingsPage from './pages/MyBookingsPage';
import ProfilePage from './pages/auth/ProfilePage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import VerifyPhonePage from './pages/auth/VerifyPhonePage';
import NotFoundPage from './pages/NotFoundPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import OwnerDashboardPage from './pages/owner/OwnerDashboardPage';
import MyEquipmentPage from './pages/owner/MyEquipmentPage';
import ReceivedBookingsPage from './pages/owner/ReceivedBookingsPage';
import AvailabilityPage from './pages/owner/AvailabilityPage';
// Marketplace
import MarketplacePage from './pages/marketplace/MarketplacePage';
import ProductDetailPage from './pages/marketplace/ProductDetailPage';
import CheckoutPage from './pages/marketplace/CheckoutPage';
import MyOrdersPage from './pages/marketplace/MyOrdersPage';
// Seller
import MyProductsPage from './pages/seller/MyProductsPage';
import SellerOrdersPage from './pages/seller/SellerOrdersPage';
// Chat, Mandi, Weather & Admin
import ChatPage from './pages/chat/ChatPage';
import MandiPage from './pages/mandi/MandiPage';
import WeatherPage from './pages/weather/WeatherPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
// Payments & Invoices
import PaymentsLedgerPage from './pages/payments/PaymentsLedgerPage';
import InvoiceViewPage from './pages/payments/InvoiceViewPage';
// Advisory & Crop Doctor & Calendar
import CropDoctorPage from './pages/advisory/CropDoctorPage';
import CropCalendarPage from './pages/advisory/CropCalendarPage';
// Reviews & Notifications
import MyReviewsPage from './pages/reviews/MyReviewsPage';
import ReviewsPage from './pages/reviews/ReviewsPage';
// Farmer Dashboard
import FarmerDashboardPage from './pages/dashboard/FarmerDashboardPage';
// AI AgriBot Assistant
import AgriBotWidget from './components/chatbot/AgriBotWidget';

export default function App() {
  const { fetchUser } = useAuthStore();

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  return (
    <Router>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
        <Navbar />
        <main className="flex-1">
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
        </main>
        <Footer />
        <AgriBotWidget />
      </div>
    </Router>
  );
}
