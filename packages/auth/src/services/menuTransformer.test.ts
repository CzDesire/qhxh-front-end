import { describe, it, expect } from 'vitest';
import type { RouteObject } from 'react-router-dom';
import { transformMenusToRoutes } from './menuTransformer';
import type { MenuItem } from './authService';

const DummyComponent = () => null;

const menus: MenuItem[] = [
  {
    name: 'Dashboard',
    path: '/dashboard',
    component: 'DashboardPage',
    meta: { title: '仪表盘', icon: 'dashboard', permissions: ['system:dashboard:list'] },
  },
  {
    name: 'Hidden',
    path: '/hidden',
    meta: { hidden: true },
  },
  {
    name: 'System',
    path: '/system',
    meta: { title: '系统管理' },
    children: [
      {
        name: 'Users',
        path: 'users',
        component: 'UserPage',
        meta: { title: '用户管理' },
      },
    ],
  },
];

describe('transformMenusToRoutes', () => {
  it('filters hidden menus', () => {
    const routes = transformMenusToRoutes(menus, { DashboardPage: DummyComponent });
    expect(routes).toHaveLength(2);
    expect(routes.find((r: RouteObject) => r.path === '/hidden')).toBeUndefined();
  });

  it('maps component when present in componentMap', () => {
    const routes = transformMenusToRoutes(menus, { DashboardPage: DummyComponent });
    const dashboard = routes.find((r: RouteObject) => r.path === '/dashboard');
    expect(dashboard?.Component).toBe(DummyComponent);
  });

  it('leaves Component undefined when component is missing from map', () => {
    const routes = transformMenusToRoutes(menus, {});
    const dashboard = routes.find((r: RouteObject) => r.path === '/dashboard');
    expect(dashboard?.Component).toBeUndefined();
  });

  it('recursively transforms children', () => {
    const routes = transformMenusToRoutes(menus, {
      DashboardPage: DummyComponent,
      UserPage: DummyComponent,
    });
    const system = routes.find((r: RouteObject) => r.path === '/system');
    expect(system?.children).toHaveLength(1);
    expect(system?.children?.[0].path).toBe('users');
  });

  it('carries meta in handle', () => {
    const routes = transformMenusToRoutes(menus, { DashboardPage: DummyComponent });
    const dashboard = routes.find((r: RouteObject) => r.path === '/dashboard');
    expect(dashboard?.handle).toEqual({
      title: '仪表盘',
      icon: 'dashboard',
      permissions: ['system:dashboard:list'],
    });
  });
});
