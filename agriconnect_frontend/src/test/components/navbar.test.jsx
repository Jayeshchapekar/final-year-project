import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import Navbar from '../../components/common/Navbar';
import { useAuthStore } from '../../context/useAuthStore';

// Mock react-hot-toast (used by logout)
vi.mock('react-hot-toast', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
  Toaster: () => null,
}));

function renderNavbar() {
  return render(
    <MemoryRouter>
      <Navbar />
    </MemoryRouter>
  );
}

describe('Navbar — unauthenticated', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({ user: null, token: null, isAuthenticated: false, isLoading: false });
  });

  it('shows Log In and Get Started links', () => {
    renderNavbar();
    expect(screen.getByText('Log In')).toBeInTheDocument();
    expect(screen.getByText('Get Started')).toBeInTheDocument();
  });

  it('does NOT show My Bookings link', () => {
    renderNavbar();
    expect(screen.queryByText('My Bookings')).not.toBeInTheDocument();
  });

  it('does NOT show Owner Portal button', () => {
    renderNavbar();
    expect(screen.queryByText('Owner Portal')).not.toBeInTheDocument();
  });

  it('shows AgriConnect brand name', () => {
    renderNavbar();
    expect(screen.getByText('AgriConnect')).toBeInTheDocument();
  });

  it('shows helpline number in top bar', () => {
    renderNavbar();
    expect(screen.getByText(/1800-3000-2434/)).toBeInTheDocument();
  });
});

describe('Navbar — authenticated as FARMER', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({
      user: { first_name: 'Arjun', roles: [{ role_code: 'FARMER' }] },
      token: 'test-token',
      isAuthenticated: true,
      isLoading: false,
    });
  });

  it('shows My Bookings link', () => {
    renderNavbar();
    expect(screen.getByText('My Bookings')).toBeInTheDocument();
  });

  it('shows user avatar with first letter of name', () => {
    renderNavbar();
    // Avatar button shows first letter
    expect(screen.getByTitle('My Profile')).toHaveTextContent('A');
  });

  it('does NOT show Owner Portal', () => {
    renderNavbar();
    expect(screen.queryByText('Owner Portal')).not.toBeInTheDocument();
  });

  it('does NOT show Log In link', () => {
    renderNavbar();
    expect(screen.queryByText('Log In')).not.toBeInTheDocument();
  });
});

describe('Navbar — authenticated as EQUIPMENT_OWNER', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({
      user: { first_name: 'Priya', roles: [{ role_code: 'EQUIPMENT_OWNER' }] },
      token: 'test-token',
      isAuthenticated: true,
      isLoading: false,
    });
  });

  it('shows Owner Portal button', () => {
    renderNavbar();
    expect(screen.getByText('Owner Portal')).toBeInTheDocument();
  });

  it('opens Owner Portal dropdown on click', () => {
    renderNavbar();
    const ownerBtn = screen.getByText('Owner Portal');
    fireEvent.click(ownerBtn);
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('My Equipment')).toBeInTheDocument();
    expect(screen.getByText('Received Bookings')).toBeInTheDocument();
  });

  it('Owner Portal dropdown links point to correct routes', () => {
    renderNavbar();
    fireEvent.click(screen.getByText('Owner Portal'));
    const dashboardLink = screen.getByText('Dashboard').closest('a');
    const equipmentLink = screen.getByText('My Equipment').closest('a');
    const bookingsLink = screen.getByText('Received Bookings').closest('a');
    expect(dashboardLink).toHaveAttribute('href', '/owner/dashboard');
    expect(equipmentLink).toHaveAttribute('href', '/owner/equipment');
    expect(bookingsLink).toHaveAttribute('href', '/owner/bookings/received');
  });
});
