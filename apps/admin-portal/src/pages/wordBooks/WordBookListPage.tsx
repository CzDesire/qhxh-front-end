import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { WordBookDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

export default function WordBookListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<WordBookDto>('word-books');

  const filtered = (list.data || []).filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="单词书管理"
        description="词书与单词，供给用户端词汇学习"
        onCreate={() => navigate('/content/word-books/new')}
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
        onView={(row) => navigate(`/content/word-books/${row.id}`)}
        onEdit={(row) => navigate(`/content/word-books/${row.id}`)}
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
          { key: 'name', header: '词书名', render: (row) => row.name },
          { key: 'category', header: '分类', render: (row) => row.category || '-' },
          { key: 'count', header: '词数', render: (row) => row.wordCount },
          {
            key: 'desc',
            header: '描述',
            render: (row) => row.description || '-',
          },
        ]}
      />
    </Stack>
  );
}
