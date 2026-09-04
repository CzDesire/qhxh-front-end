import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, EmptyState, Selector, Stack, Table, Text } from '@qhxh/ui';
import { proportional } from '@astryxdesign/core';
import type { TableColumn } from '@astryxdesign/core';
import type { SprintTaskDto, SprintTaskStatus } from '@qhxh/types';
import { PageHeader } from '../../features/teacher/components/PageHeader';
import { useSprintList } from '../../features/teacher/hooks/useSprint';
import { formatDateTime } from '../../features/teacher/utils/format';

type Row = SprintTaskDto & Record<string, unknown>;

const STATUS_LABEL: Record<SprintTaskStatus, string> = {
  pending_teacher: '待处理',
  in_progress: '处理中',
  answered: '已交答案',
  cancelled: '已取消',
};

const STATUS_VARIANT: Record<SprintTaskStatus, 'neutral' | 'warning' | 'success'> = {
  pending_teacher: 'neutral',
  in_progress: 'warning',
  answered: 'success',
  cancelled: 'neutral',
};

const FILTER_LABELS = ['进行中', '待处理', '处理中', '已交答案', '已取消'] as const;
const FILTER_VALUE: Record<(typeof FILTER_LABELS)[number], string> = {
  进行中: '',
  待处理: 'pending_teacher',
  处理中: 'in_progress',
  已交答案: 'answered',
  已取消: 'cancelled',
};
const FILTER_LABEL: Record<string, (typeof FILTER_LABELS)[number]> = {
  '': '进行中',
  pending_teacher: '待处理',
  in_progress: '处理中',
  answered: '已交答案',
  cancelled: '已取消',
};

export default function SprintListPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('');
  const list = useSprintList({ status: status || undefined, pageNum: 1, pageSize: 20 });
  const rows = (list.data?.rows || []) as Row[];

  const columns: TableColumn<Row>[] = [
    {
      key: 'title',
      header: '作业',
      width: proportional(1.6),
      renderCell: (row) => (
        <button
          type="button"
          onClick={() => navigate(`/sprint/${row.id}`)}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            color: 'inherit',
            cursor: 'pointer',
            font: 'inherit',
            textAlign: 'left',
            textDecoration: 'underline',
          }}
        >
          {row.title}
        </button>
      ),
    },
    {
      key: 'studentName',
      header: '学员',
      width: proportional(1),
      renderCell: (row) => row.studentName || '-',
    },
    {
      key: 'status',
      header: '状态',
      width: proportional(0.8),
      renderCell: (row) => (
        <Badge
          label={STATUS_LABEL[row.status] || row.status}
          variant={STATUS_VARIANT[row.status] || 'gray'}
        />
      ),
    },
    {
      key: 'createdAt',
      header: '创建时间',
      width: proportional(1.1),
      renderCell: (row) => formatDateTime(row.createdAt),
    },
    {
      key: 'actions',
      header: '',
      width: proportional(0.6),
      renderCell: (row) => (
        <Button
          label="查看"
          size="sm"
          variant="secondary"
          onClick={() => navigate(`/sprint/${row.id}`)}
        />
      ),
    },
  ];

  return (
    <Stack gap={4} padding={0}>
      <PageHeader title="满绩冲刺" description="学员指定给你的作业；下载原件后上传答案" />
      <Selector
        label="状态"
        isLabelHidden
        options={[...FILTER_LABELS]}
        value={FILTER_LABEL[status] || '进行中'}
        onChange={(label) => setStatus(FILTER_VALUE[label as keyof typeof FILTER_VALUE] ?? '')}
      />
      {list.isLoading ? (
        <Text type="supporting">加载中…</Text>
      ) : rows.length === 0 ? (
        <EmptyState title="暂无冲刺任务" />
      ) : (
        <Table columns={columns} data={rows} idKey="id" />
      )}
    </Stack>
  );
}
