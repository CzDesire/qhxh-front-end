import { setTokenProvider, setRefreshHandler } from '@qhxh/api';
import { authService } from '../services/authService';
import { useAuthStore } from '../stores/authStore';
import { usePermissionStore } from '../stores/permissionStore';

let configured = false;

export function configureApiAuth() {
  if (configured) return;
  configured = true;

  setTokenProvider({ getToken: () => useAuthStore.getState().getToken() });

  setRefreshHandler({
    refresh: async () => {
      const { accessToken } = await authService.refreshToken();
      useAuthStore.getState().setToken(accessToken);
      return accessToken;
    },
    onFailure: () => {
      useAuthStore.getState().clearToken();
      usePermissionStore.getState().reset();
      const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.assign(`/login?return_url=${returnUrl}`);
    },
  });
}
