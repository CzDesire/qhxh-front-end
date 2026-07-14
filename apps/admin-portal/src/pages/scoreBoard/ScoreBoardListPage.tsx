import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Stack, Text, TextInput } from '@qhxh/ui';
import { Plus, Search } from 'lucide-react';
import type { ScoreBoardCaseDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';

export default function ScoreBoardListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<ScoreBoardCaseDto>('scoreBoard');

  const filtered = (list.data || []).filter((item) =>
    item.studentName.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={4} vAlign="center" justify="between">
        <Text type="display-2" as="h1">
          Score Board Management
        </Text>
        <Button
          label="Add"
          icon={<Plus size={16} />}
          onClick={() => navigate('/content/score-board/new')}
        />
      </Stack>

      <TextInput
        label="Search by student name"
        isLabelHidden
        placeholder="Search by student name"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onEdit={(row) => navigate(`/content/score-board/${row.id}/edit`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          { key: 'id', header: 'ID', render: (row) => row.id },
          { key: 'student', header: 'Student', render: (row) => row.studentName },
          { key: 'before', header: 'Before', render: (row) => row.beforeScore },
          { key: 'after', header: 'After', render: (row) => row.afterScore },
          { key: 'type', header: 'Exam Type', render: (row) => row.examType.toUpperCase() },
        ]}
      />
    </Stack>
  );
}
