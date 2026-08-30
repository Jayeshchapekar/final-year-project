import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import React from 'react';
import { cropDoctorApi } from '../../api/cropDoctorApi';
import CropDoctorPage from '../../pages/advisory/CropDoctorPage';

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

// Mock cropDoctorApi
vi.mock('../../api/cropDoctorApi', () => ({
  cropDoctorApi: {
    diagnoseLeaf: vi.fn(),
    diagnoseLeafFile: vi.fn(),
    getHistory: vi.fn(),
    getDiseases: vi.fn(),
    getDiseaseDetail: vi.fn(),
  },
}));

const MOCK_DIAGNOSIS = {
  diagnosis_id: 1,
  crop_name: 'Tomato',
  disease_name: 'Early Blight (अगेती झुलसा)',
  scientific_name: 'Alternaria solani',
  pathogen_type: 'Fungal',
  confidence: 95.4,
  severity: 'MEDIUM',
  symptoms: 'Concentric dark brown rings on older lower leaves with yellow halo.',
  organic_remedy: 'Spray Neem Oil (3000 ppm) @ 5ml/L water.',
  chemical_remedy: 'Spray Mancozeb 75% WP @ 2.5 g/L.',
  preventive_measures: 'Avoid overhead sprinkler splash.',
  image_url: 'https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=600',
  recommended_products: [
    {
      product_id: 101,
      product_name: 'Mancozeb 75% WP (Indofil M-45)',
      brand: 'Indofil',
      price: 380,
      unit: '500g',
      category: 'Fungicide',
      image_url: 'https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=400',
    },
  ],
};

const MOCK_CATALOG = {
  total: 2,
  crops: [
    { code: 'tomato', name: 'Tomato (टमाटर)', icon: '🍅' },
    { code: 'cotton', name: 'Cotton (कपास)', icon: '☁️' },
  ],
  diseases: [
    {
      id: 'tomato_early_blight',
      crop: 'tomato',
      crop_name: 'Tomato',
      disease_name: 'Early Blight (अगेती झुलसा)',
      scientific_name: 'Alternaria solani',
      pathogen_type: 'Fungal',
      severity: 'MEDIUM',
      symptoms: 'Concentric dark brown rings on older leaves.',
      organic_remedy: 'Spray Neem Oil @ 5ml/L.',
      chemical_remedy: 'Spray Mancozeb 75% WP @ 2.5g/L.',
      preventive_measures: 'Crop rotation.',
      recommended_products: [],
    },
    {
      id: 'cotton_pink_bollworm',
      crop: 'cotton',
      crop_name: 'Cotton',
      disease_name: 'Pink Bollworm (गुलाबी सुंडी)',
      scientific_name: 'Pectinophora gossypiella',
      pathogen_type: 'Pest',
      severity: 'CRITICAL',
      symptoms: 'Rosetted flower buds and twisted bloom.',
      organic_remedy: 'Install Pheromone Traps.',
      chemical_remedy: 'Spray Coragen @ 0.3ml/L.',
      preventive_measures: 'Crop residue shredding.',
      recommended_products: [],
    },
  ],
};

function renderCropDoctor() {
  return render(
    <MemoryRouter initialEntries={['/crop-doctor']}>
      <Routes>
        <Route path="/crop-doctor" element={<CropDoctorPage />} />
      </Routes>
    </MemoryRouter>
  );
}

// ── 1. cropDoctorApi Unit Tests ──────────────────────────────────────────────
describe('cropDoctorApi — endpoint methods', () => {
  let axiosClient;

  beforeEach(async () => {
    const mod = await import('../../api/axiosClient');
    axiosClient = mod.default;
    vi.clearAllMocks();
    axiosClient.get.mockResolvedValue({});
    axiosClient.post.mockResolvedValue({});
  });

  it('exports all expected API methods', () => {
    expect(typeof cropDoctorApi.diagnoseLeaf).toBe('function');
    expect(typeof cropDoctorApi.diagnoseLeafFile).toBe('function');
    expect(typeof cropDoctorApi.getHistory).toBe('function');
    expect(typeof cropDoctorApi.getDiseases).toBe('function');
    expect(typeof cropDoctorApi.getDiseaseDetail).toBe('function');
  });

  it('diagnoseLeaf calls /api/v1/crop-doctor/diagnose with payload', async () => {
    const realApi = (await vi.importActual('../../api/cropDoctorApi')).cropDoctorApi;
    await realApi.diagnoseLeaf({ crop_name: 'tomato', symptoms_text: 'spots' });
    expect(axiosClient.post).toHaveBeenCalledWith('/api/v1/crop-doctor/diagnose', {
      crop_name: 'tomato',
      symptoms_text: 'spots',
    });
  });

  it('getDiseases calls /api/v1/crop-doctor/diseases with query params', async () => {
    const realApi = (await vi.importActual('../../api/cropDoctorApi')).cropDoctorApi;
    await realApi.getDiseases({ crop: 'cotton', search: 'bollworm' });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/crop-doctor/diseases', {
      params: { crop: 'cotton', search: 'bollworm' },
    });
  });
});

// ── 2. CropDoctorPage Component Tests ────────────────────────────────────────
describe('CropDoctorPage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cropDoctorApi.diagnoseLeaf.mockResolvedValue(MOCK_DIAGNOSIS);
    cropDoctorApi.getDiseases.mockResolvedValue(MOCK_CATALOG);
    cropDoctorApi.getHistory.mockResolvedValue({ total: 1, items: [] });
  });

  it('renders Hero Banner and key metrics correctly', async () => {
    renderCropDoctor();

    expect(screen.getByText(/AI Crop Doctor/i)).toBeInTheDocument();
    expect(screen.getByText(/AI Leaf Scanner/i)).toBeInTheDocument();
    expect(screen.getByText(/Disease Encyclopedia/i)).toBeInTheDocument();
    expect(screen.getByText(/95%\+/i)).toBeInTheDocument();
  });

  it('triggers initial diagnosis and renders diagnostic result card', async () => {
    renderCropDoctor();

    await waitFor(() => {
      expect(screen.getAllByText(/Early Blight/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/Alternaria solani/i)).toBeInTheDocument();
      expect(screen.getByText(/95.4% Confidence/i)).toBeInTheDocument();
      expect(screen.getByText(/Moderate Risk/i)).toBeInTheDocument();
    });
  });

  it('switches between Organic, Chemical, and Agronomy prevention tabs', async () => {
    renderCropDoctor();

    await waitFor(() => {
      expect(screen.getAllByText(/Early Blight/i).length).toBeGreaterThan(0);
    });

    // Default Organic remedy is visible
    expect(screen.getByText(/Eco-Friendly Biological Treatment Plan/i)).toBeInTheDocument();
    expect(screen.getByText(/Spray Neem Oil/i)).toBeInTheDocument();

    // Click Chemical Tab
    const chemicalTabBtn = screen.getByRole('button', { name: /Chemical Control/i });
    fireEvent.click(chemicalTabBtn);

    expect(screen.getByText(/Precision Chemical Spray Prescription/i)).toBeInTheDocument();
    expect(screen.getByText(/Spray Mancozeb/i)).toBeInTheDocument();

    // Click Agronomy Tab
    const agronomyTabBtn = screen.getByRole('button', { name: /Agronomy Prevention/i });
    fireEvent.click(agronomyTabBtn);

    expect(screen.getByText(/Long-Term Cultural & Field Prevention Practices/i)).toBeInTheDocument();
  });

  it('renders recommended treatments with add-to-cart button', async () => {
    renderCropDoctor();

    await waitFor(() => {
      expect(screen.getByText(/Mancozeb 75% WP/i)).toBeInTheDocument();
      expect(screen.getByText(/₹380/i)).toBeInTheDocument();
    });
  });

  it('switches to Disease Encyclopedia tab and renders catalog items', async () => {
    renderCropDoctor();

    const encyclopediaTab = screen.getByRole('button', { name: /Disease Encyclopedia/i });
    fireEvent.click(encyclopediaTab);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Search diseases/i)).toBeInTheDocument();
      expect(screen.getByText(/Pink Bollworm/i)).toBeInTheDocument();
    });
  });

  it('allows clicking quick sample leaf preset to re-run diagnosis', async () => {
    renderCropDoctor();

    await waitFor(() => {
      expect(screen.getAllByText(/Early Blight/i).length).toBeGreaterThan(0);
    });

    const cottonPreset = screen.getByText(/Cotton Pink Bollworm/i);
    fireEvent.click(cottonPreset);

    expect(cropDoctorApi.diagnoseLeaf).toHaveBeenCalledWith(
      expect.objectContaining({ crop_name: 'cotton' })
    );
  });
});
