import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';
import { fetchTeachers, updateTeacherStatus } from '../../features/people/api/peopleApi';
import { SignedThumb } from '../../features/content/components/SignedThumb';

export default function TeacherListPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');

  const list = useQuery({
    queryKey: ['admin', 'people', 'teachers', search],
    queryFn: () => fetchTeachers({ q: search || undefined, pageSize: 200 }),
  });

  const toggleStatus = useMutation({
    mutationFn: ({ userId, status }: { userId: number; status: 'active' | 'inactive' }) =>
      updateTeacherStatus(userId, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'people', 'teachers'] }),
  });

  const rows = useMemo(() => list.data?.rows || [], [list.data]);

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="教师管理"
        description="教师账号、档案与首页名师展示"
        onCreate={() => navigate('/people/teachers/new')}
      />

      <TextInput
        label="搜索"
        isLabelHidden
        placeholder="搜索姓名 / 用户名 / 手机 / ID"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={rows}
        onView={(row) => navigate(`/people/teachers/${row.userId}`)}
        onEdit={(row) => navigate(`/people/teachers/${row.userId}`)}
        columns={[
          { key: 'id', header: '用户 ID', render: (row) => row.userId },
          {
            key: 'avatar',
            header: '头像',
            render: (row) =>
              row.avatarUrl || row.avatar ? (
                <SignedThumb src={row.avatarUrl || row.avatar} width={40} height={40} />
              ) : (
                '-'
              ),
          },
          { key: 'userName', header: '账号', render: (row) => row.userName },
          { key: 'name', header: '展示名', render: (row) => row.displayName },
          { key: 'title', header: '职称', render: (row) => row.title || '-' },
          {
            key: 'subjects',
            header: '科目',
            render: (row) => (row.subjects?.length ? row.subjects.join('、') : '-'),
          },
          {
            key: 'home',
            header: '首页展示',
            render: (row) => (
              <Badge
                label={row.showOnHome ? '是' : '否'}
                variant={row.showOnHome ? 'success' : 'neutral'}
              />
            ),
          },
          {
            key: 'status',
            header: '状态',
            render: (row) => (
              <Badge
                label={row.status === 'active' ? '启用' : '停用'}
                variant={row.status === 'active' ? 'success' : 'neutral'}
              />
            ),
          },
          {
            key: 'students',
            header: '绑定学员',
            render: (row) => row.studentCount ?? 0,
          },
          {
            key: 'actions',
            header: '快捷',
            render: (row) => (
              <button
                type="button"
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#006bff',
                  cursor: 'pointer',
                  padding: 0,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleStatus.mutate({
                    userId: row.userId,
                    status: row.status === 'active' ? 'inactive' : 'active',
                  });
                }}
              >
                {row.status === 'active' ? '停用' : '启用'}
              </button>
            ),
          },
        ]}
      />
    </Stack>
  );
}
