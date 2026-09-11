import { create } from 'zustand';
import { authApi } from '../api/authApi';
import { toast } from 'react-hot-toast';
import { safeStorage } from '../utils/security';

export const useAuthStore = create((set, get) => ({
  user: null,
  token: safeStorage.getItem('access_token') || null,
  isAuthenticated: !!safeStorage.getItem('access_token'),
  isLoading: false,

  /**
   * Check whether the currently logged-in user has a given role.
   * Backend returns user.roles as an array of objects like:
   *   [{ role_code: "EQUIPMENT_OWNER", role_name: "..." }, ...]
   * Falls back to checking user.role_code for simpler backends.
   */
  hasRole: (roleCode) => {
    const { user } = get();
    if (!user) return false;
    if (Array.isArray(user.roles)) {
      return user.roles.some(
        (r) => r.role_code === roleCode || r === roleCode
      );
    }
    // Fallback: single-role field
    return user.role_code === roleCode;
  },

  setToken: (token) => {
    if (token) {
      safeStorage.setItem('access_token', token);
      set({ token, isAuthenticated: true });
    } else {
      safeStorage.removeItem('access_token');
      set({ token: null, user: null, isAuthenticated: false });
    }
  },

  fetchUser: async () => {
    if (!safeStorage.getItem('access_token')) return;
    set({ isLoading: true });
    try {
      const user = await authApi.getCurrentUser();
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      get().setToken(null);
      set({ isLoading: false });
    }
  },

  login: async (credentials) => {
    set({ isLoading: true });
    try {
      const response = await authApi.loginWithPassword(credentials);
      const token = response.access_token || response.token;
      get().setToken(token);
      await get().fetchUser();
      toast.success('Logged in successfully!');
      return true;
    } catch (error) {
      set({ isLoading: false });
      return false;
    }
  },

  logout: () => {
    get().setToken(null);
    toast.success('Logged out successfully');
  },
}));
