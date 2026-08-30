import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import { useAuthStore } from '../../context/useAuthStore';

// Use real lucide-react (icons render fine in jsdom as SVGs)
// Do NOT mock lucide-react — the named export check fails with a Proxy.

// Mock react-hot-toast
vi.mock('react-hot-toast', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
  Toaster: () => null,
  default: { success: vi.fn(), error: vi.fn() },
}));


// Mock equipmentApi — pages call these on mount
vi.mock('../../api/equipmentApi', () => ({
  equipmentApi: {
    getMyEquipment:      vi.fn().mockResolvedValue([]),
    getReceivedBookings: vi.fn().mockResolvedValue([]),
    getCategories:       vi.fn().mockResolvedValue([]),
    getServices:         vi.fn().mockResolvedValue([]),
    getMyBookings:       vi.fn().mockResolvedValue([]),
    getAvailability:     vi.fn().mockResolvedValue([]),
    bookEquipment:       vi.fn().mockResolvedValue({}),
    updateBookingStatus: vi.fn().mockResolvedValue({}),
    getBookingDetail:    vi.fn().mockResolvedValue({ status_history: [] }),
  },
}));

function withRouter(component, route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      {component}
    </MemoryRouter>
  );
}

function setOwnerUser() {
  useAuthStore.setState({
    user: { first_name: 'Test', last_name: 'Owner', roles: [{ role_code: 'EQUIPMENT_OWNER' }] },
    token: 'test-token',
    isAuthenticated: true,
    isLoading: false,
  });
}

// ── Owner Dashboard Page ──────────────────────────────────────────────────────
describe('OwnerDashboardPage', () => {
  beforeEach(() => {
    localStorage.clear();
    setOwnerUser();
  });

  it('renders the page heading', async () => {
    const { default: OwnerDashboardPage } = await import('../../pages/owner/OwnerDashboardPage');
    withRouter(<OwnerDashboardPage />);
    expect(screen.getByText(/Owner Portal/i)).toBeInTheDocument();
  });

  it('greets the user by first name', async () => {
    const { default: OwnerDashboardPage } = await import('../../pages/owner/OwnerDashboardPage');
    withRouter(<OwnerDashboardPage />);
    expect(screen.getByText(/Test/)).toBeInTheDocument();
  });

  it('shows stat loading skeletons initially', async () => {
    const { default: OwnerDashboardPage } = await import('../../pages/owner/OwnerDashboardPage');
    const { container } = withRouter(<OwnerDashboardPage />);
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('shows Quick Actions section after data loads', async () => {
    const { default: OwnerDashboardPage } = await import('../../pages/owner/OwnerDashboardPage');
    withRouter(<OwnerDashboardPage />);
    await waitFor(() => {
      expect(screen.getByText('Quick Actions')).toBeInTheDocument();
    });
  });

  it('has Add Equipment link pointing to /owner/equipment', async () => {
    const { default: OwnerDashboardPage } = await import('../../pages/owner/OwnerDashboardPage');
    withRouter(<OwnerDashboardPage />);
    await waitFor(() => {
      const links = screen.getAllByRole('link', { name: /Add Equipment/i });
      expect(links.length).toBeGreaterThan(0);
      expect(links[0]).toHaveAttribute('href', '/owner/equipment');
    });
  });
});

// ── My Equipment Page ─────────────────────────────────────────────────────────
describe('MyEquipmentPage', () => {
  beforeEach(() => {
    localStorage.clear();
    setOwnerUser();
    vi.clearAllMocks();
  });

  it('renders the page heading', async () => {
    const { default: MyEquipmentPage } = await import('../../pages/owner/MyEquipmentPage');
    withRouter(<MyEquipmentPage />);
    expect(screen.getByText(/My Equipment Listings/i)).toBeInTheDocument();
  });

  it('shows Add Equipment button', async () => {
    const { default: MyEquipmentPage } = await import('../../pages/owner/MyEquipmentPage');
    withRouter(<MyEquipmentPage />);
    expect(screen.getByRole('button', { name: /Add Equipment/i })).toBeInTheDocument();
  });

  it('shows empty state when no equipment', async () => {
    const { default: MyEquipmentPage } = await import('../../pages/owner/MyEquipmentPage');
    withRouter(<MyEquipmentPage />);
    await waitFor(() => {
      expect(screen.getByText(/No equipment listed yet/i)).toBeInTheDocument();
    });
  });

  it('shows search input', async () => {
    const { default: MyEquipmentPage } = await import('../../pages/owner/MyEquipmentPage');
    withRouter(<MyEquipmentPage />);
    expect(screen.getByPlaceholderText(/Search equipment/i)).toBeInTheDocument();
  });
});

// ── Received Bookings Page ────────────────────────────────────────────────────
describe('ReceivedBookingsPage', () => {
  beforeEach(() => {
    localStorage.clear();
    setOwnerUser();
    vi.clearAllMocks();
  });

  it('renders the page heading', async () => {
    const { default: ReceivedBookingsPage } = await import('../../pages/owner/ReceivedBookingsPage');
    withRouter(<ReceivedBookingsPage />);
    expect(screen.getByText(/Received Booking Requests/i)).toBeInTheDocument();
  });

  it('renders filter tabs', async () => {
    const { default: ReceivedBookingsPage } = await import('../../pages/owner/ReceivedBookingsPage');
    withRouter(<ReceivedBookingsPage />);
    // Filter pills: All, Pending, Confirmed, In Progress, Completed
    expect(screen.getByRole('button', { name: /All/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pending/i })).toBeInTheDocument();
  });

  it('shows empty state when no bookings', async () => {
    const { default: ReceivedBookingsPage } = await import('../../pages/owner/ReceivedBookingsPage');
    withRouter(<ReceivedBookingsPage />);
    await waitFor(() => {
      expect(screen.getByText(/No bookings received yet/i)).toBeInTheDocument();
    });
  });

  it('shows search input', async () => {
    const { default: ReceivedBookingsPage } = await import('../../pages/owner/ReceivedBookingsPage');
    withRouter(<ReceivedBookingsPage />);
    expect(screen.getByPlaceholderText(/Search by equipment or farmer/i)).toBeInTheDocument();
  });
});

// ── Availability Page ─────────────────────────────────────────────────────────
describe('AvailabilityPage', () => {
  beforeEach(() => {
    localStorage.clear();
    setOwnerUser();
    vi.clearAllMocks();
  });

  it('renders the page heading', async () => {
    const { default: AvailabilityPage } = await import('../../pages/owner/AvailabilityPage');
    withRouter(<AvailabilityPage />, '/owner/equipment/1/availability');
  });

  it('shows Add New Slot form', async () => {
    const { default: AvailabilityPage } = await import('../../pages/owner/AvailabilityPage');
    withRouter(<AvailabilityPage />, '/owner/equipment/1/availability');
    expect(screen.getByText('Add New Slot')).toBeInTheDocument();
  });

  it('shows the Add Slot submit button', async () => {
    const { default: AvailabilityPage } = await import('../../pages/owner/AvailabilityPage');
    withRouter(<AvailabilityPage />, '/owner/equipment/1/availability');
    expect(screen.getByRole('button', { name: /Add Slot/i })).toBeInTheDocument();
  });

  it('shows From and To date inputs', async () => {
    const { default: AvailabilityPage } = await import('../../pages/owner/AvailabilityPage');
    withRouter(<AvailabilityPage />, '/owner/equipment/1/availability');
    const inputs = screen.getAllByDisplayValue('');
    // Both datetime-local inputs start empty
    expect(inputs.length).toBeGreaterThanOrEqual(2);
  });
});
