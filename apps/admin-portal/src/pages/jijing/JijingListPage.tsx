import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { JijingDetail } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

type JijingRow = JijingDetail & { id: number };

const SUBJECT_LABEL: Record<string, string> = {
  listening: '听力',
  reading: '阅读',
  writing: '写作',
  speaking: '口语',
};

export default function JijingListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<JijingRow>('jijing');

  const filtered = (list.data || []).filter(
    (item) =>
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.jijingId.includes(search),
  );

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
        placeholder="搜索标题 / ID"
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
          { key: 'jijingId', header: 'ID', render: (row) => row.jijingId },
          { key: 'title', header: '标题', render: (row) => row.title },
          {
            key: 'subject',
            header: '科目',
            render: (row) => (
              <Badge label={SUBJECT_LABEL[row.subject] || row.subject} variant="info" />
            ),
          },
          { key: 'examDate', header: '考试日', render: (row) => row.examDate },
          { key: 'year', header: '年份', render: (row) => row.year },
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
                {row.summary}
              </span>
            ),
          },
          { key: 'views', header: '浏览', render: (row) => row.viewCount },
        ]}
      />
    </Stack>
  );
}
