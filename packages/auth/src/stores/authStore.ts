import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import { isTokenExpiringSoon } from '../utils/jwt';

interface AuthState {
  accessToken: string | null;
  rememberMe: boolean;
  hydrated: boolean;
  setToken: (token: string, rememberMe?: boolean) => void;
  clearToken: () => void;
  getToken: () => string | null;
  isExpiringSoon: () => boolean;
  setHydrated: (hydrated: boolean) => void;
}

const authStorage: StateStorage = {
  getItem: (name) => {
    const local = localStorage.getItem(name);
    if (local) return local;
    return sessionStorage.getItem(name);
  },
  setItem: (name, value) => {
    const parsed = JSON.parse(value) as { state: { rememberMe: boolean } };
    const storage = parsed.state.rememberMe ? localStorage : sessionStorage;
    const other = parsed.state.rememberMe ? sessionStorage : localStorage;
    storage.setItem(name, value);
    other.removeItem(name);
  },
  removeItem: (name) => {
    localStorage.removeItem(name);
    sessionStorage.removeItem(name);
  },
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      rememberMe: false,
      hydrated: false,
      setToken: (token, rememberMe = false) => {
        set({ accessToken: token, rememberMe });
      },
      clearToken: () => {
        set({ accessToken: null, rememberMe: false });
      },
      getToken: () => {
        return get().accessToken;
      },
      isExpiringSoon: () => {
        const token = get().getToken();
        return token ? isTokenExpiringSoon(token) : true;
      },
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: 'qhxh-auth-store',
      storage: createJSONStorage(() => authStorage),
      partialize: (state) => ({
        accessToken: state.accessToken,
        rememberMe: state.rememberMe,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
