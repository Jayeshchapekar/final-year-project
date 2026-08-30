import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../context/useAuthStore';

/**
 * RoleGuard — Protects routes by required role.
 * Usage:
 *   <Route element={<RoleGuard requiredRole="EQUIPMENT_OWNER" />}>
 *     <Route path="/owner/dashboard" element={<OwnerDashboardPage />} />
 *   </Route>
 */
export default function RoleGuard({ requiredRole, redirectTo = '/' }) {
  const { isAuthenticated, hasRole, isLoading } = useAuthStore();

  // Still fetching user — don't redirect yet
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (requiredRole && !hasRole(requiredRole)) return <Navigate to={redirectTo} replace />;

  return <Outlet />;
}
