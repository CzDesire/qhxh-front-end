import { describe, it, expect } from 'vitest';
import { matchPermission, matchAnyPermission, matchAllPermissions } from './permission';

describe('permission matching', () => {
  it('matches exact and wildcards', () => {
    const perms = ['admin:carousel:*', 'teacher:schedule:list'];
    expect(matchPermission(perms, 'admin:carousel:list')).toBe(true);
    expect(matchPermission(perms, 'admin:carousel:create')).toBe(true);
    expect(matchPermission(perms, 'teacher:schedule:list')).toBe(true);
    expect(matchPermission(perms, 'admin:user:list')).toBe(false);
  });

  it('supports module-level wildcard', () => {
    expect(matchPermission(['admin:*'], 'admin:user:list')).toBe(true);
    expect(matchPermission(['admin:*'], 'teacher:user:list')).toBe(false);
  });

  it('supports global wildcard', () => {
    expect(matchPermission(['*'], 'anything:any:list')).toBe(true);
  });

  it('matches any permission', () => {
    expect(matchAnyPermission(['admin:*'], ['admin:user:list', 'teacher:x:list'])).toBe(true);
    expect(matchAnyPermission(['admin:*'], ['teacher:x:list'])).toBe(false);
  });

  it('matches all permissions', () => {
    expect(matchAllPermissions(['admin:*'], ['admin:user:list', 'admin:x:list'])).toBe(true);
    expect(matchAllPermissions(['admin:*'], ['admin:user:list', 'teacher:x:list'])).toBe(false);
  });
});
