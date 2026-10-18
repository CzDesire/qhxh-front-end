import { useEffect, useRef } from 'react';
import { authService } from '../services/authService';
import { useAuthStore } from '../stores/authStore';
import { usePermissionStore } from '../stores/permissionStore';

/**
 * Hydrates the in-memory permission store from `/getInfo` when a persisted
 * access token exists. Without this, a full page refresh keeps the token but
 * loses the user/roles, and role guards would incorrectly bounce to /403.
 */
export function useCurrentUser() {
  const token = useAuthStore((s) => s.accessToken);
  const hydrated = useAuthStore((s) => s.hydrated);
  const user = usePermissionStore((s) => s.user);
  const setUser = usePermissionStore((s) => s.setUser);
  const setPermissions = usePermissionStore((s) => s.setPermissions);
  const fetchingRef = useRef(false);

  useEffect(() => {
    if (!hydrated || !token || user || fetchingRef.current) return;

    fetchingRef.current = true;
    authService
      .getInfo()
      .then((info) => {
        setUser(info);
        setPermissions(info.permissions ?? []);
      })
      .catch(() => {
        // The token could not be resolved into a session. Drop it so the
        // protected route can send the user back to login.
        usePermissionStore.getState().reset();
        useAuthStore.getState().clearToken();
      })
      .finally(() => {
        fetchingRef.current = false;
      });
  }, [hydrated, token, user, setUser, setPermissions]);

  return {
    user,
    isAuthenticated: !!token,
    hydrated,
    isLoading: !!token && !user && hydrated,
  };
}
