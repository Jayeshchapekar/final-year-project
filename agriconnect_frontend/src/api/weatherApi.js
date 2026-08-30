import axiosClient from './axiosClient';

export const weatherApi = {
  /**
   * Fetch current weather metrics by city or GPS coordinates
   * @param {{ city?: string, lat?: number, lon?: number }} [params]
   */
  getCurrentWeather: (params) =>
    axiosClient.get('/api/v1/weather/current', { params }),

  /**
   * Fetch 5-day daily agricultural weather forecast
   * @param {{ city?: string, lat?: number, lon?: number }} [params]
   */
  getForecast: (params) =>
    axiosClient.get('/api/v1/weather/forecast', { params }),

  /**
   * Fetch automated smart crop advisories based on current & forecast weather
   * @param {{ city?: string, lat?: number, lon?: number }} [params]
   */
  getCropAdvisories: (params) =>
    axiosClient.get('/api/v1/weather/advisory', { params }),

  /**
   * Assess suitability score (0-100) and recommendations for growing a specific crop
   * @param {string} cropName - wheat, rice, cotton, sugarcane, soybean, tomato
   * @param {{ city?: string, lat?: number, lon?: number }} [params]
   */
  getCropSuitability: (cropName, params) =>
    axiosClient.get(`/api/v1/weather/crops/${cropName}/suitability`, { params }),
};
