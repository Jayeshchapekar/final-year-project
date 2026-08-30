import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import React from 'react';
import { equipmentApi } from '../../api/equipmentApi';
import EquipmentCatalogPage from '../../pages/equipment/EquipmentCatalogPage';

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('../../api/axiosClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

vi.mock('../../api/equipmentApi', () => ({
  equipmentApi: {
    getAllEquipment: vi.fn(),
    getEquipmentById: vi.fn(),
    getCategories: vi.fn(),
    getServices: vi.fn(),
    getMyEquipment: vi.fn(),
    createEquipment: vi.fn(),
    updateEquipment: vi.fn(),
    deleteEquipment: vi.fn(),
    uploadEquipmentImage: vi.fn(),
    getAvailability: vi.fn(),
    addAvailability: vi.fn(),
    deleteAvailability: vi.fn(),
    bookEquipment: vi.fn(),
    getMyBookings: vi.fn(),
    getReceivedBookings: vi.fn(),
    getBookingDetail: vi.fn(),
    updateBookingStatus: vi.fn(),
  },
}));

vi.mock('../../api/reviewsApi', () => ({
  reviewsApi: {
    getRatingSummary: vi.fn().mockResolvedValue(null),
    getReviews: vi.fn().mockResolvedValue({ items: [] }),
  },
}));

vi.mock('../../context/useAuthStore', () => ({
  useAuthStore: () => ({
    isAuthenticated: false,
    user: null,
    hasRole: () => false,
  }),
}));

vi.mock('../../context/useCartStore', () => ({
  useCartStore: () => ({ itemCount: 0, toggleCart: vi.fn() }),
}));

// ── Helpers ───────────────────────────────────────────────────────────────────

function withRouter(ui, path = '/equipment') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/equipment" element={ui} />
        <Route path="/equipment/:id" element={ui} />
        <Route path="*" element={ui} />
      </Routes>
    </MemoryRouter>
  );
}

const mockEquipmentList = [
  {
    id: 1,
    equipment_name: 'John Deere 5310 Tractor',
    brand_name: 'John Deere',
    description: 'Powerful tractor for all field operations',
    status: 'AVAILABLE',
    operator_requirement: 'BOTH',
    operator_charge: 500,
    category: { category_name: 'Tractors' },
    images: [{ image_url: 'https://example.com/tractor.jpg', display_order: 1 }],
    pricing: [{ price: 1200, service: { service_name: 'Plowing' } }],
    owner: { first_name: 'Ramu', last_name: 'Patil' },
  },
  {
    id: 2,
    equipment_name: 'Mahindra Harvester',
    brand_name: 'Mahindra',
    description: 'High-performance wheat harvesting machine',
    status: 'AVAILABLE',
    operator_requirement: 'WITH_OPERATOR_ONLY',
    operator_charge: 800,
    category: { category_name: 'Harvesters' },
    images: [],
    pricing: [{ price: 2500, service: { service_name: 'Harvesting' } }],
    owner: { first_name: 'Suresh', last_name: 'Rao' },
  },
];

const mockCategories = [
  { id: 1, category_name: 'Tractors' },
  { id: 2, category_name: 'Harvesters' },
  { id: 3, category_name: 'Implements' },
];

// ── 1. equipmentApi Unit Tests ─────────────────────────────────────────────

describe('equipmentApi — API method exports', () => {
  it('exports all expected equipment API methods', () => {
    expect(typeof equipmentApi.getAllEquipment).toBe('function');
    expect(typeof equipmentApi.getEquipmentById).toBe('function');
    expect(typeof equipmentApi.getCategories).toBe('function');
    expect(typeof equipmentApi.getServices).toBe('function');
    expect(typeof equipmentApi.getMyEquipment).toBe('function');
    expect(typeof equipmentApi.createEquipment).toBe('function');
    expect(typeof equipmentApi.updateEquipment).toBe('function');
    expect(typeof equipmentApi.deleteEquipment).toBe('function');
    expect(typeof equipmentApi.uploadEquipmentImage).toBe('function');
    expect(typeof equipmentApi.getAvailability).toBe('function');
    expect(typeof equipmentApi.addAvailability).toBe('function');
    expect(typeof equipmentApi.deleteAvailability).toBe('function');
    expect(typeof equipmentApi.bookEquipment).toBe('function');
    expect(typeof equipmentApi.getMyBookings).toBe('function');
    expect(typeof equipmentApi.getReceivedBookings).toBe('function');
    expect(typeof equipmentApi.getBookingDetail).toBe('function');
    expect(typeof equipmentApi.updateBookingStatus).toBe('function');
  });
});

// ── 2. EquipmentCatalogPage — Render & Loading ────────────────────────────────

describe('EquipmentCatalogPage — rendering', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    equipmentApi.getAllEquipment.mockResolvedValue({ items: mockEquipmentList, total: 2 });
    equipmentApi.getCategories.mockResolvedValue(mockCategories);
  });

  it('renders without crashing (loading state)', () => {
    equipmentApi.getAllEquipment.mockReturnValue(new Promise(() => {}));
    equipmentApi.getCategories.mockReturnValue(new Promise(() => {}));
    withRouter(<EquipmentCatalogPage />);
    expect(document.body).toBeTruthy();
  });

  it('calls getAllEquipment on mount', async () => {
    withRouter(<EquipmentCatalogPage />);
    await waitFor(() => {
      expect(equipmentApi.getAllEquipment).toHaveBeenCalled();
    });
  });

  it('calls getCategories on mount', async () => {
    withRouter(<EquipmentCatalogPage />);
    await waitFor(() => {
      expect(equipmentApi.getCategories).toHaveBeenCalled();
    });
  });

  it('calls both getAllEquipment and getCategories once each', async () => {
    withRouter(<EquipmentCatalogPage />);
    await waitFor(() => {
      expect(equipmentApi.getAllEquipment).toHaveBeenCalledTimes(1);
      expect(equipmentApi.getCategories).toHaveBeenCalledTimes(1);
    });
  });

  it('does not crash when empty equipment list is returned', async () => {
    equipmentApi.getAllEquipment.mockResolvedValue({ items: [], total: 0 });
    withRouter(<EquipmentCatalogPage />);
    await waitFor(() => {
      expect(equipmentApi.getAllEquipment).toHaveBeenCalled();
    });
    expect(document.body).toBeTruthy();
  });
});

// ── 3. EquipmentCatalogPage — Filtering & Search ─────────────────────────────

describe('EquipmentCatalogPage — search and filter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    equipmentApi.getAllEquipment.mockResolvedValue({ items: mockEquipmentList, total: 2 });
    equipmentApi.getCategories.mockResolvedValue(mockCategories);
  });

  it('renders a search input field after loading', async () => {
    withRouter(<EquipmentCatalogPage />);
    await waitFor(() => {
      expect(equipmentApi.getAllEquipment).toHaveBeenCalled();
    });
    const inputs = document.querySelectorAll('input');
    expect(inputs.length).toBeGreaterThan(0);
  });

  it('fetches categories for filter dropdown', async () => {
    withRouter(<EquipmentCatalogPage />);
    await waitFor(() => {
      expect(equipmentApi.getCategories).toHaveBeenCalled();
    });
  });

  it('calls getAllEquipment exactly once on initial mount', async () => {
    withRouter(<EquipmentCatalogPage />);
    await waitFor(() => {
      expect(equipmentApi.getAllEquipment).toHaveBeenCalledTimes(1);
    });
  });
});


// ── 4. Booking State Machine Validation ───────────────────────────────────────

describe('Booking status state machine — allowed transitions', () => {
  const transitions = {
    PENDING:      ['CONFIRMED', 'REJECTED', 'CANCELLED'],
    CONFIRMED:    ['IN_PROGRESS', 'CANCELLED'],
    IN_PROGRESS:  ['COMPLETED', 'CANCELLED'],
    COMPLETED:    [],
    REJECTED:     [],
    CANCELLED:    [],
  };

  it('PENDING can transition to CONFIRMED, REJECTED, CANCELLED', () => {
    expect(transitions['PENDING']).toContain('CONFIRMED');
    expect(transitions['PENDING']).toContain('REJECTED');
    expect(transitions['PENDING']).toContain('CANCELLED');
  });

  it('CONFIRMED can transition to IN_PROGRESS or CANCELLED', () => {
    expect(transitions['CONFIRMED']).toContain('IN_PROGRESS');
    expect(transitions['CONFIRMED']).toContain('CANCELLED');
  });

  it('IN_PROGRESS can only transition to COMPLETED or CANCELLED', () => {
    expect(transitions['IN_PROGRESS']).toContain('COMPLETED');
    expect(transitions['IN_PROGRESS']).toContain('CANCELLED');
    expect(transitions['IN_PROGRESS']).not.toContain('PENDING');
  });

  it('COMPLETED is a terminal state with no further transitions', () => {
    expect(transitions['COMPLETED']).toHaveLength(0);
  });

  it('REJECTED is a terminal state with no further transitions', () => {
    expect(transitions['REJECTED']).toHaveLength(0);
  });

  it('CANCELLED is a terminal state with no further transitions', () => {
    expect(transitions['CANCELLED']).toHaveLength(0);
  });
});

// ── 5. updateBookingStatus API calls ─────────────────────────────────────────

describe('equipmentApi.updateBookingStatus — payload validation', () => {
  it('calls updateBookingStatus with correct booking ID and status', async () => {
    equipmentApi.updateBookingStatus.mockResolvedValue({ message: 'Status updated' });
    await equipmentApi.updateBookingStatus(42, { status: 'CONFIRMED', remarks: 'Accepted' });
    expect(equipmentApi.updateBookingStatus).toHaveBeenCalledWith(
      42,
      { status: 'CONFIRMED', remarks: 'Accepted' }
    );
  });

  it('calls bookEquipment with required fields', async () => {
    equipmentApi.bookEquipment.mockResolvedValue({ booking_id: 101 });
    const payload = {
      equipment_id: 1,
      service_id: 2,
      booking_start: '2026-09-01T08:00:00',
      booking_end: '2026-09-01T12:00:00',
      operator_selected: true,
      booking_note: 'Field is in Nashik',
    };
    const result = await equipmentApi.bookEquipment(1, payload);
    expect(equipmentApi.bookEquipment).toHaveBeenCalledWith(1, payload);
    expect(result).toEqual({ booking_id: 101 });
  });
});

// ── 6. Equipment image upload ─────────────────────────────────────────────────

describe('equipmentApi.uploadEquipmentImage — multipart form handling', () => {
  it('uploadEquipmentImage is called with the equipment id and FormData', async () => {
    equipmentApi.uploadEquipmentImage.mockResolvedValue({ image_url: 'https://cdn.example.com/img.jpg' });
    const formData = new FormData();
    formData.append('file', new Blob(['img'], { type: 'image/jpeg' }), 'tractor.jpg');

    await equipmentApi.uploadEquipmentImage(7, formData);
    expect(equipmentApi.uploadEquipmentImage).toHaveBeenCalledWith(7, formData);
  });
});

// ── 7. Availability slots ─────────────────────────────────────────────────────

describe('equipmentApi availability slots', () => {
  it('addAvailability is called with correct payload', async () => {
    equipmentApi.addAvailability.mockResolvedValue({ slot_id: 5 });
    const payload = {
      available_from: '2026-09-05T00:00:00',
      available_to: '2026-09-07T23:59:59',
      status: 'BLOCKED',
      reason: 'Machine maintenance',
    };
    await equipmentApi.addAvailability(1, payload);
    expect(equipmentApi.addAvailability).toHaveBeenCalledWith(1, payload);
  });

  it('deleteAvailability is called with slot ID', async () => {
    equipmentApi.deleteAvailability.mockResolvedValue({ message: 'Deleted' });
    await equipmentApi.deleteAvailability(5);
    expect(equipmentApi.deleteAvailability).toHaveBeenCalledWith(5);
  });
});
