import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { CourseDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

export default function CourseListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<CourseDto>('courses');

  const filtered = (list.data || []).filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="课程目录管理"
        description="对齐用户端 /courses 目录卡片"
        onCreate={() => navigate('/content/courses/new')}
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
        onEdit={(row) => navigate(`/content/courses/${row.id}/edit`)}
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
          { key: 'category', header: '分类', render: (row) => row.category || '-' },
          { key: 'format', header: '形态', render: (row) => row.format || '-' },
          { key: 'teacher', header: '教师', render: (row) => row.teacherName || '-' },
          { key: 'level', header: '难度', render: (row) => row.level || '-' },
          {
            key: 'free',
            header: '免费',
            render: (row) => (
              <Badge
                label={row.isFree ? '免费' : '付费'}
                variant={row.isFree ? 'success' : 'neutral'}
              />
            ),
          },
          {
            key: 'status',
            header: '状态',
            render: (row) => row.status || (row.isPublic ? 'published' : 'draft'),
          },
        ]}
      />
    </Stack>
  );
}
