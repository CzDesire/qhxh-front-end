import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

interface ProtectedRouteProps {
  fallback?: React.ReactNode;
}

export function ProtectedRoute({ fallback }: ProtectedRouteProps) {
  const token = useAuthStore((s) => s.accessToken);
  const hydrated = useAuthStore((s) => s.hydrated);
  const location = useLocation();

  if (!hydrated) {
    return fallback ? <>{fallback}</> : null;
  }

  if (!token) {
    return (
      <Navigate
        to={`/login?return_url=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }

  return <Outlet />;
}
