import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Stack, Text, TextInput } from '@qhxh/ui';
import { Plus, Search } from 'lucide-react';
import type { CourseDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';

export default function CourseListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<CourseDto>('courses');

  const filtered = (list.data || []).filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={4} vAlign="center" justify="between">
        <Text type="display-2" as="h1">
          Course Management
        </Text>
        <Button
          label="Add"
          icon={<Plus size={16} />}
          onClick={() => navigate('/content/courses/new')}
        />
      </Stack>

      <TextInput
        label="Search by title"
        isLabelHidden
        placeholder="Search by title"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onEdit={(row) => navigate(`/content/courses/${row.id}/edit`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          { key: 'id', header: 'ID', render: (row) => row.id },
          { key: 'title', header: 'Title', render: (row) => row.title },
          {
            key: 'cover',
            header: 'Cover',
            render: (row) =>
              row.coverUrl ? (
                <img
                  src={row.coverUrl}
                  alt=""
                  style={{
                    height: 40,
                    width: 80,
                    objectFit: 'cover',
                    borderRadius: 'var(--radius-element)',
                  }}
                />
              ) : (
                '-'
              ),
          },
          {
            key: 'teacher',
            header: 'Teacher',
            render: (row) => row.teacherName || row.teacherId || '-',
          },
          { key: 'public', header: 'Public', render: (row) => (row.isPublic ? 'Yes' : 'No') },
        ]}
      />
    </Stack>
  );
}
