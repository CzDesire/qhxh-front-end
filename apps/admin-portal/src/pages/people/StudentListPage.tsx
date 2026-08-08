import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Badge, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';
import { fetchStudents } from '../../features/people/api/peopleApi';

export default function StudentListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const list = useQuery({
    queryKey: ['admin', 'people', 'students', search],
    queryFn: () => fetchStudents({ q: search || undefined, pageSize: 200 }),
  });

  const rows = useMemo(() => list.data?.rows || [], [list.data]);

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="学生管理"
        description="学员档案、会员权益与 1v1 课时入口"
        onCreate={() => navigate('/people/students/new')}
      />

      <TextInput
        label="搜索"
        isLabelHidden
        placeholder="搜索姓名 / 用户名 / 学号 / 手机"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={rows}
        onView={(row) => navigate(`/people/students/${row.userId}`)}
        onEdit={(row) => navigate(`/people/students/${row.userId}`)}
        columns={[
          { key: 'id', header: '用户 ID', render: (row) => row.userId },
          { key: 'userName', header: '账号', render: (row) => row.userName },
          {
            key: 'name',
            header: '姓名',
            render: (row) => row.realName || row.displayName || row.nickName || '-',
          },
          { key: 'exam', header: '目标考试', render: (row) => row.targetExam || '-' },
          {
            key: 'member',
            header: '会员',
            render: (row) => (
              <Badge
                label={row.membership?.isActive ? '有效' : '无'}
                variant={row.membership?.isActive ? 'success' : 'neutral'}
              />
            ),
          },
          {
            key: 'hours',
            header: '剩余课时',
            render: (row) => row.hours?.remainingHours ?? 0,
          },
          {
            key: 'status',
            header: '状态',
            render: (row) => <Badge label={row.status} variant="info" />,
          },
          {
            key: 'teachers',
            header: '绑定教师',
            render: (row) => row.teacherCount ?? 0,
          },
        ]}
      />
    </Stack>
  );
}
