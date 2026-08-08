import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { ScoreBoardCaseDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

export default function ScoreBoardListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<ScoreBoardCaseDto>('score-cases');

  const filtered = (list.data || []).filter((item) =>
    (item.studentName || '').toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="提分案例管理"
        description="考试提分故事（雅思 band / A-Level 分数），非录取 Offer"
        onCreate={() => navigate('/content/score-board/new')}
      />

      <TextInput
        label="按学生名搜索"
        isLabelHidden
        placeholder="按学生名搜索"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onEdit={(row) => navigate(`/content/score-board/${row.id}/edit`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          { key: 'student', header: '学生', render: (row) => row.studentName },
          {
            key: 'type',
            header: '考试类型',
            render: (row) => (
              <Badge
                label={row.examType === 'ielts' ? '雅思' : 'A-Level'}
                variant={row.examType === 'ielts' ? 'info' : 'success'}
              />
            ),
          },
          { key: 'subject', header: '科目', render: (row) => row.subject || '-' },
          { key: 'before', header: '提分前', render: (row) => row.beforeScore },
          { key: 'after', header: '提分后', render: (row) => row.afterScore },
          {
            key: 'delta',
            header: '提升',
            render: (row) => {
              const delta = Number(row.afterScore) - Number(row.beforeScore);
              return delta >= 0 ? `+${delta}` : String(delta);
            },
          },
          { key: 'date', header: '考试日期', render: (row) => row.testDate || '-' },
          {
            key: 'comment',
            header: '评语',
            render: (row) => row.comment || row.description || '-',
          },
        ]}
      />
    </Stack>
  );
}
