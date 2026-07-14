import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { usePermission } from './usePermission';
import { usePermissionStore } from '../stores/permissionStore';

const wrapper = ({ children }: { children: React.ReactNode }) => <>{children}</>;

describe('usePermission', () => {
  it('returns true when no permission is required', () => {
    usePermissionStore.setState({ permissions: [] });
    const { result } = renderHook(() => usePermission(), { wrapper });
    expect(result.current.hasPermission).toBe(true);
  });

  it('returns true when exact permission exists', () => {
    usePermissionStore.setState({ permissions: ['admin:carousel:list'] });
    const { result } = renderHook(() => usePermission('admin:carousel:list'), { wrapper });
    expect(result.current.hasPermission).toBe(true);
  });

  it('returns false when permission is missing', () => {
    usePermissionStore.setState({ permissions: ['admin:carousel:list'] });
    const { result } = renderHook(() => usePermission('admin:user:list'), { wrapper });
    expect(result.current.hasPermission).toBe(false);
  });

  it('supports wildcard matching', () => {
    usePermissionStore.setState({ permissions: ['admin:carousel:*'] });
    const { result } = renderHook(() => usePermission('admin:carousel:list'), { wrapper });
    expect(result.current.hasPermission).toBe(true);
  });

  it('requires all permissions when array is given', () => {
    usePermissionStore.setState({ permissions: ['a:b:c', 'x:y:z'] });
    const { result } = renderHook(() => usePermission(['a:b:c', 'x:y:z']), { wrapper });
    expect(result.current.hasPermission).toBe(true);
  });
});
