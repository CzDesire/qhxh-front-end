import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  EmptyState,
  Stack,
  TabList,
  Table,
  TextInput,
} from '@qhxh/ui';
import { Tab } from '@astryxdesign/core';
import { Search } from 'lucide-react';
import { proportional, pixel } from '@astryxdesign/core';
import type { TableColumn } from '@astryxdesign/core';
import type { HomeworkSubmissionDto } from '@qhxh/types';
import { PageHeader } from '../../features/teacher/components/PageHeader';
import {
  useCompletedGrading,
  usePendingGrading,
} from '../../features/teacher/hooks/useGrading';
import { formatDateTime, formatDueAt } from '../../features/teacher/utils/format';

type Row = HomeworkSubmissionDto & Record<string, unknown>;
type TabKey = 'pending' | 'completed';

export default function GradingListPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabKey>('pending');
  const [search, setSearch] = useState('');

  const pending = usePendingGrading({ search: search || undefined });
  const completed = useCompletedGrading({ search: search || undefined });

  const active = tab === 'pending' ? pending : completed;
  const rows = (active.data?.rows || []) as Row[];

  const pendingColumns: TableColumn<Row>[] = [
    {
      key: 'studentName',
      header: '学员',
      width: proportional(1),
      renderCell: (row) => row.studentName,
    },
    {
      key: 'homeworkTitle',
      header: '作业',
      width: proportional(1.2),
      renderCell: (row) => row.homeworkTitle || '-',
    },
    {
      key: 'subject',
      header: '科目',
      width: proportional(0.8),
      renderCell: (row) => row.subject || '-',
    },
    {
      key: 'submittedAt',
      header: '提交时间',
      width: proportional(1.1),
      renderCell: (row) => formatDateTime(row.submittedAt),
    },
    {
      key: 'dueAt',
      header: '截止',
      width: proportional(1.1),
      renderCell: (row) => formatDueAt(row.dueAt),
    },
    {
      key: 'actions',
      header: '操作',
      width: pixel(120),
      renderCell: (row) => (
        <Button
          label="开始批改"
          size="sm"
          onClick={() => navigate(`/grading/${row.id}`)}
        />
      ),
    },
  ];

  const completedColumns: TableColumn<Row>[] = [
    {
      key: 'studentName',
      header: '学员',
      width: proportional(1),
      renderCell: (row) => row.studentName,
    },
    {
      key: 'homeworkTitle',
      header: '作业',
      width: proportional(1.2),
      renderCell: (row) => row.homeworkTitle || '-',
    },
    {
      key: 'score',
      header: '得分',
      width: proportional(0.8),
      renderCell: (row) => (row.score != null ? row.score : '-'),
    },
    {
      key: 'submittedAt',
      header: '批改时间',
      width: proportional(1.1),
      renderCell: (row) => formatDateTime(row.submittedAt),
    },
    {
      key: 'actions',
      header: '操作',
      width: pixel(100),
      renderCell: (row) => (
        <Button
          label="查看"
          size="sm"
          variant="secondary"
          onClick={() => navigate(`/grading/${row.id}`)}
        />
      ),
    },
  ];

  return (
    <Stack gap={4} padding={0}>
      <PageHeader title="批改中心" description="作业提交批改（练习复核将在 P1 加入）" />

      <Stack direction="horizontal" gap={3} vAlign="center" justify="between" wrap="wrap">
        <TabList value={tab} onChange={(v) => setTab(v as TabKey)}>
          <Tab
            value="pending"
            label={`待批改${pending.data ? ` (${pending.data.total})` : ''}`}
          />
          <Tab
            value="completed"
            label={`已批改${completed.data ? ` (${completed.data.total})` : ''}`}
          />
        </TabList>
        <TextInput
          label="搜索"
          isLabelHidden
          placeholder="搜索学员或作业标题"
          value={search}
          onChange={setSearch}
          startIcon={<Search size={16} />}
          style={{ maxWidth: 320 }}
        />
      </Stack>

      <div
        style={{
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--color-background-100)',
        }}
      >
        <Table
          data={rows}
          columns={tab === 'pending' ? pendingColumns : completedColumns}
          idKey="id"
          emptyState={
            <EmptyState
              title={
                active.isLoading
                  ? 'Thinking · 深度思考中'
                  : tab === 'pending'
                    ? '暂无待批改'
                    : '暂无已批改记录'
              }
              isCompact
            />
          }
        />
      </div>
    </Stack>
  );
}
