import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

export function useRouteGuard(requireAuth = true, redirectTo = '/login') {
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.accessToken);
  const hydrated = useAuthStore((s) => s.hydrated);

  useEffect(() => {
    if (requireAuth && hydrated && !token) {
      navigate(redirectTo, { replace: true });
    }
  }, [requireAuth, token, hydrated, navigate, redirectTo]);
}
