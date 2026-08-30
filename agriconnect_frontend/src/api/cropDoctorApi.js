import axiosClient from './axiosClient';

export const cropDoctorApi = {
  /**
   * Diagnose crop leaf using image URL/base64 or text symptoms
   * @param {{ crop_name?: string, image_url?: string, symptoms_text?: string }} data
   */
  diagnoseLeaf: (data) =>
    axiosClient.post('/api/v1/crop-doctor/diagnose', data),

  /**
   * Diagnose crop leaf via multipart file upload
   * @param {FormData} formData
   */
  diagnoseLeafFile: (formData) =>
    axiosClient.post('/api/v1/crop-doctor/diagnose-file', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  /**
   * Fetch authenticated user's scan history
   * @param {{ limit?: number, offset?: number }} [params]
   */
  getHistory: (params) =>
    axiosClient.get('/api/v1/crop-doctor/history', { params }),

  /**
   * Explore and filter the crop disease encyclopedia
   * @param {{ crop?: string, search?: string }} [params]
   */
  getDiseases: (params) =>
    axiosClient.get('/api/v1/crop-doctor/diseases', { params }),

  /**
   * Get detail of a specific disease
   * @param {string} diseaseId
   */
  getDiseaseDetail: (diseaseId) =>
    axiosClient.get(`/api/v1/crop-doctor/diseases/${diseaseId}`),
};
