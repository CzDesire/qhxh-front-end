import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Stack, Text, TextInput } from '@qhxh/ui';
import { Plus, Search } from 'lucide-react';
import type { CarouselDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';

export default function CarouselListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<CarouselDto>('carousel');

  const filtered = (list.data || []).filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={4} vAlign="center" justify="between">
        <Text type="display-2" as="h1">
          Carousel Management
        </Text>
        <Button
          label="Add"
          icon={<Plus size={16} />}
          onClick={() => navigate('/content/carousel/new')}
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
        onEdit={(row) => navigate(`/content/carousel/${row.id}/edit`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          {
            key: 'id',
            header: 'ID',
            render: (row) => row.id,
          },
          {
            key: 'title',
            header: 'Title',
            render: (row) => row.title,
          },
          {
            key: 'image',
            header: 'Image',
            render: (row) =>
              row.imageUrl ? (
                <img
                  src={row.imageUrl}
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
            key: 'sort',
            header: 'Sort',
            render: (row) => row.sortOrder,
          },
          {
            key: 'status',
            header: 'Status',
            render: (row) => (row.isEnabled ? 'Enabled' : 'Disabled'),
          },
        ]}
      />
    </Stack>
  );
}
