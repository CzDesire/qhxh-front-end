import { Navigate, Outlet } from 'react-router-dom';
import { useCurrentUser } from '../hooks/useCurrentUser';

interface RoleRouteProps {
  roles: string[];
  fallback?: React.ReactNode;
  loadingFallback?: React.ReactNode;
}

export function RoleRoute({ roles, fallback, loadingFallback }: RoleRouteProps) {
  const { user, isLoading } = useCurrentUser();
  const userRoles = (user?.roles ?? []) as string[];

  if (isLoading) {
    return loadingFallback ? <>{loadingFallback}</> : null;
  }

  const hasRole = roles.some((role) => userRoles.includes(role));

  if (!hasRole) {
    return fallback ? <>{fallback}</> : <Navigate to="/403" replace />;
  }

  return <Outlet />;
}
