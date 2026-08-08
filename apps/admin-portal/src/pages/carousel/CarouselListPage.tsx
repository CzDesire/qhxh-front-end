import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { CarouselDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

export default function CarouselListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<CarouselDto>('carousels');

  const filtered = (list.data || []).filter((item) =>
    (item.title || '').toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="轮播图管理"
        description="首页 Hero 轮播，对齐 CarouselDto"
        onCreate={() => navigate('/content/carousel/new')}
      />

      <TextInput
        label="按标题搜索"
        isLabelHidden
        placeholder="按标题搜索"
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
            key: 'image',
            header: '缩略图',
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
          { key: 'title', header: '标题', render: (row) => row.title },
          { key: 'subtitle', header: '副标题', render: (row) => row.subtitle || '-' },
          { key: 'cta', header: 'CTA', render: (row) => row.buttonText || '-' },
          { key: 'link', header: '链接', render: (row) => row.linkUrl || '-' },
          { key: 'sort', header: '排序', render: (row) => row.sortOrder },
          {
            key: 'status',
            header: '启用',
            render: (row) => (
              <Badge
                label={row.isEnabled ? '已启用' : '已停用'}
                variant={row.isEnabled ? 'success' : 'neutral'}
              />
            ),
          },
        ]}
      />
    </Stack>
  );
}
