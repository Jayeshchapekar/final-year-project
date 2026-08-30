import axiosClient from './axiosClient';

export const chatApi = {
  /**
   * Start or get an existing direct 1-on-1 conversation
   * @param {{ target_user_id: string, initial_message?: string }} data
   */
  startDirectConversation: (data) =>
    axiosClient.post('/api/v1/chat/direct', data),

  /**
   * List all conversations for the authenticated user
   * @param {{ skip?: number, limit?: number }} [params]
   */
  getConversations: (params) =>
    axiosClient.get('/api/v1/chat/conversations', { params }),

  /**
   * Get message history for a conversation
   * @param {number} conversationId
   * @param {{ skip?: number, limit?: number }} [params]
   */
  getMessages: (conversationId, params) =>
    axiosClient.get(`/api/v1/chat/conversations/${conversationId}/messages`, { params }),

  /**
   * Send a message via REST endpoint
   * @param {number} conversationId
   * @param {{ message_text: string, message_type?: string, reply_to_message_id?: number }} data
   */
  sendMessage: (conversationId, data) =>
    axiosClient.post(`/api/v1/chat/conversations/${conversationId}/messages`, data),

  /**
   * Mark all unread messages as read in conversation
   * @param {number} conversationId
   * @param {number} [lastReadMessageId]
   */
  markAsRead: (conversationId, lastReadMessageId) =>
    axiosClient.post(
      `/api/v1/chat/conversations/${conversationId}/read`,
      null,
      { params: lastReadMessageId ? { last_read_message_id: lastReadMessageId } : {} }
    ),
};
