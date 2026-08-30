import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import React from 'react';
import { weatherApi } from '../../api/weatherApi';
import WeatherPage from '../../pages/weather/WeatherPage';

// Mock axiosClient for weatherApi endpoints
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

// Mock weatherApi for component tests
vi.mock('../../api/weatherApi', () => ({
  weatherApi: {
    getCurrentWeather: vi.fn(),
    getForecast: vi.fn(),
    getCropAdvisories: vi.fn(),
    getCropSuitability: vi.fn(),
  },
}));

function withRouter(ui, route = '/weather') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/weather" element={ui} />
      </Routes>
    </MemoryRouter>
  );
}

// ── 1. weatherApi Unit Tests ──────────────────────────────────────────────────
describe('weatherApi — endpoints and calls', () => {
  let axiosClient;

  beforeEach(async () => {
    const mod = await import('../../api/axiosClient');
    axiosClient = mod.default;
    vi.clearAllMocks();
    axiosClient.get.mockResolvedValue({});
  });

  it('exports all expected API methods', () => {
    expect(typeof weatherApi.getCurrentWeather).toBe('function');
    expect(typeof weatherApi.getForecast).toBe('function');
    expect(typeof weatherApi.getCropAdvisories).toBe('function');
    expect(typeof weatherApi.getCropSuitability).toBe('function');
  });

  it('getCurrentWeather calls /api/v1/weather/current with params', async () => {
    const realApi = (await vi.importActual('../../api/weatherApi')).weatherApi;
    await realApi.getCurrentWeather({ city: 'Pune' });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/weather/current', {
      params: { city: 'Pune' },
    });
  });

  it('getForecast calls /api/v1/weather/forecast with params', async () => {
    const realApi = (await vi.importActual('../../api/weatherApi')).weatherApi;
    await realApi.getForecast({ city: 'Nashik' });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/weather/forecast', {
      params: { city: 'Nashik' },
    });
  });

  it('getCropAdvisories calls /api/v1/weather/advisory with params', async () => {
    const realApi = (await vi.importActual('../../api/weatherApi')).weatherApi;
    await realApi.getCropAdvisories({ city: 'Shirpur' });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/weather/advisory', {
      params: { city: 'Shirpur' },
    });
  });

  it('getCropSuitability calls /api/v1/weather/crops/{crop}/suitability with params', async () => {
    const realApi = (await vi.importActual('../../api/weatherApi')).weatherApi;
    await realApi.getCropSuitability('wheat', { city: 'Shirpur' });
    expect(axiosClient.get).toHaveBeenCalledWith('/api/v1/weather/crops/wheat/suitability', {
      params: { city: 'Shirpur' },
    });
  });
});

// ── 2. WeatherPage Component Tests ────────────────────────────────────────────
describe('WeatherPage — UI & Interaction', () => {
  const mockCurrentWeather = {
    city: 'Shirpur',
    country: 'IN',
    latitude: 21.35,
    longitude: 74.88,
    temperature: 28.5,
    feels_like: 30.3,
    temp_min: 25.0,
    temp_max: 32.7,
    humidity: 70,
    wind_speed: 14.2,
    rain_probability: 25,
    rainfall_1h_mm: 0.0,
    condition: 'Clear',
    description: 'clear sky',
    icon: '01d',
    data_source: 'MOCK_ENGINE',
  };

  const mockForecast = {
    city: 'Shirpur',
    latitude: 21.35,
    longitude: 74.88,
    data_source: 'MOCK_ENGINE',
    forecast_days: [
      {
        date: '2026-08-20',
        temp_day: 29.0,
        temp_min: 25.0,
        temp_max: 32.5,
        humidity: 60,
        wind_speed: 14.0,
        rain_probability: 20,
        condition: 'Clear',
        description: 'sunny sky',
        icon: '01d',
      },
      {
        date: '2026-08-21',
        temp_day: 29.5,
        temp_min: 25.5,
        temp_max: 33.0,
        humidity: 63,
        wind_speed: 15.0,
        rain_probability: 40,
        condition: 'Clouds',
        description: 'few clouds',
        icon: '02d',
      },
    ],
  };

  const mockAdvisories = {
    city: 'Shirpur',
    current_temperature: 28.5,
    current_humidity: 70,
    wind_speed: 14.2,
    rain_probability: 25,
    advisories_count: 2,
    advisories: [
      {
        category: 'SPRAYING',
        severity: 'LOW',
        title: 'Optimal Chemical Spraying Window',
        advice: 'Current gentle wind speeds and low rain probability make conditions ideal for pesticide application.',
        condition_trigger: 'Wind Speed 14.2 km/h < 20 km/h',
      },
      {
        category: 'IRRIGATION',
        severity: 'LOW',
        title: 'Maintain Standard Irrigation Schedule',
        advice: 'Moisture conditions are balanced. Water crops according to crop stage.',
        condition_trigger: 'Rain probability 25%',
      },
    ],
    data_source: 'MOCK_ENGINE',
  };

  const mockSuitability = {
    crop_code: 'wheat',
    crop_name: 'Wheat',
    suitability_level: 'OPTIMAL',
    suitability_score: 90,
    current_temperature: 28.5,
    current_humidity: 70,
    ideal_temp_range: '15.0°C - 22.0°C',
    season: 'Rabi (Winter)',
    recommendations: [
      'Temperature conditions are favorable for vegetative growth.',
      'Ensure soil drainage is maintained to prevent root dampening.',
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    weatherApi.getCurrentWeather.mockResolvedValue(mockCurrentWeather);
    weatherApi.getForecast.mockResolvedValue(mockForecast);
    weatherApi.getCropAdvisories.mockResolvedValue(mockAdvisories);
    weatherApi.getCropSuitability.mockResolvedValue(mockSuitability);
  });

  it('renders page hero with main heading', () => {
    withRouter(<WeatherPage />);
    expect(screen.getByRole('heading', { name: /Weather & Smart Crop Advisory/i })).toBeInTheDocument();
  });

  it('renders all three tab switcher buttons', () => {
    withRouter(<WeatherPage />);
    expect(screen.getByRole('button', { name: /5-Day Agro Forecast/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Smart Crop Advisories/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Crop Suitability AI/i })).toBeInTheDocument();
  });

  it('displays live current weather metrics (temperature, humidity, wind)', async () => {
    withRouter(<WeatherPage />);

    await waitFor(() => {
      expect(screen.getAllByText(/28.5°C/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/70%/i)).toBeInTheDocument();
      expect(screen.getByText(/14.2 km\/h/i)).toBeInTheDocument();
    });
  });

  it('displays 5-day weather forecast cards', async () => {
    withRouter(<WeatherPage />);

    await waitFor(() => {
      expect(screen.getByText(/5-Day Agricultural Weather Outlook/i)).toBeInTheDocument();
      expect(screen.getByText(/2026-08-20/i)).toBeInTheDocument();
      expect(screen.getByText(/29°C/i)).toBeInTheDocument();
    });
  });

  it('switches to Smart Crop Advisories tab and displays advisory items', async () => {
    withRouter(<WeatherPage />);

    const advisoryTab = screen.getByRole('button', { name: /Smart Crop Advisories/i });
    fireEvent.click(advisoryTab);

    await waitFor(() => {
      expect(screen.getByText(/Optimal Chemical Spraying Window/i)).toBeInTheDocument();
      expect(screen.getByText(/Maintain Standard Irrigation Schedule/i)).toBeInTheDocument();
    });
  });

  it('switches to Crop Suitability tab and displays score gauge and recommendations', async () => {
    withRouter(<WeatherPage />);

    const suitabilityTab = screen.getByRole('button', { name: /Crop Suitability AI/i });
    fireEvent.click(suitabilityTab);

    await waitFor(() => {
      expect(screen.getByText(/Suitability Assessment/i)).toBeInTheDocument();
      expect(screen.getByText(/90/i)).toBeInTheDocument();
      expect(screen.getByText(/Temperature conditions are favorable for vegetative growth/i)).toBeInTheDocument();
    });
  });

  it('triggers search when form is submitted', async () => {
    withRouter(<WeatherPage />);

    const searchInput = screen.getByPlaceholderText(/Enter district/i);
    fireEvent.change(searchInput, { target: { value: 'Nashik' } });

    const searchButton = screen.getByRole('button', { name: /^Search$/i });
    fireEvent.click(searchButton);

    await waitFor(() => {
      expect(weatherApi.getCurrentWeather).toHaveBeenCalledWith({ city: 'Nashik' });
    });
  });
});
