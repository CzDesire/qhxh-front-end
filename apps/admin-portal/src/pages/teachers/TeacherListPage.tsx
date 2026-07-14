import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Stack, Text, TextInput } from '@qhxh/ui';
import { Plus, Search } from 'lucide-react';
import type { TeacherDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';

export default function TeacherListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<TeacherDto>('teachers');

  const filtered = (list.data || []).filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={4} vAlign="center" justify="between">
        <Text type="display-2" as="h1">
          Teacher Management
        </Text>
        <Button
          label="Add"
          icon={<Plus size={16} />}
          onClick={() => navigate('/content/teachers/new')}
        />
      </Stack>

      <TextInput
        label="Search by name"
        isLabelHidden
        placeholder="Search by name"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onEdit={(row) => navigate(`/content/teachers/${row.id}/edit`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          { key: 'id', header: 'ID', render: (row) => row.id },
          { key: 'name', header: 'Name', render: (row) => row.name },
          {
            key: 'avatar',
            header: 'Avatar',
            render: (row) =>
              row.avatar ? (
                <img
                  src={row.avatar}
                  alt=""
                  style={{
                    height: 40,
                    width: 40,
                    borderRadius: '50%',
                    objectFit: 'cover',
                  }}
                />
              ) : (
                '-'
              ),
          },
          { key: 'title', header: 'Title', render: (row) => row.title || '-' },
          {
            key: 'intro',
            header: 'Introduction',
            render: (row) => (
              <span
                style={{
                  display: 'inline-block',
                  maxWidth: 320,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {row.introduction || '-'}
              </span>
            ),
          },
        ]}
      />
    </Stack>
  );
}
