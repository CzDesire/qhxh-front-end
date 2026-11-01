import axios from 'axios';
import { appConfig } from '@qhxh/config';
import type { ApiResponse, UserDto } from '@qhxh/types';
import { useAuthStore } from '../stores/authStore';

const http = axios.create({
  baseURL: appConfig.apiBaseUrl,
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// 注入 Bearer accessToken（与 @qhxh/api 请求拦截器行为一致）
http.interceptors.request.use((config) => {
  const token = useAuthStore.getState().getToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

/** 统一解析后端 R{code,msg,data}；业务失败抛 Error，避免 data 为 null 时静默崩溃 */
function unwrapData<T>(res: { data?: ApiResponse<T> }): T {
  const body = res.data;
  if (!body || typeof body !== 'object') {
    throw new Error('服务器响应异常');
  }
  if (body.code !== 200) {
    throw new Error(body.msg || `请求失败(${body.code})`);
  }
  if (body.data === undefined || body.data === null) {
    throw new Error(body.msg || '登录响应为空');
  }
  return body.data;
}

/** demo 开关：默认 true；VITE_USE_DEMO_AUTH=false 时走真实后端 */
function isDemoAuthEnabled(): boolean {
  return appConfig.useDemoAuth !== false;
}

export interface CaptchaResponse {
  uuid: string;
  img: string;
  captchaEnabled?: boolean;
}

export type LoginPortal = 'user' | 'teacher' | 'admin';

export interface LoginPayload {
  username: string;
  password: string;
  code: string;
  uuid: string;
  portal?: LoginPortal;
}

export interface LoginResponse {
  accessToken: string;
  expiresIn: number;
}

export interface UserRegisterPayload {
  phone: string;
  smsCode: string;
  password: string;
  nickname?: string;
  agreement: boolean;
}

export interface TeacherApplyPayload {
  phone: string;
  smsCode: string;
  password: string;
  realName: string;
  subjects: string[];
  intro?: string;
  agreement: boolean;
}

export interface TeacherApplySubmitResult {
  applicationToken: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt?: string;
  existingUserAccount?: boolean;
}

export interface TeacherApplyStatus {
  status: 'pending' | 'approved' | 'rejected';
  rejectReason?: string;
  reviewedAt?: string;
  realName: string;
  phone: string;
  phoneMasked: string;
  subjects: string[];
  title?: string;
  intro?: string;
  submittedAt?: string;
  existingUserAccount?: boolean;
  canReapply?: boolean;
  loginUsername?: string;
}

export interface WechatAuthConfig {
  enabled: boolean;
  mock: boolean;
  appId: string;
  redirectUri: string;
  state: string;
  authorizeUrl: string;
}

export interface WechatLoginResult {
  status: 'LOGGED_IN' | 'NEED_PHONE';
  accessToken?: string;
  expiresIn?: number;
  bindTicket?: string;
  nickname?: string;
  avatar?: string;
}

export interface SmsSendResult {
  expireSeconds: number;
  intervalSeconds: number;
  devCode?: string;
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

/** Mutable so profile settings can update demo session without a real backend */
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

let demoPassword = DEMO_PASSWORD;

export function isDemoSessionActive() {
  return isDemoSession();
}

export function updateDemoUser(patch: Partial<UserDto>): UserDto {
  Object.assign(DEMO_USER, patch);
  return { ...DEMO_USER };
}

export function changeDemoPassword(oldPassword: string, newPassword: string): void {
  if (oldPassword !== demoPassword) {
    throw new Error('当前密码不正确');
  }
  if (newPassword.length < 8) {
    throw new Error('新密码至少 8 位');
  }
  if (newPassword === oldPassword) {
    throw new Error('新密码不能与当前密码相同');
  }
  demoPassword = newPassword;
}

const DEMO_MENUS: MenuItem[] = [];

const DEMO_WECHAT_OPENID_KEY = 'qhxh-demo-wechat-openid';
const DEMO_WECHAT_BOUND_KEY = 'qhxh-demo-wechat-bound';
let demoWechatTicket: { ticket: string; openId: string; nickname: string; phone?: string } | null =
  null;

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
    if (isDemoAuthEnabled()) {
      // 演示模式：返回占位验证码（不请求后端）
      return Promise.resolve<CaptchaResponse>({
        uuid: 'demo-uuid',
        img: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
        captchaEnabled: false,
      });
    }
    return http.get<ApiResponse<CaptchaResponse>>('/captchaImage').then((res) => {
      const data = unwrapData(res);
      return {
        uuid: data?.uuid ?? '',
        img: data?.img ?? '',
        captchaEnabled: data?.captchaEnabled !== false && Boolean(data?.img),
      };
    });
  },

  login: (payload: LoginPayload) => {
    if (
      isDemoAuthEnabled() &&
      payload.username === DEMO_USERNAME &&
      payload.password === demoPassword
    ) {
      return Promise.resolve<LoginResponse>({ accessToken: DEMO_TOKEN, expiresIn: 9999999999 });
    }
    // RuoYi-Vue-Plus：补齐 clientId / grantType / tenantId，避免部分环境鉴权异常
    const body = {
      ...payload,
      clientId: 'e5cd7e4891bf95d1d19206ce24a7b32e',
      grantType: 'password',
      tenantId: '000000',
    };
    return http
      .post<ApiResponse<LoginResponse>>('/login', body, {
        headers: {
          clientid: 'e5cd7e4891bf95d1d19206ce24a7b32e',
          'tenant-id': '000000',
        },
      })
      .then((res) => unwrapData(res));
  },

  sendRegisterSms: (payload: { phone: string }) => {
    if (isDemoAuthEnabled()) {
      return Promise.resolve<SmsSendResult>({
        expireSeconds: 300,
        intervalSeconds: 60,
        devCode: '123456',
      });
    }
    return http
      .post<ApiResponse<SmsSendResult>>('/auth/self/register/sms/send', payload)
      .then((res) => unwrapData(res));
  },

  register: (payload: UserRegisterPayload) => {
    if (isDemoAuthEnabled()) {
      return Promise.resolve<LoginResponse>({
        accessToken: DEMO_TOKEN,
        expiresIn: 9999999999,
      });
    }
    return http
      .post<ApiResponse<LoginResponse>>('/auth/self/register', payload)
      .then((res) => unwrapData(res));
  },

  sendTeacherApplySms: (payload: { phone: string }) => {
    if (isDemoAuthEnabled()) {
      return Promise.resolve<SmsSendResult>({
        expireSeconds: 300,
        intervalSeconds: 60,
        devCode: '123456',
      });
    }
    return http
      .post<ApiResponse<SmsSendResult>>('/auth/teacher/apply/sms/send', payload)
      .then((res) => unwrapData(res));
  },

  submitTeacherApplication: (payload: TeacherApplyPayload) => {
    if (isDemoAuthEnabled()) {
      return Promise.resolve<TeacherApplySubmitResult>({
        applicationToken: 'demo-teacher-apply',
        status: 'pending',
        existingUserAccount: false,
      });
    }
    return http
      .post<ApiResponse<TeacherApplySubmitResult>>('/auth/teacher/apply', payload)
      .then((res) => unwrapData(res));
  },

  getTeacherApplicationStatus: (token: string) => {
    if (isDemoAuthEnabled()) {
      return Promise.resolve<TeacherApplyStatus>({
        status: 'pending',
        realName: '演示教师',
        phone: '13800000000',
        phoneMasked: '138****0000',
        subjects: ['IELTS'],
        canReapply: false,
      });
    }
    return http
      .get<ApiResponse<TeacherApplyStatus>>('/auth/teacher/apply/status', { params: { token } })
      .then((res) => unwrapData(res));
  },

  getInfo: () => {
    if (isDemoAuthEnabled() && isDemoSession()) return Promise.resolve<UserDto>(DEMO_USER);
    return http.get<ApiResponse<UserDto>>('/getInfo').then((res) => unwrapData(res));
  },

  getRouters: () => {
    if (isDemoAuthEnabled() && isDemoSession()) return Promise.resolve<MenuItem[]>(DEMO_MENUS);
    return http.get<ApiResponse<MenuItem[]>>('/getRouters').then((res) => {
      const body = res.data;
      if (!body || body.code !== 200) {
        throw new Error(body?.msg || '获取菜单失败');
      }
      // 菜单可为空数组
      return (body.data ?? []) as MenuItem[];
    });
  },

  refreshToken: () => {
    if (isDemoAuthEnabled() && isDemoSession())
      return Promise.resolve<{ accessToken: string }>({ accessToken: DEMO_TOKEN });
    return http
      .post<ApiResponse<{ accessToken: string }>>('/auth/refresh', undefined, {
        withCredentials: true,
      })
      .then((res) => unwrapData(res));
  },

  logout: () => {
    if (isDemoAuthEnabled() && isDemoSession())
      return Promise.resolve<ApiResponse<void>>({ code: 200, msg: 'success', data: undefined });
    return http.post<ApiResponse<void>>('/logout');
  },

  getWechatConfig: () => {
    if (isDemoAuthEnabled()) {
      return Promise.resolve<WechatAuthConfig>({
        enabled: true,
        mock: true,
        appId: '',
        redirectUri: `${typeof window !== 'undefined' ? window.location.origin : ''}/login/wechat/callback`,
        state: 'demo',
        authorizeUrl: '',
      });
    }
    return http
      .get<ApiResponse<WechatAuthConfig>>('/auth/wechat/config')
      .then((res) => unwrapData(res));
  },

  wechatCallback: (payload: { code: string; state: string }) => {
    return http
      .post<ApiResponse<WechatLoginResult>>('/auth/wechat/callback', payload)
      .then((res) => unwrapData(res));
  },

  wechatDevScan: (payload?: { openId?: string; nickname?: string }) => {
    if (isDemoAuthEnabled()) {
      const openId =
        payload?.openId ||
        (typeof window !== 'undefined' ? sessionStorage.getItem(DEMO_WECHAT_OPENID_KEY) : null) ||
        `demo_${Date.now()}`;
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(DEMO_WECHAT_OPENID_KEY, openId);
      }
      const bound =
        typeof window !== 'undefined' && sessionStorage.getItem(DEMO_WECHAT_BOUND_KEY) === openId;
      if (bound) {
        return Promise.resolve<WechatLoginResult>({
          status: 'LOGGED_IN',
          accessToken: DEMO_TOKEN,
          expiresIn: 9999999999,
        });
      }
      const ticket = `demo-ticket-${openId}`;
      demoWechatTicket = { ticket, openId, nickname: payload?.nickname || '演示用户' };
      return Promise.resolve<WechatLoginResult>({
        status: 'NEED_PHONE',
        bindTicket: ticket,
        nickname: demoWechatTicket.nickname,
        avatar: '',
      });
    }
    return http
      .post<ApiResponse<WechatLoginResult>>('/auth/wechat/dev-scan', payload ?? {})
      .then((res) => unwrapData(res));
  },

  sendBindSms: (payload: { bindTicket: string; phone: string }) => {
    if (isDemoAuthEnabled()) {
      if (demoWechatTicket) demoWechatTicket.phone = payload.phone;
      return Promise.resolve<SmsSendResult>({
        expireSeconds: 300,
        intervalSeconds: 60,
        devCode: '123456',
      });
    }
    return http
      .post<ApiResponse<SmsSendResult>>('/auth/sms/send', payload)
      .then((res) => unwrapData(res));
  },

  bindWechatPhone: (payload: { bindTicket: string; phone: string; smsCode: string }) => {
    if (isDemoAuthEnabled()) {
      if (typeof window !== 'undefined' && demoWechatTicket?.openId) {
        sessionStorage.setItem(DEMO_WECHAT_BOUND_KEY, demoWechatTicket.openId);
      }
      return Promise.resolve<WechatLoginResult>({
        status: 'LOGGED_IN',
        accessToken: DEMO_TOKEN,
        expiresIn: 9999999999,
      });
    }
    return http
      .post<ApiResponse<WechatLoginResult>>('/auth/wechat/bind-phone', payload)
      .then((res) => unwrapData(res));
  },
};
