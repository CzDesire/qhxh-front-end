import { useEffect, useRef } from 'react';
import { authService, useAuthStore, usePermissionStore } from '@qhxh/auth';
import type { UserDto } from '@qhxh/types';

/**
 * Ensures permissionStore.user is populated when a session token exists.
 * Login page sets user once; refreshes re-fetch via getInfo.
 */
export function useCurrentUser() {
  const token = useAuthStore((s) => s.accessToken);
  const hydrated = useAuthStore((s) => s.hydrated);
  const user = usePermissionStore((s) => s.user);
  const setUser = usePermissionStore((s) => s.setUser);
  const setPermissions = usePermissionStore((s) => s.setPermissions);
  const fetchingRef = useRef(false);

  useEffect(() => {
    if (!hydrated) return;
    if (!token) {
      if (user) setUser(null);
      return;
    }
    if (user || fetchingRef.current) return;

    fetchingRef.current = true;
    authService
      .getInfo()
      .then((info: UserDto) => {
        setUser(info);
        setPermissions(info.permissions ?? []);
      })
      .catch(() => {
        // Keep silent in nav; protected pages will redirect if token is invalid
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
