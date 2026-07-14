import { Navigate, Outlet } from 'react-router-dom';
import { usePermissionStore } from '../stores/permissionStore';

interface RoleRouteProps {
  roles: string[];
  fallback?: React.ReactNode;
}

export function RoleRoute({ roles, fallback }: RoleRouteProps) {
  const user = usePermissionStore((s) => s.user);
  const userRoles = (user?.roles ?? []) as string[];
  const hasRole = roles.some((role) => userRoles.includes(role));

  if (!hasRole) {
    return fallback ? <>{fallback}</> : <Navigate to="/403" replace />;
  }

  return <Outlet />;
}
