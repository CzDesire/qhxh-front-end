import { useCallback } from 'react';
import { useAuthStore } from '../stores/authStore';
import { usePermissionStore } from '../stores/permissionStore';
import { authService, type LoginPayload } from '../services/authService';

export function useAuth() {
  const store = useAuthStore();
  const permissionStore = usePermissionStore();

  const login = useCallback(
    async (payload: LoginPayload, rememberMe = false) => {
      const result = await authService.login(payload);
      store.setToken(result.accessToken, rememberMe);
      return result;
    },
    [store],
  );

  const completeLogin = useCallback(
    (accessToken: string, rememberMe = true) => {
      store.setToken(accessToken, rememberMe);
    },
    [store],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      store.clearToken();
      permissionStore.reset();
    }
  }, [store, permissionStore]);

  return {
    accessToken: store.accessToken,
    isAuthenticated: !!store.accessToken,
    login,
    completeLogin,
    logout,
  };
}
