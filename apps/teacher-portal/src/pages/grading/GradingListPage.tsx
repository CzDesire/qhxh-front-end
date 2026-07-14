import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Stack, Text, TextInput, Token } from '@qhxh/ui';
import { Plus, Search } from 'lucide-react';
import { CrudTable } from '../../features/teacher/components/CrudTable';
import { useTeacherCrud } from '../../features/teacher/hooks/useTeacherCrud';

interface GradingTask {
  id: number;
  studentName: string;
  className: string;
  module: string;
  title: string;
  status: 'pending' | 'graded';
  submittedAt: string;
}

export default function GradingListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useTeacherCrud<GradingTask>('grading');

  const filtered = (list.data || []).filter(
    (item) =>
      item.studentName.includes(search) ||
      item.title.includes(search) ||
      item.className.includes(search),
  );

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={4} vAlign="center" justify="between">
        <Text type="display-2" as="h1">
          作业 / 试卷批改
        </Text>
        <Button label="新增" icon={<Plus size={16} />} onClick={() => navigate('/grading/new')} />
      </Stack>

      <TextInput
        label="搜索学生、班级或题目"
        isLabelHidden
        placeholder="搜索学生、班级或题目"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onEdit={(row) => navigate(`/grading/${row.id}`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          { key: 'studentName', header: '学生', render: (row) => row.studentName },
          { key: 'className', header: '班级', render: (row) => row.className },
          { key: 'module', header: '模块', render: (row) => row.module },
          { key: 'title', header: '题目', render: (row) => row.title },
          {
            key: 'status',
            header: '状态',
            render: (row) =>
              row.status === 'graded' ? (
                <Token label="已批改" color="gray" size="sm" />
              ) : (
                <Token label="待批改" color="green" size="sm" />
              ),
          },
          { key: 'submittedAt', header: '提交时间', render: (row) => row.submittedAt },
        ]}
      />
    </Stack>
  );
}
