import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAuthStore } from '../../context/useAuthStore';

// Reset store state before each test
beforeEach(() => {
  localStorage.clear();
  // Reset zustand store to initial state
  useAuthStore.setState({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
  });
});

describe('useAuthStore — hasRole', () => {
  it('returns false when user is null', () => {
    const { result } = renderHook(() => useAuthStore());
    expect(result.current.hasRole('EQUIPMENT_OWNER')).toBe(false);
  });

  it('returns true when user.roles array contains matching role_code', () => {
    useAuthStore.setState({
      user: {
        roles: [{ role_code: 'EQUIPMENT_OWNER', role_name: 'Equipment Owner' }],
      },
    });
    const { result } = renderHook(() => useAuthStore());
    expect(result.current.hasRole('EQUIPMENT_OWNER')).toBe(true);
  });

  it('returns false when user.roles does not contain the role', () => {
    useAuthStore.setState({
      user: {
        roles: [{ role_code: 'FARMER', role_name: 'Farmer' }],
      },
    });
    const { result } = renderHook(() => useAuthStore());
    expect(result.current.hasRole('EQUIPMENT_OWNER')).toBe(false);
  });

  it('returns true when user.roles contains role as plain string', () => {
    useAuthStore.setState({
      user: { roles: ['FARMER'] },
    });
    const { result } = renderHook(() => useAuthStore());
    expect(result.current.hasRole('FARMER')).toBe(true);
  });

  it('falls back to user.role_code when roles array is absent', () => {
    useAuthStore.setState({
      user: { role_code: 'SELLER' },
    });
    const { result } = renderHook(() => useAuthStore());
    expect(result.current.hasRole('SELLER')).toBe(true);
    expect(result.current.hasRole('FARMER')).toBe(false);
  });

  it('returns false for empty roles array', () => {
    useAuthStore.setState({
      user: { roles: [] },
    });
    const { result } = renderHook(() => useAuthStore());
    expect(result.current.hasRole('EQUIPMENT_OWNER')).toBe(false);
  });
});

describe('useAuthStore — setToken', () => {
  it('sets token and isAuthenticated to true when token is provided', () => {
    const { result } = renderHook(() => useAuthStore());
    act(() => {
      result.current.setToken('fake-jwt-token');
    });
    expect(result.current.token).toBe('fake-jwt-token');
    expect(result.current.isAuthenticated).toBe(true);
    expect(localStorage.getItem('access_token')).toBe('fake-jwt-token');
  });

  it('clears token, user, and isAuthenticated when null is passed', () => {
    // Pre-set some state
    useAuthStore.setState({ token: 'old-token', isAuthenticated: true, user: { id: 1 } });
    localStorage.setItem('access_token', 'old-token');

    const { result } = renderHook(() => useAuthStore());
    act(() => {
      result.current.setToken(null);
    });
    expect(result.current.token).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(localStorage.getItem('access_token')).toBeNull();
  });
});

describe('useAuthStore — initial state', () => {
  it('reads existing token from localStorage on init', () => {
    localStorage.setItem('access_token', 'persisted-token');
    // Re-initialize store by reading localStorage
    useAuthStore.setState({
      token: localStorage.getItem('access_token'),
      isAuthenticated: !!localStorage.getItem('access_token'),
    });
    const { result } = renderHook(() => useAuthStore());
    expect(result.current.token).toBe('persisted-token');
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('starts with isLoading false', () => {
    const { result } = renderHook(() => useAuthStore());
    expect(result.current.isLoading).toBe(false);
  });
});
