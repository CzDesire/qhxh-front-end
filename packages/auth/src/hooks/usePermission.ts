import { usePermissionStore } from '../stores/permissionStore';
import { matchPermission } from '@qhxh/utils';

export function usePermission(required?: string | string[]) {
  const { permissions } = usePermissionStore();
  const requiredList = Array.isArray(required) ? required : required ? [required] : [];
  const hasPermission =
    requiredList.length === 0 || requiredList.every((p) => matchPermission(permissions, p));
  return { hasPermission, permissions };
}
