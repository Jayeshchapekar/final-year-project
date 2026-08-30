import axiosClient from './axiosClient';

export const equipmentApi = {
  // Public Catalog & Details
  getCategories: () => axiosClient.get('/api/v1/equipment/categories'),
  getServices: () => axiosClient.get('/api/v1/equipment/services'),
  getAllEquipment: (params) => axiosClient.get('/api/v1/equipment', { params }),
  getEquipmentById: (id) => axiosClient.get(`/api/v1/equipment/${id}`),

  // Owner Management
  getMyEquipment: () => axiosClient.get('/api/v1/equipment/my'),
  createEquipment: (data) => axiosClient.post('/api/v1/equipment', data),
  updateEquipment: (id, data) => axiosClient.put(`/api/v1/equipment/${id}`, data),
  deleteEquipment: (id) => axiosClient.delete(`/api/v1/equipment/${id}`),
  uploadEquipmentImage: (id, formData) => axiosClient.post(`/api/v1/equipment/${id}/image`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),

  // Availability Slots
  getAvailability: (id) => axiosClient.get(`/api/v1/equipment/${id}/availability`),
  addAvailability: (id, data) => axiosClient.post(`/api/v1/equipment/${id}/availability`, data),
  deleteAvailability: (slotId) => axiosClient.delete(`/api/v1/equipment/availability/${slotId}`),

  // Bookings Workflow
  bookEquipment: (id, data) => axiosClient.post(`/api/v1/equipment/${id}/book`, data),
  getMyBookings: () => axiosClient.get('/api/v1/equipment/bookings/my'),
  getReceivedBookings: () => axiosClient.get('/api/v1/equipment/bookings/received'),
  getBookingDetail: (id) => axiosClient.get(`/api/v1/equipment/bookings/${id}`),
  updateBookingStatus: (id, data) => axiosClient.put(`/api/v1/equipment/bookings/${id}/status`, data),
};
