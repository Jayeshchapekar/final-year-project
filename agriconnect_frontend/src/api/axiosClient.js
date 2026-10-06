import axios from 'axios';
import { toast } from 'react-hot-toast';
import { safeStorage } from '../utils/security';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL !== undefined ? import.meta.env.VITE_API_BASE_URL : '',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT token automatically via safe storage
axiosClient.interceptors.request.use(
  (config) => {
    const token = safeStorage.getItem('access_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Global error handling, 401 token redirect & error sanitization
axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;

    if (status === 401) {
      if (window.location.pathname !== '/login') {
        toast.error('Session expired. Please log in again.');
        safeStorage.removeItem('access_token');
        window.location.href = '/login';
      } else {
        const detail = error.response?.data?.detail;
        toast.error(typeof detail === 'string' ? detail : 'Invalid phone number or password.');
      }
    } else if (status >= 500) {
      // Prevent backend stack trace and database error leakage on server faults
      toast.error('A server error occurred. Please try again later.');
    } else if (status === 429) {
      const retryAfter = error.response?.headers?.['retry-after'] || error.response?.data?.retry_after_seconds;
      const detail = error.response?.data?.detail;
      const msg = detail || (retryAfter ? `Rate limit exceeded. Please wait ${retryAfter} seconds before trying again.` : 'Too many requests. Please wait a moment.');
      toast.error(msg, { id: 'rate-limit-toast', duration: 4000 });
    } else if (status >= 400) {
      const detail = error.response?.data?.detail;
      const rawMsg = typeof detail === 'string' ? detail : error.message;
      const sanitizedMsg = typeof rawMsg === 'string' && !rawMsg.includes('ECONNREFUSED') && !rawMsg.includes('Network Error')
        ? rawMsg
        : 'Request could not be completed.';
      toast.error(sanitizedMsg);
    }
    
    return Promise.reject(error);
  }
);

export default axiosClient;
