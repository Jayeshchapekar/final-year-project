import axiosClient from './axiosClient';

export const authApi = {
  loginWithPassword: (data) => axiosClient.post('/api/v1/auth/login/password', data),
  loginWithOtp: (data) => axiosClient.post('/api/v1/auth/login', data),
  loginWithGoogle: (data) => axiosClient.post('/api/v1/auth/google', data),
  sendOtp: (data) => axiosClient.post('/api/v1/auth/send-otp', data),
  verifyOtp: (data) => axiosClient.post('/api/v1/auth/verify-otp', data),
  register: (data) => axiosClient.post('/api/v1/auth/register', data),
  getCurrentUser: () => axiosClient.get('/api/v1/auth/me'),
  forgotPassword: (data) => axiosClient.post('/api/v1/auth/forgot-password', data),
  resetPassword: (data) => axiosClient.post('/api/v1/auth/reset-password', data),
  updateProfile: (data) => axiosClient.put('/api/v1/auth/profile', data),

  /**
   * Upload a KYC identity document
   * @param {string} documentType  AADHAAR_CARD | PAN_CARD | BANK_PASSBOOK | DRIVING_LICENSE | VOTER_ID | LAND_RECORD
   * @param {File} file
   */
  uploadKycDocument: (documentType, file) => {
    const form = new FormData();
    form.append('document_type', documentType);
    form.append('file', file);
    return axiosClient.post('/api/v1/auth/kyc/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  /** List all KYC documents submitted by current user */
  getKycDocuments: () => axiosClient.get('/api/v1/auth/kyc/documents'),
};

