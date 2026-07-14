import type { RouteObject } from 'react-router-dom';
import type { MenuItem } from './authService';

export interface RouteModule {
  path: string;
  component: React.ComponentType;
}

export function transformMenusToRoutes(
  menus: MenuItem[],
  componentMap: Record<string, RouteModule['component']>,
): RouteObject[] {
  return menus
    .filter((menu) => !menu.meta?.hidden)
    .map((menu) => {
      const route: RouteObject = {
        path: menu.path,
        handle: {
          title: menu.meta?.title,
          icon: menu.meta?.icon,
          permissions: menu.meta?.permissions,
        },
      };
      if (menu.component && componentMap[menu.component]) {
        route.Component = componentMap[menu.component];
      }
      if (menu.children?.length) {
        route.children = transformMenusToRoutes(menu.children, componentMap);
      }
      return route;
    });
}
