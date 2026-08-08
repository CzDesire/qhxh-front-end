import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

/** 后端 QhxhJijing 实体投影 */
export type AdminJijingRow = {
  id: number;
  title: string;
  examType?: string;
  skill?: string;
  content?: string;
  summary?: string;
  source?: string;
  viewCount?: number;
  examDate?: string | null;
  sortOrder?: number;
  status?: string;
};

const SUBJECT_LABEL: Record<string, string> = {
  listening: '听力',
  reading: '阅读',
  writing: '写作',
  speaking: '口语',
};

function formatDate(v?: string | null) {
  if (!v) return '-';
  return String(v).slice(0, 10);
}

export default function JijingListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<AdminJijingRow>('jijing');

  const filtered = (list.data || []).filter((item) => {
    const q = search.toLowerCase();
    return (
      item.title?.toLowerCase().includes(q) ||
      String(item.id).includes(q) ||
      (item.skill || '').toLowerCase().includes(q)
    );
  });

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="机经管理"
        description="机经列表 / 详情，供给用户端 /ielts/jijing"
        onCreate={() => navigate('/content/jijing/new')}
      />

      <TextInput
        label="搜索"
        isLabelHidden
        placeholder="搜索标题 / ID / 科目"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onEdit={(row) => navigate(`/content/jijing/${row.id}/edit`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          { key: 'id', header: 'ID', render: (row) => row.id },
          { key: 'title', header: '标题', render: (row) => row.title },
          {
            key: 'skill',
            header: '科目',
            render: (row) => (
              <Badge label={SUBJECT_LABEL[row.skill || ''] || row.skill || '-'} variant="info" />
            ),
          },
          { key: 'examDate', header: '考试日', render: (row) => formatDate(row.examDate) },
          {
            key: 'summary',
            header: '摘要',
            render: (row) => (
              <span
                style={{
                  display: 'inline-block',
                  maxWidth: 220,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {row.summary || '-'}
              </span>
            ),
          },
          { key: 'views', header: '浏览', render: (row) => row.viewCount ?? 0 },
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
