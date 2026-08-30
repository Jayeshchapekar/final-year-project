import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import React from 'react';
import { cropCalendarApi } from '../../api/cropCalendarApi';
import { useAuthStore } from '../../context/useAuthStore';
import CropCalendarPage from '../../pages/advisory/CropCalendarPage';

// Mock axiosClient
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

// Mock cropCalendarApi
vi.mock('../../api/cropCalendarApi', () => ({
  cropCalendarApi: {
    getTemplates: vi.fn(),
    getSchedules: vi.fn(),
    createSchedule: vi.fn(),
    getScheduleDetail: vi.fn(),
    updateSchedule: vi.fn(),
    deleteSchedule: vi.fn(),
    toggleTask: vi.fn(),
    addCustomTask: vi.fn(),
  },
}));

const MOCK_TEMPLATES = [
  {
    crop_key: 'wheat',
    crop_name: 'Wheat (गेहूं)',
    season: 'Rabi (Winter)',
    duration_days: 120,
    default_varieties: ['HD-2967', 'Sharbati', 'PBW-343'],
    stages: [
      { stage: 'SOWING', start_day: 0, end_day: 7, title: 'Sowing & Seed Treatment' },
      { stage: 'GERMINATION', start_day: 8, end_day: 20, title: 'Crown Root Initiation' },
      { stage: 'VEGETATIVE', start_day: 21, end_day: 60, title: 'Tillering & Jointing' },
      { stage: 'FLOWERING', start_day: 61, end_day: 90, title: 'Booting & Flowering' },
      { stage: 'HARVESTING', start_day: 91, end_day: 120, title: 'Grain Filling & Harvest' },
    ],
    tasks_count: 12,
  },
  {
    crop_key: 'rice',
    crop_name: 'Rice / Paddy (धान)',
    season: 'Kharif (Monsoon)',
    duration_days: 135,
    default_varieties: ['Basmati 1121', 'PR-126'],
    stages: [
      { stage: 'SOWING', start_day: 0, end_day: 25, title: 'Nursery Sowing' },
      { stage: 'GERMINATION', start_day: 26, end_day: 40, title: 'Transplanting' },
      { stage: 'VEGETATIVE', start_day: 41, end_day: 75, title: 'Active Tillering' },
      { stage: 'FLOWERING', start_day: 76, end_day: 105, title: 'Heading' },
      { stage: 'HARVESTING', start_day: 106, end_day: 135, title: 'Harvest' },
    ],
    tasks_count: 8,
  },
];

const MOCK_SCHEDULE_DETAIL = {
  schedule_id: 101,
  user_id: 'usr-1234',
  crop_name: 'Wheat (गेहूं)',
  variety: 'HD-2967',
  sowing_date: '2026-08-01',
  field_area_acres: 3.5,
  stage: 'VEGETATIVE',
  expected_harvest_date: '2026-11-29',
  status: 'ACTIVE',
  total_tasks: 3,
  completed_tasks: 1,
  progress_pct: 33,
  days_since_sowing: 29,
  days_until_harvest: 91,
  stages: [
    { stage: 'SOWING', title: 'Sowing & Seed Treatment', start_day: 0, end_day: 7, is_current: false, is_completed: true },
    { stage: 'GERMINATION', title: 'Crown Root Initiation', start_day: 8, end_day: 20, is_current: false, is_completed: true },
    { stage: 'VEGETATIVE', title: 'Tillering & Jointing', start_day: 21, end_day: 60, is_current: true, is_completed: false },
    { stage: 'FLOWERING', title: 'Booting & Flowering', start_day: 61, end_day: 90, is_current: false, is_completed: false },
    { stage: 'HARVESTING', title: 'Grain Filling & Harvest', start_day: 91, end_day: 120, is_current: false, is_completed: false },
  ],
  tasks: [
    {
      task_id: 1,
      schedule_id: 101,
      day_offset: 0,
      task_title: 'Seed Treatment with Trichoderma',
      task_type: 'GENERAL',
      description: 'Treat seeds with bio-fungicide @ 5g/kg.',
      recommended_product_name: 'Trichoderma Bio-Fungicide',
      dosage_instruction: '5g per kg seed',
      is_completed: true,
      completed_at: '2026-08-01T10:00:00Z',
      due_date: '2026-08-01',
    },
    {
      task_id: 2,
      schedule_id: 101,
      day_offset: 21,
      task_title: 'First Irrigation at CRI Stage',
      task_type: 'IRRIGATION',
      description: 'Crown Root Initiation is critical for wheat.',
      recommended_product_name: null,
      dosage_instruction: 'Field flooding 5 cm',
      is_completed: false,
      completed_at: null,
      due_date: '2026-08-22',
    },
    {
      task_id: 3,
      schedule_id: 101,
      day_offset: 25,
      task_title: 'First Nitrogen Top Dressing',
      task_type: 'FERTILIZER',
      description: 'Apply Urea after first irrigation.',
      recommended_product_name: 'Neem Coated Urea (46% N)',
      dosage_instruction: '45 kg / acre',
      is_completed: false,
      completed_at: null,
      due_date: '2026-08-26',
    },
  ],
};

const MOCK_SCHEDULES = [
  {
    schedule_id: 101,
    user_id: 'usr-1234',
    crop_name: 'Wheat (गेहूं)',
    variety: 'HD-2967',
    sowing_date: '2026-08-01',
    field_area_acres: 3.5,
    stage: 'VEGETATIVE',
    expected_harvest_date: '2026-11-29',
    status: 'ACTIVE',
    total_tasks: 3,
    completed_tasks: 1,
    progress_pct: 33,
    days_since_sowing: 29,
    days_until_harvest: 91,
  },
];

function withRouter(ui, route = '/crop-calendar') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/crop-calendar" element={ui} />
      </Routes>
    </MemoryRouter>
  );
}

// ── 1. API Method Contract Tests ──────────────────────────────────────────────
describe('cropCalendarApi — API Client Methods', () => {
  it('exports all expected crop calendar API methods', async () => {
    const realApi = (await vi.importActual('../../api/cropCalendarApi')).cropCalendarApi;
    expect(typeof realApi.getTemplates).toBe('function');
    expect(typeof realApi.getSchedules).toBe('function');
    expect(typeof realApi.createSchedule).toBe('function');
    expect(typeof realApi.getScheduleDetail).toBe('function');
    expect(typeof realApi.updateSchedule).toBe('function');
    expect(typeof realApi.deleteSchedule).toBe('function');
    expect(typeof realApi.toggleTask).toBe('function');
    expect(typeof realApi.addCustomTask).toBe('function');
  });

  it('getTemplates calls /api/v1/crop-calendar/templates', async () => {
    const axiosClient = (await import('../../api/axiosClient')).default;
    const realApi = (await vi.importActual('../../api/cropCalendarApi')).cropCalendarApi;
    await realApi.getTemplates();
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/crop-calendar/templates');
  });

  it('getSchedules calls /api/v1/crop-calendar/schedules with params', async () => {
    const axiosClient = (await import('../../api/axiosClient')).default;
    const realApi = (await vi.importActual('../../api/cropCalendarApi')).cropCalendarApi;
    await realApi.getSchedules({ status: 'ACTIVE' });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/crop-calendar/schedules', {
      params: { status: 'ACTIVE' },
    });
  });

  it('createSchedule posts to /api/v1/crop-calendar/schedules with payload', async () => {
    const axiosClient = (await import('../../api/axiosClient')).default;
    const realApi = (await vi.importActual('../../api/cropCalendarApi')).cropCalendarApi;
    const payload = { crop_name: 'Wheat', sowing_date: '2026-08-01', field_area_acres: 2.5 };
    await realApi.createSchedule(payload);
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/crop-calendar/schedules', payload);
  });

  it('toggleTask posts to /api/v1/crop-calendar/tasks/{id}/toggle', async () => {
    const axiosClient = (await import('../../api/axiosClient')).default;
    const realApi = (await vi.importActual('../../api/cropCalendarApi')).cropCalendarApi;
    await realApi.toggleTask(42, { is_completed: true });
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/crop-calendar/tasks/42/toggle', {
      is_completed: true,
    });
  });
});

// ── 2. CropCalendarPage Component Tests ───────────────────────────────────────
describe('CropCalendarPage — Component Rendering & Interactions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: { id: 'usr-1234', first_name: 'Harish', roles: [{ role_code: 'FARMER' }] },
      token: 'test-token',
      isAuthenticated: true,
      isLoading: false,
    });
    cropCalendarApi.getTemplates.mockResolvedValue(MOCK_TEMPLATES);
    cropCalendarApi.getSchedules.mockResolvedValue(MOCK_SCHEDULES);
    cropCalendarApi.getScheduleDetail.mockResolvedValue(MOCK_SCHEDULE_DETAIL);
    cropCalendarApi.toggleTask.mockResolvedValue({ is_completed: true });
    cropCalendarApi.createSchedule.mockResolvedValue(MOCK_SCHEDULE_DETAIL);
    cropCalendarApi.addCustomTask.mockResolvedValue({ task_id: 99, task_title: 'Soil test' });
    cropCalendarApi.deleteSchedule.mockResolvedValue({ status: 'deleted' });
  });

  it('renders Hero Banner and key metrics correctly', async () => {
    withRouter(<CropCalendarPage />);

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /New Crop Schedule/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/Tracked Area/i)).toBeInTheDocument();
      expect(screen.getByText(/Milestones Done/i)).toBeInTheDocument();
    });
  });

  it('displays active crop details, phenology stages, and task timeline', async () => {
    withRouter(<CropCalendarPage />);

    await waitFor(() => {
      expect(screen.getAllByText(/Wheat \(गेहूं\)/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/HD-2967/i)).toBeInTheDocument();
      expect(screen.getByText(/3.5 Acres/i)).toBeInTheDocument();
      expect(screen.getByText(/Biological Crop Stages & Phenology/i)).toBeInTheDocument();
      expect(screen.getByText(/Seed Treatment with Trichoderma/i)).toBeInTheDocument();
      expect(screen.getByText(/First Irrigation at CRI Stage/i)).toBeInTheDocument();
      expect(screen.getByText(/First Nitrogen Top Dressing/i)).toBeInTheDocument();
    });
  });

  it('filters tasks by type when filter chips are clicked', async () => {
    withRouter(<CropCalendarPage />);

    await waitFor(() => {
      expect(screen.getByText(/First Irrigation at CRI Stage/i)).toBeInTheDocument();
    });

    const irrigationFilter = screen.getByRole('button', { name: /💧 Irrigation/i });
    fireEvent.click(irrigationFilter);

    expect(screen.getByText(/First Irrigation at CRI Stage/i)).toBeInTheDocument();
    expect(screen.queryByText(/First Nitrogen Top Dressing/i)).not.toBeInTheDocument();
  });

  it('toggles task completion and calls toggleTask API', async () => {
    withRouter(<CropCalendarPage />);

    await waitFor(() => {
      expect(screen.getByText(/First Irrigation at CRI Stage/i)).toBeInTheDocument();
    });

    const checkboxes = screen.getAllByTitle(/Mark Completed|Mark Pending/i);
    fireEvent.click(checkboxes[1]); // Second task is pending

    await waitFor(() => {
      expect(cropCalendarApi.toggleTask).toHaveBeenCalledWith(2, { is_completed: true });
    });
  });

  it('opens New Crop Schedule modal and submits new schedule', async () => {
    withRouter(<CropCalendarPage />);

    const newBtn = screen.getByRole('button', { name: /New Crop Schedule/i });
    fireEvent.click(newBtn);

    await waitFor(() => {
      expect(screen.getByText(/Start New Crop Calendar/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Generate Crop Plan/i })).toBeInTheDocument();
    });

    const submitBtn = screen.getByRole('button', { name: /Generate Crop Plan/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(cropCalendarApi.createSchedule).toHaveBeenCalled();
    });
  });

  it('opens Add Custom Farm Task modal and creates task', async () => {
    withRouter(<CropCalendarPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Add Farm Task/i })).toBeInTheDocument();
    });

    const addTaskBtn = screen.getByRole('button', { name: /Add Farm Task/i });
    fireEvent.click(addTaskBtn);

    await waitFor(() => {
      expect(screen.getByText(/Add Custom Farm Activity/i)).toBeInTheDocument();
    });

    const titleInput = screen.getByPlaceholderText(/e.g. Soil testing sample collection/i);
    fireEvent.change(titleInput, { target: { value: 'Soil Nitrogen Test' } });

    const submitBtn = screen.getByRole('button', { name: /Add Activity/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(cropCalendarApi.addCustomTask).toHaveBeenCalledWith(101, expect.objectContaining({
        task_title: 'Soil Nitrogen Test',
      }));
    });
  });
});
