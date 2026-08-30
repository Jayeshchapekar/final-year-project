import axiosClient from './axiosClient';

export const reviewsApi = {
  /**
   * Get aggregated rating summary (avg score, star distribution breakdown)
   * @param {string} reviewType - 'PRODUCT' | 'EQUIPMENT' | 'SELLER' | 'CROP'
   * @param {number} referenceId - ID of item being rated
   */
  getRatingSummary: (reviewType, referenceId) =>
    axiosClient.get('/api/v1/reviews/summary', {
      params: { review_type: reviewType, reference_id: referenceId },
    }),

  /**
   * List reviews for a specific reference
   * @param {string} reviewType - 'PRODUCT' | 'EQUIPMENT' | 'SELLER' | 'CROP'
   * @param {number} referenceId - ID of item being rated
   * @param {{ skip?: number, limit?: number }} [params]
   */
  getReviews: (reviewType, referenceId, params = {}) =>
    axiosClient.get('/api/v1/reviews', {
      params: { review_type: reviewType, reference_id: referenceId, ...params },
    }),

  /**
   * Submit a new rating and review
   * @param {{
   *   review_type: 'PRODUCT' | 'EQUIPMENT' | 'SELLER' | 'CROP',
   *   reference_id: number,
   *   rating: number,
   *   review_title?: string,
   *   review_text?: string,
   *   is_anonymous?: boolean
   * }} data
   */
  submitReview: (data) =>
    axiosClient.post('/api/v1/reviews', data),

  /**
   * Upvote a review as helpful
   * @param {number} reviewId
   */
  markHelpful: (reviewId) =>
    axiosClient.post(`/api/v1/reviews/${reviewId}/helpful`),

  /**
   * Submit official owner/seller reply to a review
   * @param {number} reviewId
   * @param {{ reply_text: string }} data
   */
  submitReply: (reviewId, data) =>
    axiosClient.post(`/api/v1/reviews/${reviewId}/reply`, data),

  /**
   * Get in-app notification feed for logged-in user with unread counter
   * @param {{ skip?: number, limit?: number }} [params]
   */
  getNotifications: (params = {}) =>
    axiosClient.get('/api/v1/notifications', { params }),

  /**
   * Mark a single notification as read
   * @param {number} notificationId
   */
  markNotificationRead: (notificationId) =>
    axiosClient.post(`/api/v1/notifications/${notificationId}/read`),

  /**
   * Bulk mark all unread notifications as read
   */
  markAllNotificationsRead: () =>
    axiosClient.post('/api/v1/notifications/read-all'),
};
