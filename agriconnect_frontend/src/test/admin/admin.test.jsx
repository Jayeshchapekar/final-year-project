import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import React from 'react';
import { adminApi } from '../../api/adminApi';
import AdminDashboardPage from '../../pages/admin/AdminDashboardPage';

// Mock axiosClient for adminApi endpoints
vi.mock('../../api/axiosClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

// Mock adminApi for component tests
vi.mock('../../api/adminApi', () => ({
  adminApi: {
    getPlatformAnalytics: vi.fn(),
    getUsers: vi.fn(),
    verifyUser: vi.fn(),
    toggleUserActive: vi.fn(),
    getDisputes: vi.fn(),
    getDisputeById: vi.fn(),
    createDispute: vi.fn(),
    assignDispute: vi.fn(),
    resolveDispute: vi.fn(),
  },
}));

function withRouter(ui, route = '/admin') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/admin" element={ui} />
      </Routes>
    </MemoryRouter>
  );
}

// ── 1. adminApi Unit Tests ───────────────────────────────────────────────────
describe('adminApi — endpoints and calls', () => {
  let axiosClient;

  beforeEach(async () => {
    const mod = await import('../../api/axiosClient');
    axiosClient = mod.default;
    vi.clearAllMocks();
    axiosClient.get.mockResolvedValue({});
    axiosClient.post.mockResolvedValue({});
  });

  it('exports all expected Admin API methods', () => {
    expect(typeof adminApi.getPlatformAnalytics).toBe('function');
    expect(typeof adminApi.getUsers).toBe('function');
    expect(typeof adminApi.verifyUser).toBe('function');
    expect(typeof adminApi.toggleUserActive).toBe('function');
    expect(typeof adminApi.getDisputes).toBe('function');
    expect(typeof adminApi.getDisputeById).toBe('function');
    expect(typeof adminApi.createDispute).toBe('function');
    expect(typeof adminApi.assignDispute).toBe('function');
    expect(typeof adminApi.resolveDispute).toBe('function');
  });

  it('getPlatformAnalytics calls /api/v1/admin/analytics', async () => {
    const realApi = (await vi.importActual('../../api/adminApi')).adminApi;
    await realApi.getPlatformAnalytics();
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/admin/analytics');
  });

  it('getUsers calls /api/v1/admin/users with params', async () => {
    const realApi = (await vi.importActual('../../api/adminApi')).adminApi;
    await realApi.getUsers({ role_code: 'FARMER' });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/admin/users', {
      params: { role_code: 'FARMER' },
    });
  });

  it('verifyUser calls /api/v1/admin/users/{id}/verify with data', async () => {
    const realApi = (await vi.importActual('../../api/adminApi')).adminApi;
    await realApi.verifyUser('user-123', { verification_status: 'verified' });
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/admin/users/user-123/verify', {
      verification_status: 'verified',
    });
  });

  it('toggleUserActive calls /api/v1/admin/users/{id}/toggle-active', async () => {
    const realApi = (await vi.importActual('../../api/adminApi')).adminApi;
    await realApi.toggleUserActive('user-123', { is_active: false });
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/admin/users/user-123/toggle-active', {
      is_active: false,
    });
  });

  it('getDisputes calls /api/v1/admin/disputes with query params', async () => {
    const realApi = (await vi.importActual('../../api/adminApi')).adminApi;
    await realApi.getDisputes({ dispute_status: 'OPEN' });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/admin/disputes', {
      params: { dispute_status: 'OPEN' },
    });
  });

  it('resolveDispute calls /api/v1/admin/disputes/{id}/resolve', async () => {
    const realApi = (await vi.importActual('../../api/adminApi')).adminApi;
    const resData = { resolution_type: 'REFUND', resolution: 'Full refund processed' };
    await realApi.resolveDispute(5, resData);
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/admin/disputes/5/resolve', resData);
  });
});

// ── 2. AdminDashboardPage Component Tests ─────────────────────────────────────
describe('AdminDashboardPage — UI & Interaction', () => {
  const mockAnalytics = {
    total_users: 154,
    users_by_role: {
      FARMER: 95,
      EQUIPMENT_OWNER: 35,
      SELLER: 20,
      ADMIN: 4,
    },
    verification_breakdown: {
      verified: 120,
      pending: 30,
      rejected: 4,
    },
    total_equipment_listings: 48,
    total_bookings: 89,
    total_products: 62,
    total_orders: 140,
    gross_revenue_inr: 458000,
    net_platform_commission_inr: 22900,
    total_refunds_inr: 4500,
    disputes_breakdown: {
      OPEN: 3,
      IN_REVIEW: 2,
      RESOLVED: 8,
      CLOSED: 1,
    },
  };

  const mockUsers = {
    total: 2,
    items: [
      {
        id: 'usr-1111-2222',
        first_name: 'Ramesh',
        last_name: 'Patil',
        email: 'ramesh@farm.com',
        phone: '9876543210',
        gender: 'MALE',
        is_active: true,
        is_verified: true,
        verification_status: 'verified',
        roles: ['FARMER'],
        created_at: '2026-08-01T10:00:00Z',
      },
      {
        id: 'usr-3333-4444',
        first_name: 'Suresh',
        last_name: 'Deshmukh',
        email: 'suresh@tractors.com',
        phone: '9876543211',
        gender: 'MALE',
        is_active: true,
        is_verified: false,
        verification_status: 'pending',
        roles: ['EQUIPMENT_OWNER'],
        created_at: '2026-08-10T11:00:00Z',
      },
    ],
  };

  const mockDisputes = {
    total: 1,
    items: [
      {
        dispute_id: 101,
        raised_by: 'usr-1111-2222',
        against_user_id: 'usr-3333-4444',
        dispute_type: 'BOOKING',
        reference_id: 42,
        dispute_title: 'Tractor clutch failure during harvesting',
        dispute_description: 'Equipment broke down after 2 hours of plowing work. Owner refuses partial refund.',
        dispute_status: 'OPEN',
        priority: 'HIGH',
        assigned_admin: null,
        created_at: '2026-08-19T14:30:00Z',
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    adminApi.getPlatformAnalytics.mockResolvedValue(mockAnalytics);
    adminApi.getUsers.mockResolvedValue(mockUsers);
    adminApi.getDisputes.mockResolvedValue(mockDisputes);
    adminApi.verifyUser.mockResolvedValue({ is_verified: true });
    adminApi.toggleUserActive.mockResolvedValue({ is_active: false });
    adminApi.assignDispute.mockResolvedValue({ dispute_status: 'IN_REVIEW' });
    adminApi.resolveDispute.mockResolvedValue({ dispute_status: 'RESOLVED' });
  });

  it('renders page hero with main Admin heading', () => {
    withRouter(<AdminDashboardPage />);
    expect(screen.getByRole('heading', { name: /Admin Control Panel/i })).toBeInTheDocument();
  });

  it('renders all three tab switcher buttons', () => {
    withRouter(<AdminDashboardPage />);
    expect(screen.getByRole('button', { name: /Platform Analytics & KPIs/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /User Management & KYC/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Dispute Resolution Center/i })).toBeInTheDocument();
  });

  it('displays platform financial KPIs (GMV, Commission, Bookings, Orders)', async () => {
    withRouter(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/Gross Merchandise Value/i)).toBeInTheDocument();
      expect(screen.getByText(/Platform Net Commission/i)).toBeInTheDocument();
      expect(screen.getByText(/Rental Bookings/i)).toBeInTheDocument();
      expect(screen.getByText(/Marketplace Orders/i)).toBeInTheDocument();
      expect(screen.getAllByText(/89/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/140/i).length).toBeGreaterThan(0);
    });
  });

  it('switches to User Management tab and displays user table', async () => {
    withRouter(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/Gross Merchandise Value/i)).toBeInTheDocument();
    });

    const usersTab = screen.getByRole('button', { name: /User Management & KYC/i });
    fireEvent.click(usersTab);

    await waitFor(() => {
      expect(screen.getByText(/Platform Users Directory/i)).toBeInTheDocument();
      expect(screen.getByText(/Ramesh Patil/i)).toBeInTheDocument();
      expect(screen.getByText(/Suresh Deshmukh/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Approve KYC/i })).toBeInTheDocument();
    });
  });

  it('clicks Approve KYC button and triggers verifyUser API call', async () => {
    withRouter(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/Gross Merchandise Value/i)).toBeInTheDocument();
    });

    const usersTab = screen.getByRole('button', { name: /User Management & KYC/i });
    fireEvent.click(usersTab);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Approve KYC/i })).toBeInTheDocument();
    });

    const approveBtn = screen.getByRole('button', { name: /Approve KYC/i });
    fireEvent.click(approveBtn);

    await waitFor(() => {
      expect(adminApi.verifyUser).toHaveBeenCalledWith('usr-3333-4444', { verification_status: 'verified' });
    });
  });

  it('switches to Dispute Resolution Center tab and displays disputes list', async () => {
    withRouter(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/Gross Merchandise Value/i)).toBeInTheDocument();
    });

    const disputesTab = screen.getByRole('button', { name: /Dispute Resolution Center/i });
    fireEvent.click(disputesTab);

    await waitFor(() => {
      expect(screen.getByText(/Tractor clutch failure during harvesting/i)).toBeInTheDocument();
      expect(screen.getAllByText(/HIGH Priority/i).length).toBeGreaterThan(0);
      expect(screen.getByRole('button', { name: /Assign to Me/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Resolve Dispute/i })).toBeInTheDocument();
    });
  });

  it('opens resolve dispute modal and submits resolution', async () => {
    withRouter(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/Gross Merchandise Value/i)).toBeInTheDocument();
    });

    const disputesTab = screen.getByRole('button', { name: /Dispute Resolution Center/i });
    fireEvent.click(disputesTab);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Resolve Dispute/i })).toBeInTheDocument();
    });

    const resolveBtn = screen.getByRole('button', { name: /Resolve Dispute/i });
    fireEvent.click(resolveBtn);

    await waitFor(() => {
      expect(screen.getByText(/Resolve Dispute #101/i)).toBeInTheDocument();
    });

    const notesInput = screen.getByPlaceholderText(/Explain why this resolution was taken/i);
    fireEvent.change(notesInput, { target: { value: 'Approved full refund of booking deposit.' } });

    const submitBtn = screen.getByRole('button', { name: /Confirm Resolution/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(adminApi.resolveDispute).toHaveBeenCalledWith(101, {
        resolution_type: 'REFUND',
        resolution: 'Approved full refund of booking deposit.',
      });
    });
  });
});
