import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import React from 'react';
import { reviewsApi } from '../../api/reviewsApi';
import RatingSummaryCard from '../../components/reviews/RatingSummaryCard';
import WriteReviewModal from '../../components/reviews/WriteReviewModal';
import ReviewList from '../../components/reviews/ReviewList';
import NotificationsDrawer from '../../components/common/NotificationsDrawer';

// Mock axiosClient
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

// Mock reviewsApi
vi.mock('../../api/reviewsApi', () => ({
  reviewsApi: {
    getRatingSummary: vi.fn(),
    getReviews: vi.fn(),
    submitReview: vi.fn(),
    markHelpful: vi.fn(),
    submitReply: vi.fn(),
    getNotifications: vi.fn(),
    markNotificationRead: vi.fn(),
    markAllNotificationsRead: vi.fn(),
  },
}));

function withRouter(ui) {
  return render(
    <MemoryRouter>
      <Routes>
        <Route path="*" element={ui} />
      </Routes>
    </MemoryRouter>
  );
}

// ── 1. reviewsApi Unit Tests ──────────────────────────────────────────────────
describe('reviewsApi — methods & endpoint paths', () => {
  let axiosClient;

  beforeEach(async () => {
    const mod = await import('../../api/axiosClient');
    axiosClient = mod.default;
    vi.clearAllMocks();
    axiosClient.get.mockResolvedValue({});
    axiosClient.post.mockResolvedValue({});
  });

  it('exports all expected Reviews & Notifications API methods', () => {
    expect(typeof reviewsApi.getRatingSummary).toBe('function');
    expect(typeof reviewsApi.getReviews).toBe('function');
    expect(typeof reviewsApi.submitReview).toBe('function');
    expect(typeof reviewsApi.markHelpful).toBe('function');
    expect(typeof reviewsApi.submitReply).toBe('function');
    expect(typeof reviewsApi.getNotifications).toBe('function');
    expect(typeof reviewsApi.markNotificationRead).toBe('function');
    expect(typeof reviewsApi.markAllNotificationsRead).toBe('function');
  });

  it('getRatingSummary calls /api/v1/reviews/summary with query params', async () => {
    const realApi = (await vi.importActual('../../api/reviewsApi')).reviewsApi;
    await realApi.getRatingSummary('EQUIPMENT', 42);
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/reviews/summary', {
      params: { review_type: 'EQUIPMENT', reference_id: 42 },
    });
  });

  it('getReviews calls /api/v1/reviews with query params', async () => {
    const realApi = (await vi.importActual('../../api/reviewsApi')).reviewsApi;
    await realApi.getReviews('PRODUCT', 10);
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/reviews', {
      params: { review_type: 'PRODUCT', reference_id: 10 },
    });
  });

  it('submitReview posts to /api/v1/reviews', async () => {
    const realApi = (await vi.importActual('../../api/reviewsApi')).reviewsApi;
    const body = { review_type: 'EQUIPMENT', reference_id: 42, rating: 5, review_text: 'Great tractor' };
    await realApi.submitReview(body);
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/reviews', body);
  });

  it('markHelpful posts to /api/v1/reviews/{id}/helpful', async () => {
    const realApi = (await vi.importActual('../../api/reviewsApi')).reviewsApi;
    await realApi.markHelpful(15);
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/reviews/15/helpful');
  });

  it('submitReply posts to /api/v1/reviews/{id}/reply', async () => {
    const realApi = (await vi.importActual('../../api/reviewsApi')).reviewsApi;
    const body = { reply_text: 'Thank you for renting with us!' };
    await realApi.submitReply(15, body);
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/reviews/15/reply', body);
  });

  it('getNotifications calls /api/v1/notifications', async () => {
    const realApi = (await vi.importActual('../../api/reviewsApi')).reviewsApi;
    await realApi.getNotifications({ limit: 20 });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/notifications', {
      params: { limit: 20 },
    });
  });

  it('markNotificationRead posts to /api/v1/notifications/{id}/read', async () => {
    const realApi = (await vi.importActual('../../api/reviewsApi')).reviewsApi;
    await realApi.markNotificationRead(7);
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/notifications/7/read');
  });

  it('markAllNotificationsRead posts to /api/v1/notifications/read-all', async () => {
    const realApi = (await vi.importActual('../../api/reviewsApi')).reviewsApi;
    await realApi.markAllNotificationsRead();
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/notifications/read-all');
  });
});

// ── 2. RatingSummaryCard Component Tests ─────────────────────────────────────
describe('RatingSummaryCard Component', () => {
  const mockSummary = {
    average_rating: 4.8,
    total_reviews: 25,
    verified_reviews_count: 20,
    star_distribution: {
      '5_star': 20,
      '4_star': 3,
      '3_star': 1,
      '2_star': 1,
      '1_star': 0,
    },
  };

  it('renders average rating and total review counts correctly', () => {
    render(<RatingSummaryCard summary={mockSummary} />);
    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText(/Based on/i)).toBeInTheDocument();
    expect(screen.getByText(/20 Verified Transactions/i)).toBeInTheDocument();
  });

  it('triggers onWriteReview callback when Write a Review button is clicked', () => {
    const onWrite = vi.fn();
    render(<RatingSummaryCard summary={mockSummary} onWriteReview={onWrite} />);
    const btn = screen.getByRole('button', { name: /Write a Review/i });
    fireEvent.click(btn);
    expect(onWrite).toHaveBeenCalledTimes(1);
  });
});

// ── 3. WriteReviewModal Component Tests ──────────────────────────────────────
describe('WriteReviewModal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    reviewsApi.submitReview.mockResolvedValue({ review_id: 101 });
  });

  it('renders modal form elements when open', () => {
    render(
      <WriteReviewModal
        isOpen={true}
        onClose={vi.fn()}
        reviewType="EQUIPMENT"
        referenceId="42"
        itemName="Mahindra 575 DI Tractor"
      />
    );
    expect(screen.getByText(/Write a Review/i)).toBeInTheDocument();
    expect(screen.getByText(/Mahindra 575 DI Tractor/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Excellent tractor performance/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Post Review/i })).toBeInTheDocument();
  });

  it('submits review and triggers onReviewSubmitted', async () => {
    const onSubmitted = vi.fn();
    render(
      <WriteReviewModal
        isOpen={true}
        onClose={vi.fn()}
        reviewType="EQUIPMENT"
        referenceId="42"
        itemName="Mahindra 575 DI Tractor"
        onReviewSubmitted={onSubmitted}
      />
    );

    const titleInput = screen.getByPlaceholderText(/Excellent tractor performance/i);
    fireEvent.change(titleInput, { target: { value: 'Smooth plowing power' } });

    const descInput = screen.getByPlaceholderText(/Share how the equipment/i);
    fireEvent.change(descInput, { target: { value: 'Used it for 5 acres of rotavation. Excellent!' } });

    const submitBtn = screen.getByRole('button', { name: /Post Review/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(reviewsApi.submitReview).toHaveBeenCalledWith({
        review_type: 'EQUIPMENT',
        reference_id: 42,
        rating: 5,
        review_title: 'Smooth plowing power',
        review_text: 'Used it for 5 acres of rotavation. Excellent!',
        is_anonymous: false,
      });
      expect(onSubmitted).toHaveBeenCalled();
    });
  });
});

// ── 4. ReviewList Component Tests ────────────────────────────────────────────
describe('ReviewList Component', () => {
  const mockReviews = [
    {
      review_id: 1,
      reviewer_id: 'usr-1',
      review_type: 'EQUIPMENT',
      reference_id: 42,
      rating: 5,
      review_title: 'Top notch rotavator',
      review_text: 'The blades were sharp and the engine ran smoothly throughout the day.',
      helpful_count: 4,
      is_verified: true,
      is_anonymous: false,
      created_at: '2026-08-15T09:30:00Z',
      reviewer: { first_name: 'Anil', last_name: 'Shinde' },
      replies: [
        {
          reply_id: 11,
          review_id: 1,
          replied_by: 'owner-1',
          reply_text: 'Thank you Anil ji! Looking forward to serving your farm next season.',
          created_at: '2026-08-15T12:00:00Z',
        },
      ],
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    reviewsApi.markHelpful.mockResolvedValue({ review_id: 1, helpful_count: 5 });
    reviewsApi.submitReply.mockResolvedValue({ reply_id: 12 });
  });

  it('renders review item, verification badge, and official replies', () => {
    render(<ReviewList reviews={mockReviews} />);
    expect(screen.getByText(/Anil Shinde/i)).toBeInTheDocument();
    expect(screen.getByText(/Top notch rotavator/i)).toBeInTheDocument();
    expect(screen.getByText(/Verified Transaction/i)).toBeInTheDocument();
    expect(screen.getByText(/Official Response from Seller \/ Owner/i)).toBeInTheDocument();
    expect(screen.getByText(/Thank you Anil ji!/i)).toBeInTheDocument();
  });

  it('calls markHelpful when Helpful button is clicked', async () => {
    const onRefresh = vi.fn();
    render(<ReviewList reviews={mockReviews} onRefresh={onRefresh} />);
    const helpfulBtn = screen.getByRole('button', { name: /Helpful/i });
    fireEvent.click(helpfulBtn);

    await waitFor(() => {
      expect(reviewsApi.markHelpful).toHaveBeenCalledWith(1);
    });
  });
});

// ── 5. NotificationsDrawer Component Tests ───────────────────────────────────
describe('NotificationsDrawer Component', () => {
  const mockNotifications = {
    total: 2,
    unread_count: 2,
    items: [
      {
        notification_id: 101,
        user_id: 'usr-1',
        reference_type: 'BOOKING',
        reference_id: 55,
        notification_type: 'BOOKING_CONFIRMED',
        priority: 'HIGH',
        title: 'Booking Confirmed by Owner',
        message: 'Owner Ramesh Patil has approved your John Deere Tractor rental for Aug 22.',
        action_url: '/my-bookings',
        is_read: false,
        created_at: '2026-08-20T10:00:00Z',
      },
      {
        notification_id: 102,
        user_id: 'usr-1',
        reference_type: 'ORDER',
        reference_id: 88,
        notification_type: 'ORDER_DISPATCHED',
        priority: 'MEDIUM',
        title: 'Order Dispatched',
        message: 'Your order of Organic NPK Fertilizer is out for delivery.',
        action_url: '/marketplace/my-orders',
        is_read: false,
        created_at: '2026-08-20T11:00:00Z',
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    reviewsApi.getNotifications.mockResolvedValue(mockNotifications);
    reviewsApi.markAllNotificationsRead.mockResolvedValue({ success: true });
    reviewsApi.markNotificationRead.mockResolvedValue({ is_read: true });
  });

  it('renders bell button with unread count badge', async () => {
    withRouter(<NotificationsDrawer />);
    await waitFor(() => {
      expect(screen.getByText('2')).toBeInTheDocument();
    });
  });

  it('opens drawer and displays notification messages when bell is clicked', async () => {
    withRouter(<NotificationsDrawer />);
    const bellBtn = screen.getByRole('button', { name: /Open notifications/i });
    fireEvent.click(bellBtn);

    await waitFor(() => {
      expect(screen.getByText(/Booking Confirmed by Owner/i)).toBeInTheDocument();
      expect(screen.getByText(/Order Dispatched/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Mark all read/i })).toBeInTheDocument();
    });
  });

  it('triggers markAllNotificationsRead when Mark all read is clicked', async () => {
    withRouter(<NotificationsDrawer />);
    const bellBtn = screen.getByRole('button', { name: /Open notifications/i });
    fireEvent.click(bellBtn);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Mark all read/i })).toBeInTheDocument();
    });

    const markAllBtn = screen.getByRole('button', { name: /Mark all read/i });
    fireEvent.click(markAllBtn);

    await waitFor(() => {
      expect(reviewsApi.markAllNotificationsRead).toHaveBeenCalledTimes(1);
    });
  });
});
