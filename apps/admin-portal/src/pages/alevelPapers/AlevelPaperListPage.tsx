import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { AlevelPaperListItem } from '@qhxh/types';
import { ALEVEL_SUBJECT_LABELS, ALEVEL_SEASON_LABELS } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

export default function AlevelPaperListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<AlevelPaperListItem>('alevel-papers');

  const filtered = (list.data || []).filter(
    (item) =>
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.paperNumber.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="A-Level 试卷管理"
        description="试卷 + 题目，对齐用户端练习与拍照批改"
        onCreate={() => navigate('/content/alevel-papers/new')}
      />

      <TextInput
        label="搜索"
        isLabelHidden
        placeholder="搜索标题 / 卷号"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onEdit={(row) => navigate(`/content/alevel-papers/${row.id}`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          { key: 'title', header: '标题', render: (row) => row.title },
          {
            key: 'subject',
            header: '科目',
            render: (row) => ALEVEL_SUBJECT_LABELS[row.subject] || row.subject,
          },
          { key: 'year', header: '年份', render: (row) => row.year },
          {
            key: 'season',
            header: '考季',
            render: (row) => ALEVEL_SEASON_LABELS[row.season] || row.season,
          },
          { key: 'paper', header: '卷号', render: (row) => row.paperNumber },
          { key: 'qcount', header: '题量', render: (row) => row.questionCount },
          { key: 'diff', header: '难度', render: (row) => row.difficulty },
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
            key: 'image',
            header: '图片作答',
            render: (row) =>
              row.allowsImageAnswer ? (
                <Badge label="允许" variant="info" />
              ) : (
                '-'
              ),
          },
        ]}
      />
    </Stack>
  );
}
