import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

vi.mock('@qhxh/ui', () => ({
  Card: ({ children, ...props }: { children?: unknown } & Record<string, unknown>) => (
    <div {...props}>{children as never}</div>
  ),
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
    type?: string;
  }) => (
    <input
      type={props.type || 'text'}
      placeholder={props.placeholder}
      value={props.value}
      onChange={(e) => props.onChange?.(e.target.value)}
    />
  ),
  TextArea: (props: { placeholder?: string; value?: string; onChange?: (v: string) => void }) => (
    <textarea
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
  Button: (props: {
    label?: string;
    type?: 'button' | 'submit';
    isDisabled?: boolean;
    onClick?: () => void;
  }) => (
    <button type={props.type || 'button'} disabled={props.isDisabled} onClick={props.onClick}>
      {props.label}
    </button>
  ),
}));

import RegisterPage from './RegisterPage';

const sendTeacherApplySms = vi.fn();
const submitTeacherApplication = vi.fn();
const getTeacherApplicationStatus = vi.fn();

vi.mock('@qhxh/auth', () => ({
  authService: {
    sendTeacherApplySms: (...args: unknown[]) => sendTeacherApplySms(...args),
    submitTeacherApplication: (...args: unknown[]) => submitTeacherApplication(...args),
    getTeacherApplicationStatus: (...args: unknown[]) => getTeacherApplicationStatus(...args),
  },
}));

const pendingStatus = {
  status: 'pending' as const,
  realName: '李老师',
  phone: '13900000004',
  phoneMasked: '139****0004',
  subjects: ['IELTS'],
  existingUserAccount: false,
  canReapply: false,
};

describe('Teacher RegisterPage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    sendTeacherApplySms.mockReset();
    submitTeacherApplication.mockReset();
    getTeacherApplicationStatus.mockReset();
    sendTeacherApplySms.mockResolvedValue({
      expireSeconds: 300,
      intervalSeconds: 60,
      devCode: '135790',
    });
    submitTeacherApplication.mockResolvedValue({
      applicationToken: 'apply-token-1',
      status: 'pending',
    });
    getTeacherApplicationStatus.mockResolvedValue(pendingStatus);
  });

  it('submits an application and shows pending status', async () => {
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>,
    );

    await userEvent.type(screen.getByPlaceholderText('真实姓名'), '李老师');
    await userEvent.type(screen.getByPlaceholderText('11 位手机号'), '13900000004');
    await userEvent.click(screen.getByRole('button', { name: '获取验证码' }));
    await waitFor(() => expect(sendTeacherApplySms).toHaveBeenCalledWith({ phone: '13900000004' }));
    expect(await screen.findByDisplayValue('135790')).toBeInTheDocument();
    await userEvent.type(screen.getByPlaceholderText(/8-20位/), 'Teach1234');
    await userEvent.type(screen.getByPlaceholderText('再次输入密码'), 'Teach1234');
    await userEvent.type(screen.getByPlaceholderText(/多个科目用逗号分隔/), 'IELTS, A-Level');
    await userEvent.click(screen.getByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: '提交申请' }));

    await waitFor(() =>
      expect(submitTeacherApplication).toHaveBeenCalledWith({
        phone: '13900000004',
        smsCode: '135790',
        password: 'Teach1234',
        realName: '李老师',
        subjects: ['IELTS', 'A-Level'],
        intro: undefined,
        agreement: true,
      }),
    );
    expect(await screen.findByText('申请已提交，等待管理员审核。')).toBeInTheDocument();
    expect(getTeacherApplicationStatus).toHaveBeenCalledWith('apply-token-1');
    expect(localStorage.getItem('qhxh-teacher-apply-token')).toBe('apply-token-1');
  });

  it('shows rejection reason and allows re-submitting', async () => {
    localStorage.setItem('qhxh-teacher-apply-token', 'rejected-token');
    getTeacherApplicationStatus.mockResolvedValue({
      ...pendingStatus,
      status: 'rejected',
      rejectReason: '资料不完整',
      canReapply: true,
    });

    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('申请未通过。')).toBeInTheDocument();
    expect(screen.getByText(/资料不完整/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '修改并重新提交' }));
    expect(await screen.findByDisplayValue('李老师')).toBeInTheDocument();
    expect(screen.getByDisplayValue('13900000004')).toBeInTheDocument();
  });
});
