import { useState } from 'react';
import { Stack, TextInput } from '@qhxh/ui';
import { Search } from 'lucide-react';
import type { AdminLogDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { CrudTable } from '../../features/content/components/CrudTable';
import { PageHeader } from '../../features/content/components/PageHeader';

export default function LogsPage() {
  const [search, setSearch] = useState('');
  const { list } = useContentCrud<AdminLogDto>('logs');

  const filtered = (list.data || []).filter(
    (item) =>
      item.action.toLowerCase().includes(search.toLowerCase()) ||
      item.operatorName.includes(search) ||
      item.targetType.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Stack gap={4} padding={0}>
      <PageHeader title="操作日志" description="审计：时间、管理员、动作、目标、详情、IP" />

      <TextInput
        label="搜索"
        isLabelHidden
        placeholder="搜索动作 / 操作人 / 目标类型"
        value={search}
        onChange={setSearch}
        startIcon={<Search size={16} />}
        style={{ maxWidth: 384 }}
      />

      <CrudTable
        loading={list.isLoading}
        data={filtered}
        columns={[
          {
            key: 'time',
            header: '时间',
            render: (row) => new Date(row.createdAt).toLocaleString(),
          },
          { key: 'operator', header: '管理员', render: (row) => row.operatorName },
          { key: 'action', header: '动作', render: (row) => row.action },
          {
            key: 'target',
            header: '目标',
            render: (row) => `${row.targetType}#${row.targetId}`,
          },
          {
            key: 'detail',
            header: '详情',
            render: (row) => (
              <span
                style={{
                  display: 'inline-block',
                  maxWidth: 240,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {row.detail || '-'}
              </span>
            ),
          },
          { key: 'ip', header: 'IP', render: (row) => row.ip || '-' },
        ]}
      />
    </Stack>
  );
}
