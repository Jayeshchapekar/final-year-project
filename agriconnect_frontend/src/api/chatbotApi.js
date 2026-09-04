import axiosClient from './axiosClient';

export const chatbotApi = {
  /**
   * Send a query to the ML Intent Chatbot
   * @param {string} message - User message in English / Hindi / Hinglish
   * @param {string} [userId] - Optional user identifier / session ID
   */
  sendMessage: (message, userId) =>
    axiosClient.post('/api/v1/chatbot/chat', { message, user_id: userId }),

  /**
   * Reset the current user's slot filling session
   * @param {string} userId
   */
  resetSession: (userId) =>
    axiosClient.post('/api/v1/chatbot/reset', { user_id: userId }),

  /**
   * Fetch quick-reply intent suggestion chips
   */
  getSuggestions: () =>
    axiosClient.get('/api/v1/chatbot/suggestions'),
};

export default chatbotApi;
