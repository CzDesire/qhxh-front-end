import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BusinessError } from '@qhxh/api';
import {
  Button,
  DateInput,
  EmptyState,
  Selector,
  Stack,
  Table,
  Text,
  TextInput,
  Thinking,
} from '@qhxh/ui';
import type { DateInputProps, TableColumn } from '@astryxdesign/core';
import { proportional } from '@astryxdesign/core';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '../../features/teacher/components/PageHeader';
import { useTeacherAttempts } from '../../features/teacher/hooks/useTeacherIelts';
import type { TeacherAttemptRow } from '../../features/teacher/api/ieltsExamApi';
import {
  ATTEMPT_STATUS_OPTIONS,
  attemptKindLabel,
  attemptStatusLabel,
  calendarDayEpoch,
  examTypeLabel,
  formatDurationMs,
  formatEpochMs,
  teacherScoreValue,
} from '../../features/teacher/utils/ieltsExam';

type Row = TeacherAttemptRow & Record<string, unknown>;

const STATUS_LABEL: Record<string, string> = Object.fromEntries(
  ATTEMPT_STATUS_OPTIONS.map((option) => [option.value, option.label]),
);

function band(value: unknown): string {
  const number = teacherScoreValue(value);
  return number == null ? '-' : String(number);
}

export default function StudentIeltsPage() {
  const navigate = useNavigate();
  const { studentId = '' } = useParams<{ studentId: string }>();
  const [status, setStatus] = useState('');
  const [setId, setSetId] = useState('');
  const [fromDay, setFromDay] = useState('');
  const [toDay, setToDay] = useState('');

  const query = useMemo(
    () => ({
      studentId,
      status: status || undefined,
      setId: setId.trim() || undefined,
      from: fromDay ? (calendarDayEpoch(fromDay, false) ?? undefined) : undefined,
      to: toDay ? (calendarDayEpoch(toDay, true) ?? undefined) : undefined,
    }),
    [studentId, status, setId, fromDay, toDay],
  );

  const { data, error, isLoading, isFetching, refetch } = useTeacherAttempts(
    studentId ? query : null,
  );
  const rows = data ?? [];
  const studentName = rows.find((row) => row.studentName)?.studentName ?? null;

  const columns: TableColumn<Row>[] = [
    {
      key: 'setTitle',
      header: '套题',
      width: proportional(1.6),
      renderCell: (row) => row.setTitle || row.setId || '-',
    },
    {
      key: 'kind',
      header: '类型',
      width: proportional(0.7),
      renderCell: (row) => attemptKindLabel(row.kind),
    },
    {
      key: 'status',
      header: '状态',
      width: proportional(0.9),
      renderCell: (row) => (
        <Stack gap={0.5}>
          <Text type="body">{attemptStatusLabel(row.status)}</Text>
          {row.voidReason ? <Text type="supporting">{row.voidReason}</Text> : null}
        </Stack>
      ),
    },
    {
      key: 'submittedAt',
      header: '交卷时间',
      width: proportional(1.4),
      renderCell: (row) => formatEpochMs(row.submittedAt),
    },
    {
      key: 'duration',
      header: '用时',
      width: proportional(0.9),
      renderCell: (row) => formatDurationMs(row.durationMs) ?? '-',
    },
    {
      key: 'listening',
      header: '听力',
      width: proportional(0.6),
      renderCell: (row) => band(row.scores?.listening),
    },
    {
      key: 'reading',
      header: '阅读',
      width: proportional(0.6),
      renderCell: (row) => band(row.scores?.reading),
    },
    {
      key: 'writing',
      header: '写作',
      width: proportional(0.6),
      renderCell: (row) => band(row.scores?.writing),
    },
    {
      key: 'speaking',
      header: '口语',
      width: proportional(0.6),
      renderCell: (row) => band(row.scores?.speaking),
    },
    {
      key: 'overall',
      header: '总分',
      width: proportional(0.6),
      renderCell: (row) => band(row.scores?.overall),
    },
    {
      key: 'actions',
      header: '操作',
      width: proportional(0.7),
      renderCell: (row) => (
        <Button
          label="查看"
          size="sm"
          variant="secondary"
          onClick={() => navigate(`/progress/${studentId}/ielts/${row.attemptId}`)}
        />
      ),
    },
  ];

  if (!studentId) {
    return (
      <Stack gap={4} padding={0}>
        <PageHeader title="雅思记录" description="按学员查看雅思考试记录" />
        <EmptyState title="缺少学员 ID" isCompact />
        <Button label="返回学生进度" variant="secondary" onClick={() => navigate('/progress')} />
      </Stack>
    );
  }

  if (isLoading) return <Thinking variant="page" />;

  if (error) {
    return (
      <Stack gap={4} padding={0}>
        <Stack direction="horizontal" gap={3} vAlign="center">
          <Button
            label="返回"
            icon={<ArrowLeft size={16} />}
            variant="secondary"
            size="sm"
            isIconOnly
            onClick={() => navigate('/progress')}
          />
          <PageHeader title="雅思记录" description={`学员 ${studentId}`} />
        </Stack>
        <EmptyState title="无法查看该学员的雅思记录" />
        <Text type="body">{error instanceof BusinessError ? error.message : '请稍后重试'}</Text>
        <Button label="重试" variant="secondary" onClick={() => void refetch()} />
      </Stack>
    );
  }

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center">
        <Button
          label="返回"
          icon={<ArrowLeft size={16} />}
          variant="secondary"
          size="sm"
          isIconOnly
          onClick={() => navigate('/progress')}
        />
        <PageHeader
          title="雅思记录"
          description={`${studentName ?? '学员'}${studentName ? ` · ${studentId}` : studentId}`}
        />
      </Stack>

      <Stack direction="horizontal" gap={3} vAlign="end" wrap="wrap">
        <Selector
          label="状态"
          options={ATTEMPT_STATUS_OPTIONS.map((option) => option.label)}
          value={STATUS_LABEL[status] ?? '全部状态'}
          onChange={(label) => {
            const found = ATTEMPT_STATUS_OPTIONS.find((option) => option.label === label);
            setStatus(found?.value ?? '');
          }}
        />
        <TextInput
          label="套题 ID"
          placeholder="全部套题"
          value={setId}
          onChange={setSetId}
          style={{ maxWidth: 160 }}
        />
        <DateInput
          label="交卷起"
          value={(fromDay || undefined) as DateInputProps['value']}
          onChange={(value) => setFromDay(value ?? '')}
        />
        <DateInput
          label="交卷止"
          value={(toDay || undefined) as DateInputProps['value']}
          onChange={(value) => setToDay(value ?? '')}
        />
        <Button
          label={isFetching ? '刷新中' : '刷新'}
          size="sm"
          variant="ghost"
          isDisabled={isFetching}
          onClick={() => void refetch()}
        />
      </Stack>

      <Text type="supporting" color="secondary">
        共 {rows.length} 条，按交卷时间倒序
      </Text>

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
          emptyState={<EmptyState title="暂无雅思考试记录" isCompact />}
        />
      </div>

      <Text type="supporting" color="secondary">
        {rows.some((row) => examTypeLabel(row.examType))
          ? `考试类型：${Array.from(
              new Set(rows.map((row) => examTypeLabel(row.examType)).filter(Boolean)),
            ).join('、')}`
          : '分数为模拟分，不是雅思官方成绩'}
      </Text>
    </Stack>
  );
}
