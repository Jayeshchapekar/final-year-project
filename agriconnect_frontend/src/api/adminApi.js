import axiosClient from './axiosClient';

export const adminApi = {
  /**
   * Fetch platform-wide analytics and financial metrics (Admin only)
   */
  getPlatformAnalytics: () =>
    axiosClient.get('/api/v1/admin/analytics'),

  /**
   * List platform users with filters (Admin only)
   * @param {{
   *   search?: string,
   *   role_code?: string,
   *   is_verified?: boolean,
   *   is_active?: boolean,
   *   skip?: number,
   *   limit?: number
   * }} [params]
   */
  getUsers: (params) =>
    axiosClient.get('/api/v1/admin/users', { params }),

  /**
   * Approve or reject a user's KYC verification (Admin only)
   * @param {string} userId - User UUID
   * @param {{ verification_status: 'verified' | 'rejected' }} data
   */
  verifyUser: (userId, data) =>
    axiosClient.post(`/api/v1/admin/users/${userId}/verify`, data),

  /**
   * Activate, deactivate, or ban a user account (Admin only)
   * @param {string} userId - User UUID
   * @param {{ is_active: boolean }} data
   */
  toggleUserActive: (userId, data) =>
    axiosClient.post(`/api/v1/admin/users/${userId}/toggle-active`, data),

  /**
   * Raise a formal dispute against another user
   * @param {{
   *   against_user_id: string,
   *   dispute_type: 'BOOKING' | 'ORDER' | 'PAYMENT' | 'CROP',
   *   reference_id: number,
   *   dispute_title: string,
   *   dispute_description: string,
   *   evidence_url?: string,
   *   priority?: 'LOW' | 'MEDIUM' | 'HIGH'
   * }} data
   */
  createDispute: (data) =>
    axiosClient.post('/api/v1/admin/disputes', data),

  /**
   * List platform disputes
   * @param {{
   *   dispute_status?: string,
   *   priority?: string,
   *   dispute_type?: string,
   *   skip?: number,
   *   limit?: number
   * }} [params]
   */
  getDisputes: (params) =>
    axiosClient.get('/api/v1/admin/disputes', { params }),

  /**
   * Get single dispute detail
   * @param {number} disputeId
   */
  getDisputeById: (disputeId) =>
    axiosClient.get(`/api/v1/admin/disputes/${disputeId}`),

  /**
   * Assign a dispute to an admin handler
   * @param {number} disputeId
   * @param {{ assigned_admin_id?: string }} data
   */
  assignDispute: (disputeId, data = {}) =>
    axiosClient.post(`/api/v1/admin/disputes/${disputeId}/assign`, data),

  /**
   * Resolve a dispute with formal audit resolution
   * @param {number} disputeId
   * @param {{
   *   resolution_type: 'REFUND' | 'NO_ACTION' | 'WARNING' | 'BAN',
   *   resolution: string
   * }} data
   */
  resolveDispute: (disputeId, data) =>
    axiosClient.post(`/api/v1/admin/disputes/${disputeId}/resolve`, data),
};
