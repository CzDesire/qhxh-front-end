import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Stack, Text, TextInput } from '@qhxh/ui';
import { Plus, Search } from 'lucide-react';
import type { MaterialDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';

export default function MaterialListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<MaterialDto>('materials');

  const filtered = (list.data || []).filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={4} vAlign="center" justify="between">
        <Text type="display-2" as="h1">
          Material Management
        </Text>
        <Button
          label="Add"
          icon={<Plus size={16} />}
          onClick={() => navigate('/content/materials/new')}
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
        onEdit={(row) => navigate(`/content/materials/${row.id}/edit`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          { key: 'id', header: 'ID', render: (row) => row.id },
          { key: 'title', header: 'Title', render: (row) => row.title },
          { key: 'type', header: 'Type', render: (row) => row.fileType },
          {
            key: 'size',
            header: 'Size',
            render: (row) => `${(row.size / 1024 / 1024).toFixed(2)} MB`,
          },
          { key: 'downloads', header: 'Downloads', render: (row) => row.downloadCount },
        ]}
      />
    </Stack>
  );
}
