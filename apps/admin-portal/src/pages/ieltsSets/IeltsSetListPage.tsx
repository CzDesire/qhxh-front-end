import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { IeltsSetAdminMeta } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

type IeltsSetRow = IeltsSetAdminMeta & {
  title?: string;
  setNo?: string;
  description?: string;
  sortOrder?: number;
};

function asBool(v: unknown): boolean {
  return v === true || v === 1 || v === '1' || v === 'true';
}

function subjectFlags(row: IeltsSetRow) {
  const parts = [
    row.hasListening ? '听' : null,
    row.hasReading ? '读' : null,
    row.hasWriting ? '写' : null,
    row.hasSpeaking ? '说' : null,
  ].filter(Boolean);
  return parts.length ? parts.join('/') : '未配置';
}

function setKey(row: IeltsSetRow) {
  return String(row.setId || row.setNo || row.id || '');
}

function difficultyStars(difficulty?: number) {
  const n = Math.min(5, Math.max(0, Number(difficulty) || 0));
  if (!n) return '-';
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

export default function IeltsSetListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { list, remove } = useContentCrud<IeltsSetRow>('ielts-sets');

  const filtered = (list.data || []).filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const hay = [
      item.setId,
      item.setNo,
      item.title,
      item.region,
      item.examType,
      item.description,
      String(item.id ?? ''),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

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
        placeholder="搜索 编号 / 标题 / 考区"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        onView={(row) => navigate(`/content/ielts-sets/${row.id}`)}
        onEdit={(row) => navigate(`/content/ielts-sets/${row.id}`)}
        onDelete={(id) => remove.mutateAsync(id)}
        columns={[
          {
            key: 'setId',
            header: '套题编号',
            render: (row) => setKey(row) || '-',
          },
          {
            key: 'title',
            header: '标题',
            render: (row) => row.title || setKey(row) || '-',
          },
          {
            key: 'examType',
            header: '类型',
            render: (row) => row.examType || 'Academic',
          },
          {
            key: 'region',
            header: '考区',
            render: (row) => row.region || '-',
          },
          {
            key: 'difficulty',
            header: '难度',
            render: (row) => difficultyStars(row.difficulty),
          },
          {
            key: 'free',
            header: '免费',
            render: (row) => {
              const free = asBool(row.isFree);
              return (
                <Badge label={free ? '免费' : '付费'} variant={free ? 'success' : 'neutral'} />
              );
            },
          },
          { key: 'subjects', header: '四科配置', render: (row) => subjectFlags(row) },
        ]}
      />
    </Stack>
  );
}
