import axiosClient from './axiosClient';

export const cropCalendarApi = {
  /**
   * Fetch all pre-built Indian agricultural crop stage blueprints
   */
  getTemplates: () => axiosClient.get('/api/v1/crop-calendar/templates'),

  /**
   * List farmer's active or completed crop schedules
   * @param {{ status?: 'ACTIVE' | 'COMPLETED' | 'ABANDONED' }} [params]
   */
  getSchedules: (params) => axiosClient.get('/api/v1/crop-calendar/schedules', { params }),

  /**
   * Create a new crop calendar schedule
   * @param {{
   *   crop_name: string,
   *   variety?: string,
   *   sowing_date: string,
   *   field_area_acres: number
   * }} data
   */
  createSchedule: (data) => axiosClient.post('/api/v1/crop-calendar/schedules', data),

  /**
   * Get full details of a crop schedule including task timeline & stage milestones
   * @param {number} scheduleId
   */
  getScheduleDetail: (scheduleId) => axiosClient.get(`/api/v1/crop-calendar/schedules/${scheduleId}`),

  /**
   * Update crop schedule details
   * @param {number} scheduleId
   * @param {{ variety?: string, stage?: string, status?: string }} data
   */
  updateSchedule: (scheduleId, data) => axiosClient.put(`/api/v1/crop-calendar/schedules/${scheduleId}`, data),

  /**
   * Delete a crop schedule
   * @param {number} scheduleId
   */
  deleteSchedule: (scheduleId) => axiosClient.delete(`/api/v1/crop-calendar/schedules/${scheduleId}`),

  /**
   * Toggle task completion status
   * @param {number} taskId
   * @param {{ is_completed: boolean }} data
   */
  toggleTask: (taskId, data) => axiosClient.post(`/api/v1/crop-calendar/tasks/${taskId}/toggle`, data),

  /**
   * Add custom task to an existing crop calendar
   * @param {number} scheduleId
   * @param {{
   *   task_title: string,
   *   task_type: 'IRRIGATION' | 'FERTILIZER' | 'PESTICIDE' | 'WEEDING' | 'HARVESTING' | 'GENERAL',
   *   day_offset: number,
   *   description?: string,
   *   recommended_product_name?: string,
   *   dosage_instruction?: string,
   *   due_date?: string
   * }} data
   */
  addCustomTask: (scheduleId, data) => axiosClient.post(`/api/v1/crop-calendar/schedules/${scheduleId}/tasks`, data),
};
