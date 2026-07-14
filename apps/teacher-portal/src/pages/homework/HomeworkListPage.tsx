import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Stack, Text, TextInput, Token } from '@qhxh/ui';
import { Plus, Search } from 'lucide-react';
import { CrudTable } from '../../features/teacher/components/CrudTable';
import { useTeacherCrud } from '../../features/teacher/hooks/useTeacherCrud';

interface Homework {
  id: number;
  title: string;
  className: string;
  subject: string;
  deadline: string;
  status: 'published' | 'draft';
}

export default function HomeworkListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useTeacherCrud<Homework>('homework');

  const filtered = (list.data || []).filter(
    (item) =>
      item.title.includes(search) ||
      item.className.includes(search) ||
      item.subject.includes(search),
  );

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={4} vAlign="center" justify="between">
        <Text type="display-2" as="h1">
          作业发布
        </Text>
        <Button
          label="发布作业"
          icon={<Plus size={16} />}
          onClick={() => navigate('/homework/new')}
        />
      </Stack>

      <TextInput
        label="搜索作业、班级或科目"
        isLabelHidden
        placeholder="搜索作业、班级或科目"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onEdit={(row) => navigate(`/homework/${row.id}/edit`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          { key: 'title', header: '作业名称', render: (row) => row.title },
          { key: 'className', header: '班级', render: (row) => row.className },
          { key: 'subject', header: '科目', render: (row) => row.subject },
          { key: 'deadline', header: '截止时间', render: (row) => row.deadline },
          {
            key: 'status',
            header: '状态',
            render: (row) =>
              row.status === 'published' ? (
                <Token label="已发布" color="green" size="sm" />
              ) : (
                <Token label="草稿" color="gray" size="sm" />
              ),
          },
        ]}
      />
    </Stack>
  );
}
