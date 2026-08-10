import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Stack, Text, TextInput } from '@qhxh/ui';
import { FileEdit, Search } from 'lucide-react';
import type { AlevelPaperListItem } from '@qhxh/types';
import { ALEVEL_SUBJECT_LABELS, ALEVEL_SEASON_LABELS } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

export default function AlevelPaperListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<AlevelPaperListItem>('alevel-papers');

  const filtered = (list.data || []).filter((item) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    const title = String(item.title ?? '').toLowerCase();
    const paperNumber = String(item.paperNumber ?? '').toLowerCase();
    return title.includes(q) || paperNumber.includes(q);
  });

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="A-Level 试卷管理"
        description="先维护试卷元数据，再在每行点击「录入题目」做 AI 解析 / 人工编辑"
        onCreate={() => navigate('/content/alevel-papers/new')}
      />

      <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
        <Button
          label="批量导入季考 PDF"
          variant="secondary"
          size="sm"
          onClick={() => navigate('/content/alevel-papers/batch-import')}
        />
      </Stack>

      <Text type="supporting" color="secondary">
        路径：内容管理 → A-Level 试卷 → 操作列「录入题目」。CIE
        一季多卷（qp_11/12/…）请用「批量导入」。
      </Text>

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
        extraActions={(row) => (
          <Button
            label="录入题目"
            icon={<FileEdit size={14} />}
            variant="secondary"
            size="sm"
            onClick={() => navigate(`/content/alevel-papers/${row.id}/questions`)}
          />
        )}
        columns={[
          { key: 'title', header: '标题', render: (row) => row.title || `试卷 #${row.id}` },
          {
            key: 'subject',
            header: '科目',
            render: (row) =>
              ALEVEL_SUBJECT_LABELS[row.subject as keyof typeof ALEVEL_SUBJECT_LABELS] ||
              row.subject ||
              '-',
          },
          { key: 'year', header: '年份', render: (row) => row.year ?? '-' },
          {
            key: 'season',
            header: '考季',
            render: (row) =>
              ALEVEL_SEASON_LABELS[row.season as keyof typeof ALEVEL_SEASON_LABELS] ||
              row.season ||
              '-',
          },
          { key: 'paper', header: '卷号', render: (row) => row.paperNumber || '-' },
          { key: 'qcount', header: '题量', render: (row) => row.questionCount ?? '-' },
          { key: 'diff', header: '难度', render: (row) => row.difficulty ?? '-' },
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
            render: (row) => (row.allowsImageAnswer ? <Badge label="允许" variant="info" /> : '-'),
          },
        ]}
      />
    </Stack>
  );
}
