import { setTokenProvider, setRefreshHandler } from '@qhxh/api';
import { appConfig } from '@qhxh/config';
import { authService } from '../services/authService';
import { useAuthStore } from '../stores/authStore';
import { usePermissionStore } from '../stores/permissionStore';

let configured = false;

/** 前端 demo 假 JWT（alg=none），生产关闭 demo 后必须清掉，否则后端一律 401 */
const DEMO_TOKEN_PREFIX = 'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.';

function purgeStaleDemoToken() {
  if (appConfig.useDemoAuth !== false) return;
  const token = useAuthStore.getState().getToken();
  if (token && (token.startsWith(DEMO_TOKEN_PREFIX) || token === 'demo-token')) {
    useAuthStore.getState().clearToken();
    usePermissionStore.getState().reset();
  }
}

export function configureApiAuth() {
  if (configured) return;
  configured = true;

  // 持久化会话里若仍是 demo token，而当前环境已关闭 demo，立即清除
  purgeStaleDemoToken();
  // rehydrate 后可能再写回 token，延迟再清一次
  queueMicrotask(() => purgeStaleDemoToken());
  setTimeout(purgeStaleDemoToken, 0);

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
