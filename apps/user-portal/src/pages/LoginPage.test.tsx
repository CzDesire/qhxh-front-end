import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

vi.mock('@qhxh/ui', () => ({
  Stack: ({ children, ...props }: { children?: unknown } & Record<string, unknown>) => (
    <div {...props}>{children as never}</div>
  ),
  Text: ({ children, ...props }: { children?: unknown } & Record<string, unknown>) => (
    <p {...props}>{children as never}</p>
  ),
  TextInput: (props: {
    placeholder?: string;
    value?: string;
    onChange?: (v: string) => void;
    htmlName?: string;
    type?: string;
  }) => (
    <input
      name={props.htmlName}
      type={props.type || 'text'}
      placeholder={props.placeholder}
      value={props.value}
      onChange={(e) => props.onChange?.(e.target.value)}
    />
  ),
}));

import LoginPage from './LoginPage';

const getWechatConfig = vi.fn();
const wechatDevScan = vi.fn();
const sendBindSms = vi.fn();
const bindWechatPhone = vi.fn();
const getInfo = vi.fn();
const getRouters = vi.fn();
const completeLogin = vi.fn();

vi.mock('@qhxh/auth', () => ({
  useAuth: () => ({
    login: vi.fn(),
    completeLogin,
    logout: vi.fn(),
  }),
  usePermissionStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({
      setUser: vi.fn(),
      setPermissions: vi.fn(),
      setMenus: vi.fn(),
    }),
  authService: {
    getWechatConfig: (...args: unknown[]) => getWechatConfig(...args),
    wechatDevScan: (...args: unknown[]) => wechatDevScan(...args),
    sendBindSms: (...args: unknown[]) => sendBindSms(...args),
    bindWechatPhone: (...args: unknown[]) => bindWechatPhone(...args),
    getInfo: (...args: unknown[]) => getInfo(...args),
    getRouters: (...args: unknown[]) => getRouters(...args),
    getCaptcha: vi.fn().mockResolvedValue({ uuid: '', img: '', captchaEnabled: false }),
    login: vi.fn(),
  },
}));

describe('LoginPage wechat flow', () => {
  beforeEach(() => {
    sessionStorage.clear();
    getWechatConfig.mockReset();
    wechatDevScan.mockReset();
    sendBindSms.mockReset();
    bindWechatPhone.mockReset();
    getInfo.mockResolvedValue({ userId: 1, permissions: [] });
    getRouters.mockResolvedValue([]);
    completeLogin.mockReset();
  });

  it('shows mock scan then asks for phone on first login', async () => {
    getWechatConfig.mockResolvedValue({
      enabled: true,
      mock: true,
      appId: '',
      redirectUri: 'http://localhost:5173/login/wechat/callback',
      state: 'mock',
      authorizeUrl: '',
    });
    wechatDevScan.mockResolvedValue({
      status: 'NEED_PHONE',
      bindTicket: 'ticket-1',
      nickname: '小明',
    });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('button', { name: '模拟微信扫码' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '模拟微信扫码' }));
    expect(await screen.findByText('绑定手机号')).toBeInTheDocument();
    expect(screen.getByText(/第一次使用微信登录需要验证手机号/)).toBeInTheDocument();
  });
});
