import { create } from 'zustand';
import type { UserDto } from '@qhxh/types';
import type { RouteObject } from 'react-router-dom';

interface PermissionState {
  user: UserDto | null;
  permissions: string[];
  menus: RouteObject[];
  setUser: (user: UserDto | null) => void;
  setPermissions: (permissions: string[]) => void;
  setMenus: (menus: RouteObject[]) => void;
  reset: () => void;
}

export const usePermissionStore = create<PermissionState>((set) => ({
  user: null,
  permissions: [],
  menus: [],
  setUser: (user) => set({ user }),
  setPermissions: (permissions) => set({ permissions }),
  setMenus: (menus) => set({ menus }),
  reset: () => set({ user: null, permissions: [], menus: [] }),
}));
