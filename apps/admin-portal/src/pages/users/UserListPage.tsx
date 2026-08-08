import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { AdminUserDetailDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

type UserRow = AdminUserDetailDto & {
  id: number;
  createTime?: string;
  rawStatus?: string;
};

function normalizeUsers(rows: UserRow[] | undefined): UserRow[] {
  return (rows || []).map((row) => {
    const userId = Number(row.userId ?? row.id);
    const roles = Array.isArray(row.roles) ? row.roles.filter(Boolean) : [];
    const status =
      row.status === 'active' || row.status === 'disabled'
        ? row.status
        : row.rawStatus === '0' || String(row.status) === '0'
          ? 'active'
          : 'disabled';
    return {
      ...row,
      id: Number.isFinite(userId) ? userId : Number(row.id) || 0,
      userId: Number.isFinite(userId) ? userId : Number(row.id) || 0,
      userName: row.userName || '',
      nickName: row.nickName || '',
      roles,
      permissions: Array.isArray(row.permissions) ? row.permissions : [],
      status,
      createdAt: row.createdAt || row.createTime,
    };
  });
}

function membershipLabel(row: AdminUserDetailDto) {
  if (row.membership?.isActive) return '有效会员';
  const roles = row.roles || [];
  if (roles.includes('paid_user')) return '付费角色';
  return '免费';
}

function roleLabel(roles: string[] | undefined) {
  const list = roles || [];
  if (list.includes('superadmin') || list.includes('admin')) return '管理员';
  if (list.includes('teacher')) return '教师';
  if (list.includes('paid_user')) return '付费用户';
  if (list.includes('user')) return '普通用户';
  return list[0] || '-';
}

export default function UserListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list } = useContentCrud<UserRow>('users');

  const rows = normalizeUsers(list.data);
  const filtered = rows.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (item.userName || '').toLowerCase().includes(q) ||
      (item.nickName || '').toLowerCase().includes(q) ||
      String(item.userId ?? '').includes(q)
    );
  });

  return (
    <Stack gap={4} padding={0}>
      <PageHeader title="用户列表" description="查看用户、会员权益与 1v1 课时" />

      <TextInput
        label="搜索"
        isLabelHidden
        placeholder="搜索用户名 / 昵称 / ID"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onView={(row) => navigate(`/users/${row.userId}`)}
        onEdit={(row) => navigate(`/users/${row.userId}`)}
        columns={[
          { key: 'id', header: '用户 ID', render: (row) => row.userId },
          {
            key: 'avatar',
            header: '头像',
            render: (row) =>
              typeof row.avatar === 'string' && row.avatar ? (
                <img
                  src={row.avatar}
                  alt=""
                  style={{ height: 32, width: 32, borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                '-'
              ),
          },
          { key: 'userName', header: '用户名', render: (row) => row.userName || '-' },
          { key: 'nick', header: '昵称', render: (row) => row.nickName || '-' },
          {
            key: 'contact',
            header: '邮箱/手机',
            render: (row) => row.email || row.phonenumber || '-',
          },
          {
            key: 'role',
            header: '角色',
            render: (row) => <Badge label={roleLabel(row.roles)} variant="info" />,
          },
          {
            key: 'member',
            header: '会员状态',
            render: (row) => {
              const label = membershipLabel(row);
              return <Badge label={label} variant={label === '免费' ? 'neutral' : 'success'} />;
            },
          },
          {
            key: 'created',
            header: '注册时间',
            render: (row) => {
              const raw = row.createdAt || row.createTime;
              if (!raw) return '-';
              const d = new Date(raw);
              return Number.isNaN(d.getTime()) ? String(raw) : d.toLocaleDateString();
            },
          },
        ]}
      />
    </Stack>
  );
}
