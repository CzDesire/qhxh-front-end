import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@qhxh/ui', () => ({
  Badge: (props: { label?: string }) => <span>{props.label}</span>,
  Button: (props: {
    label?: string;
    onClick?: () => void;
    isDisabled?: boolean;
    type?: 'button' | 'submit';
  }) => (
    <button type={props.type || 'button'} disabled={props.isDisabled} onClick={props.onClick}>
      {props.label}
    </button>
  ),
  Card: ({ children }: { children?: unknown }) => <div>{children as never}</div>,
  Dialog: ({ isOpen, children }: { isOpen?: boolean; children?: unknown }) =>
    isOpen ? <div>{children as never}</div> : null,
  Grid: ({ children }: { children?: unknown }) => <div>{children as never}</div>,
  Selector: (props: { options?: string[]; value?: string; onChange?: (v: string) => void }) => (
    <select value={props.value} onChange={(e) => props.onChange?.(e.target.value)}>
      {(props.options || []).map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  ),
  Stack: ({ children }: { children?: unknown }) => <div>{children as never}</div>,
  Text: ({ children }: { children?: unknown }) => <p>{children as never}</p>,
  TextArea: (props: { value?: string; onChange?: (v: string) => void; placeholder?: string }) => (
    <textarea
      placeholder={props.placeholder}
      value={props.value}
      onChange={(e) => props.onChange?.(e.target.value)}
    />
  ),
  TextInput: (props: { value?: string; onChange?: (v: string) => void; placeholder?: string }) => (
    <input
      placeholder={props.placeholder}
      value={props.value}
      onChange={(e) => props.onChange?.(e.target.value)}
    />
  ),
}));

vi.mock('../../features/content/components/CrudTable', () => ({
  CrudTable: (props: {
    data: Array<{ id: number; realName: string }>;
    extraActions?: (row: { id: number; realName: string }) => React.ReactNode;
  }) => (
    <div>
      {props.data.map((row) => (
        <div key={row.id}>
          <span>{row.realName}</span>
          {props.extraActions?.(row)}
        </div>
      ))}
    </div>
  ),
}));

vi.mock('../../features/content/components/PageHeader', () => ({
  PageHeader: (props: { title: string }) => <h1>{props.title}</h1>,
}));

const fetchTeacherApplications = vi.fn();
const fetchTeacherApplication = vi.fn();
const updateTeacherApplication = vi.fn();
const approveTeacherApplication = vi.fn();
const rejectTeacherApplication = vi.fn();

vi.mock('../../features/people/api/peopleApi', () => ({
  fetchTeacherApplications: (...args: unknown[]) => fetchTeacherApplications(...args),
  fetchTeacherApplication: (...args: unknown[]) => fetchTeacherApplication(...args),
  updateTeacherApplication: (...args: unknown[]) => updateTeacherApplication(...args),
  approveTeacherApplication: (...args: unknown[]) => approveTeacherApplication(...args),
  rejectTeacherApplication: (...args: unknown[]) => rejectTeacherApplication(...args),
}));

import TeacherApplicationListPage from './TeacherApplicationListPage';

const row = {
  id: 1,
  phone: '13900000004',
  realName: '李老师',
  subjects: ['IELTS'],
  status: 'pending' as const,
  existingUserAccount: false,
};

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <TeacherApplicationListPage />
    </QueryClientProvider>,
  );
}

describe('TeacherApplicationListPage', () => {
  beforeEach(() => {
    fetchTeacherApplications.mockReset();
    fetchTeacherApplication.mockReset();
    updateTeacherApplication.mockReset();
    approveTeacherApplication.mockReset();
    rejectTeacherApplication.mockReset();
    fetchTeacherApplications.mockResolvedValue({ rows: [row], total: 1 });
    fetchTeacherApplication.mockResolvedValue(row);
    approveTeacherApplication.mockResolvedValue({
      applicationId: 1,
      userId: '100',
      userName: 't13900000004',
    });
  });

  it('lists pending applications and approves one', async () => {
    renderPage();

    expect(await screen.findByText('教师注册审核')).toBeInTheDocument();
    expect(await screen.findByText('李老师')).toBeInTheDocument();
    expect(screen.getByText('待审核')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '通过' }));
    await userEvent.click(screen.getByRole('button', { name: '确认通过' }));

    await waitFor(() => expect(approveTeacherApplication).toHaveBeenCalledWith(1));
    expect(await screen.findByText(/已通过审核/)).toBeInTheDocument();
  });
});
