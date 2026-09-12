import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { CourseCollectionDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';
import { contentPaths } from '../../routes/contentPaths';

export default function CollectionListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<CourseCollectionDto>('course-collections');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (list.data || []).filter((item) => (q ? item.title.toLowerCase().includes(q) : true));
  }, [list.data, search]);

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="视频合集"
        description="把多条视频编成系列。用户端可按合集筛选，播放页支持选集"
        createLabel="新建合集"
        onCreate={() => navigate(contentPaths.collectionsNew)}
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
        onEdit={(row) => navigate(contentPaths.collectionsEdit(row.id))}
        onDelete={(id) => remove.mutateAsync(id)}
        emptyTitle="还没有合集"
        columns={[
          {
            key: 'cover',
            header: '封面',
            render: (row) =>
              row.coverUrl ? (
                <img
                  src={row.coverUrl}
                  alt=""
                  style={{
                    height: 40,
                    width: 72,
                    objectFit: 'cover',
                    borderRadius: 'var(--radius-element)',
                  }}
                />
              ) : (
                '-'
              ),
          },
          { key: 'title', header: '标题', render: (row) => row.title },
          {
            key: 'episodes',
            header: '集数',
            render: (row) => String(row.episodeCount ?? 0),
          },
          {
            key: 'status',
            header: '状态',
            render: (row) => {
              const published = row.status === 'published' || row.isPublic;
              return (
                <Badge
                  label={published ? '已上架' : '草稿'}
                  variant={published ? 'success' : 'neutral'}
                />
              );
            },
          },
        ]}
      />
    </Stack>
  );
}
