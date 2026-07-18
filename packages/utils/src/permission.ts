export function matchPermission(userPermissions: string[], required: string): boolean {
  // 超级权限：`*` 或 `*:*:*`
  if (userPermissions.includes('*') || userPermissions.includes('*:*:*')) return true;
  if (userPermissions.includes(required)) return true;

  const parts = required.split(':');
  for (let i = parts.length - 1; i > 0; i--) {
    const wildcard = [...parts.slice(0, i), '*'].join(':');
    if (userPermissions.includes(wildcard)) return true;
  }
  return false;
}

export function matchAnyPermission(userPermissions: string[], required: string[]): boolean {
  return required.some((p) => matchPermission(userPermissions, p));
}

export function matchAllPermissions(userPermissions: string[], required: string[]): boolean {
  return required.every((p) => matchPermission(userPermissions, p));
}
