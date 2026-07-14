import { Navigate, Outlet } from 'react-router-dom';
import { usePermission } from '../hooks/usePermission';

interface PermissionRouteProps {
  permission: string | string[];
  fallback?: React.ReactNode;
}

export function PermissionRoute({ permission, fallback }: PermissionRouteProps) {
  const { hasPermission } = usePermission(permission);

  if (!hasPermission) {
    return fallback ? <>{fallback}</> : <Navigate to="/403" replace />;
  }

  return <Outlet />;
}
