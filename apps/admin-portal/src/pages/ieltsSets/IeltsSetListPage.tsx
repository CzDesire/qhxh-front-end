import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { IeltsSetAdminMeta } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

function subjectFlags(row: IeltsSetAdminMeta) {
  const parts = [
    row.hasListening ? '听' : null,
    row.hasReading ? '读' : null,
    row.hasWriting ? '写' : null,
    row.hasSpeaking ? '说' : null,
  ].filter(Boolean);
  return parts.length ? parts.join('/') : '未配置';
}

export default function IeltsSetListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<IeltsSetAdminMeta>('ielts-sets');

  const filtered = (list.data || []).filter(
    (item) =>
      item.setId.includes(search) ||
      item.region.includes(search) ||
      item.examType.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="雅思套题管理"
        description="管理单位是套题 Set，含元信息与四科内容"
        onCreate={() => navigate('/content/ielts-sets/new')}
      />

      <TextInput
        label="搜索"
        isLabelHidden
        placeholder="搜索 setId / 考区 / 类型"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onView={(row) => navigate(`/content/ielts-sets/${row.setId}`)}
        onEdit={(row) => navigate(`/content/ielts-sets/${row.setId}`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          { key: 'setId', header: '套题 ID', render: (row) => row.setId },
          { key: 'date', header: '日期', render: (row) => `${row.date} ${row.weekday}` },
          { key: 'examType', header: '类型', render: (row) => row.examType },
          { key: 'region', header: '考区', render: (row) => row.region },
          {
            key: 'difficulty',
            header: '难度',
            render: (row) => '★'.repeat(row.difficulty) + '☆'.repeat(5 - row.difficulty),
          },
          {
            key: 'free',
            header: '免费',
            render: (row) => (
              <Badge label={row.isFree ? '免费' : '付费'} variant={row.isFree ? 'success' : 'neutral'} />
            ),
          },
          { key: 'subjects', header: '四科配置', render: (row) => subjectFlags(row) },
        ]}
      />
    </Stack>
  );
}
