import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';
import { contentPaths } from '../../routes/contentPaths';

/** 后端词书实体（title）+ UI 展示 name */
export type AdminWordBookRow = {
  id: number;
  title?: string;
  name?: string;
  description?: string;
  wordCount?: number;
  category?: string;
  coverUrl?: string;
  sortOrder?: number;
  status?: string;
};

function displayName(row: AdminWordBookRow) {
  return row.name || row.title || `词书 #${row.id}`;
}

export default function WordBookListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<AdminWordBookRow>('word-books');

  const rows = (list.data || []).map((r) => ({ ...r, name: displayName(r) }));
  const filtered = rows.filter((item) =>
    displayName(item).toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="单词书管理"
        description="词书与单词，供给用户端 /ielts/vocabulary"
        onCreate={() => navigate(contentPaths.toolsWordBooksNew)}
      />

      <TextInput
        label="搜索"
        isLabelHidden
        placeholder="搜索词书名"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onView={(row) => navigate(contentPaths.toolsWordBook(row.id))}
        onEdit={(row) => navigate(contentPaths.toolsWordBook(row.id))}
        onDelete={(id) => remove.mutateAsync(id)}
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
                    width: 40,
                    objectFit: 'cover',
                    borderRadius: 'var(--radius-element)',
                  }}
                />
              ) : (
                '-'
              ),
          },
          { key: 'name', header: '词书名', render: (row) => displayName(row) },
          { key: 'category', header: '分类', render: (row) => row.category || '-' },
          { key: 'count', header: '词数', render: (row) => row.wordCount ?? 0 },
          {
            key: 'desc',
            header: '描述',
            render: (row) => row.description || '-',
          },
          {
            key: 'status',
            header: '状态',
            render: (row) => (
              <Badge
                label={row.status === '1' ? '下线' : '上线'}
                variant={row.status === '1' ? 'neutral' : 'success'}
              />
            ),
          },
        ]}
      />
    </Stack>
  );
}
