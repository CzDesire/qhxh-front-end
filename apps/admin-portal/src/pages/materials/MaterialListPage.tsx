import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { MaterialDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';
import { contentPaths } from '../../routes/contentPaths';

function formatSize(bytes: number) {
  if (!bytes) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export default function MaterialListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<MaterialDto>('materials');

  const filtered = (list.data || []).filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="教辅资料管理"
        description="PDF / 音视频 / 图片资料"
        onCreate={() => navigate(contentPaths.materialsNew)}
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
        onEdit={(row) => navigate(contentPaths.materialsEdit(row.id))}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          { key: 'title', header: '标题', render: (row) => row.title },
          { key: 'type', header: '类型', render: (row) => row.fileType },
          { key: 'subject', header: '科目', render: (row) => row.subject || '-' },
          { key: 'size', header: '大小', render: (row) => formatSize(row.size) },
          { key: 'downloads', header: '下载次数', render: (row) => row.downloadCount },
          {
            key: 'status',
            header: '状态',
            render: (row) => (
              <Badge
                label={row.status === false ? '下线' : '上线'}
                variant={row.status === false ? 'neutral' : 'success'}
              />
            ),
          },
        ]}
      />
    </Stack>
  );
}
