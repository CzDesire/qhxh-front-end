import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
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
  CheckboxInput: (props: { label?: string; value?: boolean; onChange?: (v: boolean) => void }) => (
    <label>
      <input
        type="checkbox"
        checked={Boolean(props.value)}
        onChange={(e) => props.onChange?.(e.target.checked)}
      />
      {props.label}
    </label>
  ),
}));

import RegisterPage from './RegisterPage';

const sendRegisterSms = vi.fn();
const register = vi.fn();
const getInfo = vi.fn();
const getRouters = vi.fn();
const completeLogin = vi.fn();
const setUser = vi.fn();
const setPermissions = vi.fn();
const setMenus = vi.fn();

vi.mock('@qhxh/auth', () => ({
  useAuth: () => ({ completeLogin }),
  usePermissionStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({ setUser, setPermissions, setMenus }),
  authService: {
    sendRegisterSms: (...args: unknown[]) => sendRegisterSms(...args),
    register: (...args: unknown[]) => register(...args),
    getInfo: (...args: unknown[]) => getInfo(...args),
    getRouters: (...args: unknown[]) => getRouters(...args),
  },
}));

describe('RegisterPage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    sendRegisterSms.mockReset();
    register.mockReset();
    getInfo.mockReset();
    getRouters.mockReset();
    completeLogin.mockReset();
    setUser.mockReset();
    setPermissions.mockReset();
    setMenus.mockReset();
    getInfo.mockResolvedValue({ userId: 1, permissions: [] });
    getRouters.mockResolvedValue([]);
    sendRegisterSms.mockResolvedValue({
      expireSeconds: 300,
      intervalSeconds: 60,
      devCode: '246810',
    });
    register.mockResolvedValue({ accessToken: 'token-1', expiresIn: 7200 });
  });

  it('sends the SMS code and registers with the returned devCode', async () => {
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>,
    );

    await userEvent.type(screen.getByPlaceholderText('11 位手机号'), '13900000009');
    await userEvent.click(screen.getByRole('button', { name: '获取验证码' }));

    await waitFor(() => expect(sendRegisterSms).toHaveBeenCalledWith({ phone: '13900000009' }));
    expect(await screen.findByDisplayValue('246810')).toBeInTheDocument();

    await userEvent.type(screen.getByPlaceholderText(/8-20位/), 'Abc12345');
    await userEvent.type(screen.getByPlaceholderText('再次输入密码'), 'Abc12345');
    await userEvent.click(screen.getByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: '注册并登录' }));

    await waitFor(() =>
      expect(register).toHaveBeenCalledWith({
        phone: '13900000009',
        smsCode: '246810',
        password: 'Abc12345',
        nickname: undefined,
        agreement: true,
      }),
    );
    expect(completeLogin).toHaveBeenCalledWith('token-1', true);
  });
});
