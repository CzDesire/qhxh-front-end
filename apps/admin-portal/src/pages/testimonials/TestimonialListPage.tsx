import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { TestimonialDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

export default function TestimonialListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<TestimonialDto>('testimonials');

  const filtered = (list.data || []).filter(
    (item) =>
      (item.nickname || '').toLowerCase().includes(search.toLowerCase()) ||
      (item.content || '').toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="学员评价管理"
        description="首页口碑评价卡片（与提分案例拆分）"
        onCreate={() => navigate('/content/testimonials/new')}
      />

      <TextInput
        label="搜索"
        isLabelHidden
        placeholder="搜索昵称或内容"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onEdit={(row) => navigate(`/content/testimonials/${row.id}/edit`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          { key: 'nickname', header: '昵称', render: (row) => row.nickname },
          { key: 'rating', header: '星级', render: (row) => `${row.rating} ★` },
          { key: 'course', header: '课程', render: (row) => row.courseName || '-' },
          {
            key: 'content',
            header: '评价',
            render: (row) => (
              <span
                style={{
                  display: 'inline-block',
                  maxWidth: 280,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {row.content}
              </span>
            ),
          },
          { key: 'sort', header: '排序', render: (row) => row.sortOrder ?? '-' },
          {
            key: 'enabled',
            header: '状态',
            render: (row) => (
              <Badge
                label={row.isEnabled === false ? '下线' : '上线'}
                variant={row.isEnabled === false ? 'neutral' : 'success'}
              />
            ),
          },
        ]}
      />
    </Stack>
  );
}
