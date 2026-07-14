import axios from 'axios';
import { appConfig } from '@qhxh/config';
import type { ApiResponse, UserDto } from '@qhxh/types';

const http = axios.create({
  baseURL: appConfig.apiBaseUrl,
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

export interface CaptchaResponse {
  uuid: string;
  img: string;
}

export interface LoginPayload {
  username: string;
  password: string;
  code: string;
  uuid: string;
}

export interface LoginResponse {
  accessToken: string;
  expiresIn: number;
}

export interface MenuItem {
  name: string;
  path: string;
  component?: string;
  meta?: {
    title?: string;
    icon?: string;
    hidden?: boolean;
    permissions?: string[];
  };
  children?: MenuItem[];
}

// ============================================================================
// TODO: 临时演示账号（绕过后端登录），正式上线前必须删除
// 用户名：demo / 密码：demo
// ============================================================================
const DEMO_USERNAME = 'demo';
const DEMO_PASSWORD = 'demo';

// JWT with alg=none, payload={ userId: 1, username: "demo", exp: 9999999999 }
const DEMO_TOKEN =
  'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.' +
  'eyJ1c2VySWQiOjEsInVzZXJuYW1lIjoiZGVtbyIsImV4cCI6OTk5OTk5OTk5OX0.';

const DEMO_USER: UserDto = {
  userId: 1,
  userName: 'demo',
  nickName: '演示用户',
  email: 'demo@qhxh.com',
  phonenumber: '13800000000',
  avatar: '',
  roles: ['user', 'teacher', 'admin'],
  permissions: ['*:*:*'],
};

const DEMO_MENUS: MenuItem[] = [];

function isDemoSession(): boolean {
  if (typeof window === 'undefined') return false;
  for (const storage of [window.localStorage, window.sessionStorage]) {
    const raw = storage.getItem('qhxh-auth-store');
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as { state?: { accessToken?: string } };
      if (parsed.state?.accessToken === DEMO_TOKEN) return true;
    } catch {
      // ignore parse error
    }
  }
  return false;
}

export const authService = {
  getCaptcha: () => {
    // TODO: 临时演示模式，返回占位验证码。正式上线前删除
    return Promise.resolve<CaptchaResponse>({
      uuid: 'demo-uuid',
      img: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
    });
    // return http.get<ApiResponse<CaptchaResponse>>('/captchaImage').then((res) => res.data.data);
  },

  login: (payload: LoginPayload) => {
    if (payload.username === DEMO_USERNAME && payload.password === DEMO_PASSWORD) {
      return Promise.resolve<LoginResponse>({ accessToken: DEMO_TOKEN, expiresIn: 9999999999 });
    }
    return http.post<ApiResponse<LoginResponse>>('/login', payload).then((res) => res.data.data);
  },

  getInfo: () => {
    if (isDemoSession()) return Promise.resolve<UserDto>(DEMO_USER);
    return http.get<ApiResponse<UserDto>>('/getInfo').then((res) => res.data.data);
  },

  getRouters: () => {
    if (isDemoSession()) return Promise.resolve<MenuItem[]>(DEMO_MENUS);
    return http.get<ApiResponse<MenuItem[]>>('/getRouters').then((res) => res.data.data);
  },

  refreshToken: () => {
    if (isDemoSession())
      return Promise.resolve<{ accessToken: string }>({ accessToken: DEMO_TOKEN });
    return http
      .post<ApiResponse<{ accessToken: string }>>('/auth/refresh', undefined, {
        withCredentials: true,
      })
      .then((res) => res.data.data);
  },

  logout: () => {
    if (isDemoSession())
      return Promise.resolve<ApiResponse<void>>({ code: 200, msg: 'success', data: undefined });
    return http.post<ApiResponse<void>>('/logout');
  },
};
