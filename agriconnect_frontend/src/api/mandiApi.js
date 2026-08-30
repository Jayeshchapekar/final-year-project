import axiosClient from './axiosClient';

export const mandiApi = {
  /**
   * Get supported agricultural commodities and states for APMC Mandi tracking
   */
  getCommodities: () =>
    axiosClient.get('/api/v1/mandi/commodities'),

  /**
   * Fetch daily live APMC Mandi commodity rates from Agmarknet API
   * @param {{ commodity?: string, state?: string }} [params]
   */
  getLivePrices: (params) =>
    axiosClient.get('/api/v1/mandi/prices', { params }),

  /**
   * Compute APMC Mandi Price Arbitrage and rank Mandis by Net Profit
   * @param {{
   *   commodity: string,
   *   quantity_quintals: number,
   *   district?: string,
   *   state?: string,
   *   user_latitude?: number,
   *   user_longitude?: number,
   *   max_radius_km?: number,
   *   transport_cost_per_km?: number,
   *   mandi_cess_percent?: number
   * }} data
   */
  computeArbitrage: (data) =>
    axiosClient.post('/api/v1/mandi/arbitrage', data),
};
