import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BusinessError } from '@qhxh/api';
import { usePermissionStore } from '@qhxh/auth';
import { Badge, Button, EmptyState, Selector, Stack, Table, Text, Thinking } from '@qhxh/ui';
import type { TableColumn } from '@astryxdesign/core';
import { pixel, proportional } from '@astryxdesign/core';
import { PageHeader } from '../../features/teacher/components/PageHeader';
import { markInboxRowsSeen } from '../../features/teacher/hooks/useInboxSeen';
import { useTeacherInbox } from '../../features/teacher/hooks/useTeacherIelts';
import {
  INBOX_FILTER_OPTIONS,
  attemptKindLabel,
  attemptStatusLabel,
  formatEpochMs,
  inboxReasonLabel,
} from '../../features/teacher/utils/ieltsExam';
import type { TeacherInboxRow } from '../../features/teacher/api/ieltsExamApi';

type Row = TeacherInboxRow & Record<string, unknown>;

const FILTER_LABEL: Record<string, string> = Object.fromEntries(
  INBOX_FILTER_OPTIONS.map((option) => [option.value, option.label]),
);

const REASON_VARIANT: Record<string, 'warning' | 'error' | 'info' | 'neutral'> = {
  new: 'info',
  score_failed: 'error',
  voice_invalid: 'warning',
  writing_below_6: 'warning',
  high_variance: 'warning',
  possible_proxy: 'warning',
};

export default function InboxPage() {
  const navigate = useNavigate();
  const [reason, setReason] = useState('');
  const user = usePermissionStore((state) => state.user);
  const { data, error, isLoading, isFetching, refetch } = useTeacherInbox();

  const rows = useMemo(
    () => (data?.rows ?? []).filter((row) => !reason || row.reason === reason),
    [data?.rows, reason],
  );

  // 打开待看列表即视为看过当前展示的行，侧边栏徽标随之清零。
  useEffect(() => {
    markInboxRowsSeen(user?.userId, rows);
  }, [user?.userId, rows]);

  const columns: TableColumn<Row>[] = [
    {
      key: 'studentName',
      header: '学员',
      width: proportional(1, { minWidth: 100 }),
      renderCell: (row) => row.studentName || row.studentId || '-',
    },
    {
      key: 'setTitle',
      header: '套题',
      width: proportional(1.6, { minWidth: 160 }),
      renderCell: (row) => row.setTitle || row.setId || '-',
    },
    {
      key: 'kind',
      header: '类型',
      width: proportional(0.7, { minWidth: 70 }),
      renderCell: (row) => attemptKindLabel(row.kind),
    },
    {
      key: 'status',
      header: '状态',
      width: proportional(0.8, { minWidth: 80 }),
      renderCell: (row) => attemptStatusLabel(row.status),
    },
    {
      key: 'submittedAt',
      header: '交卷时间',
      width: proportional(1.3, { minWidth: 150 }),
      renderCell: (row) => formatEpochMs(row.submittedAt),
    },
    {
      key: 'reason',
      header: '待看原因',
      width: proportional(1.1, { minWidth: 110 }),
      renderCell: (row) => (
        <Badge
          label={inboxReasonLabel(row.reason)}
          variant={REASON_VARIANT[row.reason] ?? 'neutral'}
        />
      ),
    },
    {
      key: 'actions',
      header: '操作',
      width: pixel(90),
      renderCell: (row) => (
        <Button
          label="查看"
          size="sm"
          variant="secondary"
          onClick={() => navigate(`/progress/${row.studentId}/ielts/${row.attemptId}`)}
        />
      ),
    },
  ];

  if (isLoading) return <Thinking variant="page" />;

  if (error) {
    return (
      <Stack gap={4} padding={0}>
        <PageHeader
          title="雅思待看"
          description="已绑定学员 24 小时内的新交卷、判分失败、录音无效、低分作文和口语复核信号"
        />
        <EmptyState title="加载失败" />
        <Text type="body">{error instanceof BusinessError ? error.message : '请稍后重试'}</Text>
        <Button label="重试" variant="secondary" onClick={() => void refetch()} />
      </Stack>
    );
  }

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="雅思待看"
        description="已绑定学员 24 小时内的新交卷、判分失败、录音无效、低分作文和口语复核信号"
      />

      <Stack direction="horizontal" gap={3} vAlign="center" wrap="wrap">
        <Selector
          label="待看原因"
          isLabelHidden
          options={INBOX_FILTER_OPTIONS.map((option) => option.label)}
          value={FILTER_LABEL[reason] ?? '全部待看'}
          onChange={(label) => {
            const found = INBOX_FILTER_OPTIONS.find((option) => option.label === label);
            setReason(found?.value ?? '');
          }}
        />
        <Text type="supporting" color="secondary">
          共 {data?.count ?? 0} 条{reason ? `，当前筛选 ${rows.length} 条` : ''}，按交卷时间倒序
        </Text>
        <Button
          label={isFetching ? '刷新中' : '刷新'}
          size="sm"
          variant="ghost"
          isDisabled={isFetching}
          onClick={() => void refetch()}
        />
      </Stack>

      <div
        className="qhxh-table-frame"
        style={{
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--color-background-surface)',
        }}
      >
        <Table<Row>
          data={rows as Row[]}
          columns={columns}
          idKey="attemptId"
          emptyState={<EmptyState title={reason ? '该原因下暂无待看' : '暂无待看'} isCompact />}
        />
      </div>
    </Stack>
  );
}
