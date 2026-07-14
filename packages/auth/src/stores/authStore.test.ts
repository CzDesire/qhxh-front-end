import { describe, it, expect, beforeEach } from 'vitest';
import { useAuthStore } from './authStore';

const STORAGE_KEY = 'qhxh-auth-store';

describe('authStore', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    useAuthStore.setState({
      accessToken: null,
      rememberMe: false,
      hydrated: true,
    });
  });

  it('stores token in sessionStorage by default', () => {
    useAuthStore.getState().setToken('session-token');
    expect(sessionStorage.getItem(STORAGE_KEY)).toContain('session-token');
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('stores token in localStorage when rememberMe is true', () => {
    useAuthStore.getState().setToken('local-token', true);
    expect(localStorage.getItem(STORAGE_KEY)).toContain('local-token');
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('clears token and persists cleared state on clearToken', () => {
    useAuthStore.getState().setToken('token', true);
    useAuthStore.getState().clearToken();
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().rememberMe).toBe(false);
    const storage = useAuthStore.getState().rememberMe ? localStorage : sessionStorage;
    const stored = JSON.parse(storage.getItem(STORAGE_KEY) || '{}');
    expect(stored.state.accessToken).toBeNull();
    expect(stored.state.rememberMe).toBe(false);
  });

  it('getToken returns current accessToken', () => {
    useAuthStore.getState().setToken('abc123');
    expect(useAuthStore.getState().getToken()).toBe('abc123');
  });

  it('isExpiringSoon returns true when no token', () => {
    expect(useAuthStore.getState().isExpiringSoon()).toBe(true);
  });
});
