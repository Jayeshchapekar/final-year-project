import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, Outlet } from 'react-router-dom';
import React from 'react';
import ProtectedRoute from '../../components/auth/ProtectedRoute';
import RoleGuard from '../../components/auth/RoleGuard';
import { useAuthStore } from '../../context/useAuthStore';

// Stub page for route tests
const DummyPage = () => <div>Protected Content</div>;
const LoginPage = () => <div>Login Page</div>;
const HomePage = () => <div>Home Page</div>;

function renderWithRouter(ui, { initialEntries = ['/'] } = {}) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      {ui}
    </MemoryRouter>
  );
}

// ── ProtectedRoute ────────────────────────────────────────────────────────────
describe('ProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({ user: null, token: null, isAuthenticated: false, isLoading: false });
  });

  it('redirects to /login when not authenticated', () => {
    renderWithRouter(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<DummyPage />} />
        </Route>
      </Routes>
    );
    expect(screen.getByText('Login Page')).toBeInTheDocument();
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  it('renders children when authenticated', () => {
    useAuthStore.setState({ isAuthenticated: true, user: { id: 1 }, isLoading: false });
    renderWithRouter(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<DummyPage />} />
        </Route>
      </Routes>
    );
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('shows spinner when isLoading is true', () => {
    useAuthStore.setState({ isAuthenticated: false, isLoading: true });
    renderWithRouter(
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<DummyPage />} />
        </Route>
      </Routes>
    );
    // Should not show protected content or redirect
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    expect(screen.queryByText('Login Page')).not.toBeInTheDocument();
  });
});

// ── RoleGuard ─────────────────────────────────────────────────────────────────
describe('RoleGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({ user: null, token: null, isAuthenticated: false, isLoading: false });
  });

  it('redirects to /login when not authenticated', () => {
    renderWithRouter(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RoleGuard requiredRole="EQUIPMENT_OWNER" />}>
          <Route path="/" element={<DummyPage />} />
        </Route>
      </Routes>
    );
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('redirects to / when authenticated but wrong role', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      isLoading: false,
      user: { roles: [{ role_code: 'FARMER' }] },
    });
    renderWithRouter(
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route element={<RoleGuard requiredRole="EQUIPMENT_OWNER" />}>
          <Route path="/owner" element={<DummyPage />} />
        </Route>
      </Routes>,
      { initialEntries: ['/owner'] }
    );
    expect(screen.getByText('Home Page')).toBeInTheDocument();
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  it('renders children when authenticated with correct role', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      isLoading: false,
      user: { roles: [{ role_code: 'EQUIPMENT_OWNER' }] },
    });
    renderWithRouter(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RoleGuard requiredRole="EQUIPMENT_OWNER" />}>
          <Route path="/" element={<DummyPage />} />
        </Route>
      </Routes>
    );
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('shows spinner when isLoading is true', () => {
    useAuthStore.setState({ isAuthenticated: false, isLoading: true });
    const { container } = renderWithRouter(
      <Routes>
        <Route element={<RoleGuard requiredRole="EQUIPMENT_OWNER" />}>
          <Route path="/" element={<DummyPage />} />
        </Route>
      </Routes>
    );
    // The spinner div should be present
    expect(container.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('allows access when no requiredRole is specified', () => {
    useAuthStore.setState({ isAuthenticated: true, isLoading: false, user: { roles: [] } });
    renderWithRouter(
      <Routes>
        <Route element={<RoleGuard />}>
          <Route path="/" element={<DummyPage />} />
        </Route>
      </Routes>
    );
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });
});
