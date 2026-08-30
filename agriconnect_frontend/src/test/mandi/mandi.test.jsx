import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import React from 'react';
import { mandiApi } from '../../api/mandiApi';
import MandiPage from '../../pages/mandi/MandiPage';

// Mock axiosClient for mandiApi endpoint tests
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

// Mock mandiApi for component tests
vi.mock('../../api/mandiApi', () => ({
  mandiApi: {
    getCommodities: vi.fn(),
    getLivePrices: vi.fn(),
    computeArbitrage: vi.fn(),
  },
}));

function withRouter(ui, route = '/mandi') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/mandi" element={ui} />
      </Routes>
    </MemoryRouter>
  );
}

// ── 1. mandiApi Unit Tests ───────────────────────────────────────────────────
describe('mandiApi — endpoints and calls', () => {
  let axiosClient;

  beforeEach(async () => {
    const mod = await import('../../api/axiosClient');
    axiosClient = mod.default;
    vi.clearAllMocks();
    axiosClient.get.mockResolvedValue({});
    axiosClient.post.mockResolvedValue({});
  });

  it('exports getCommodities, getLivePrices, and computeArbitrage functions', () => {
    expect(typeof mandiApi.getCommodities).toBe('function');
    expect(typeof mandiApi.getLivePrices).toBe('function');
    expect(typeof mandiApi.computeArbitrage).toBe('function');
  });

  it('getCommodities calls /api/v1/mandi/commodities', async () => {
    const realApi = (await vi.importActual('../../api/mandiApi')).mandiApi;
    await realApi.getCommodities();
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/mandi/commodities');
  });

  it('getLivePrices calls /api/v1/mandi/prices with query params', async () => {
    const realApi = (await vi.importActual('../../api/mandiApi')).mandiApi;
    await realApi.getLivePrices({ commodity: 'Onion', state: 'Maharashtra' });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/mandi/prices', {
      params: { commodity: 'Onion', state: 'Maharashtra' },
    });
  });

  it('computeArbitrage calls /api/v1/mandi/arbitrage with payload', async () => {
    const realApi = (await vi.importActual('../../api/mandiApi')).mandiApi;
    const reqData = { commodity: 'Onion', quantity_quintals: 50, district: 'Pune' };
    await realApi.computeArbitrage(reqData);
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/mandi/arbitrage', reqData);
  });
});

// ── 2. MandiPage Component Tests ──────────────────────────────────────────────
describe('MandiPage — UI & Interaction', () => {
  const mockCommodities = {
    commodities: [
      { name: 'Onion', category: 'Vegetables' },
      { name: 'Wheat', category: 'Cereals' },
      { name: 'Tomato', category: 'Vegetables' },
    ],
    states: ['Maharashtra', 'Madhya Pradesh'],
  };

  const mockArbitrageResult = {
    commodity: 'Onion',
    quantity_quintals: 50,
    user_location_summary: 'District: Pune',
    extra_profit_gain: 14200,
    candidate_mandis_count: 2,
    data_source: 'APMC_DYNAMIC_LOCAL_DATASET',
    best_option: {
      mandi_name: 'Lasalgaon APMC',
      district: 'Nashik',
      state: 'Maharashtra',
      commodity: 'Onion',
      variety: 'Red',
      modal_price_per_quintal: 2850,
      distance_km: 185.4,
      gross_revenue: 142500,
      transport_cost: 6674.4,
      mandi_cess_amount: 1425,
      net_profit: 134400.6,
      profit_margin_percent: 94.3,
      is_recommended: true,
    },
    nearest_option: {
      mandi_name: 'Pune APMC (Gultekdi)',
      district: 'Pune',
      state: 'Maharashtra',
      commodity: 'Onion',
      variety: 'Local',
      modal_price_per_quintal: 2550,
      distance_km: 12.5,
      gross_revenue: 127500,
      transport_cost: 450,
      mandi_cess_amount: 1275,
      net_profit: 125775,
      profit_margin_percent: 98.6,
      is_nearest: true,
    },
    candidate_mandis: [
      {
        mandi_name: 'Lasalgaon APMC',
        district: 'Nashik',
        state: 'Maharashtra',
        commodity: 'Onion',
        variety: 'Red',
        modal_price_per_quintal: 2850,
        distance_km: 185.4,
        gross_revenue: 142500,
        transport_cost: 6674.4,
        net_profit: 134400.6,
        profit_margin_percent: 94.3,
        is_recommended: true,
      },
      {
        mandi_name: 'Pune APMC (Gultekdi)',
        district: 'Pune',
        state: 'Maharashtra',
        commodity: 'Onion',
        variety: 'Local',
        modal_price_per_quintal: 2550,
        distance_km: 12.5,
        gross_revenue: 127500,
        transport_cost: 450,
        net_profit: 125775,
        profit_margin_percent: 98.6,
        is_nearest: true,
      },
    ],
  };

  const mockLivePrices = [
    {
      state: 'Maharashtra',
      district: 'Nashik',
      market: 'Lasalgaon APMC',
      commodity: 'Onion',
      variety: 'Red',
      arrival_date: '2026-08-20',
      min_price: 2400,
      max_price: 3200,
      modal_price: 2850,
    },
    {
      state: 'Maharashtra',
      district: 'Pune',
      market: 'Pune APMC',
      commodity: 'Onion',
      variety: 'Local',
      arrival_date: '2026-08-20',
      min_price: 2100,
      max_price: 2900,
      modal_price: 2550,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    mandiApi.getCommodities.mockResolvedValue(mockCommodities);
    mandiApi.computeArbitrage.mockResolvedValue(mockArbitrageResult);
    mandiApi.getLivePrices.mockResolvedValue(mockLivePrices);
  });

  it('renders page hero with main heading', () => {
    withRouter(<MandiPage />);
    expect(screen.getByRole('heading', { name: /APMC Mandi Price Arbitrage/i })).toBeInTheDocument();
  });

  it('renders both tab switcher buttons', () => {
    withRouter(<MandiPage />);
    expect(screen.getByRole('button', { name: /Profit Arbitrage Calculator/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Live Mandi Rates Explorer/i })).toBeInTheDocument();
  });

  it('displays extra profit gain banner after calculation', async () => {
    withRouter(<MandiPage />);
    await waitFor(() => {
      expect(screen.getByText(/Extra Net Profit/i)).toBeInTheDocument();
    });
  });

  it('displays recommended vs nearest Mandi comparison cards', async () => {
    withRouter(<MandiPage />);
    await waitFor(() => {
      expect(screen.getByText(/Best Net Profit/i)).toBeInTheDocument();
      expect(screen.getByText(/Nearest Market/i)).toBeInTheDocument();
      expect(screen.getAllByText(/Lasalgaon APMC/i).length).toBeGreaterThan(0);
    });
  });

  it('renders ranked candidate mandis table', async () => {
    withRouter(<MandiPage />);
    await waitFor(() => {
      expect(screen.getByText(/Candidate Mandis Ranked by Net Profit/i)).toBeInTheDocument();
    });
  });

  it('switches to Live Mandi Rates tab and displays prices', async () => {
    withRouter(<MandiPage />);

    const ratesTab = screen.getByRole('button', { name: /Live Mandi Rates Explorer/i });
    fireEvent.click(ratesTab);

    await waitFor(() => {
      expect(screen.getAllByText(/Lasalgaon APMC/i).length).toBeGreaterThan(0);
      expect(screen.getByPlaceholderText(/Search market/i)).toBeInTheDocument();
    });
  });
});
