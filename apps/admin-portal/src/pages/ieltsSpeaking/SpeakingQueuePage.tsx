import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BusinessError } from '@qhxh/api';
import {
  Badge,
  Button,
  Card,
  Dialog,
  EmptyState,
  Grid,
  Selector,
  Stack,
  StatCard,
  Table,
  Text,
  TextArea,
  Thinking,
} from '@qhxh/ui';
import type { TableColumn } from '@astryxdesign/core';
import { pixel, proportional } from '@astryxdesign/core';
import { PageHeader } from '../../features/content/components/PageHeader';
import { apiClient } from '../../lib/api';

interface QueueRow {
  attemptId: string;
  userId: string | null;
  studentName: string | null;
  status: string;
  jobStatus: string;
  failureReason: string | null;
  attemptNo: number | null;
  updatedAt: number | null;
  band: number | null;
  costMicros: number | null;
  timedOut: boolean;
}

type Row = QueueRow & Record<string, unknown>;

interface QueueData {
  pending: number;
  running: number;
  failed: number;
  timedOut: number;
  rows: QueueRow[];
}

const QUEUE_URL = '/api/v1/admin/ielts/speaking/queue';
/** 现有管理端路径带双 ielts：POST /api/v1/admin/ielts/ielts/attempts/{id}/...，不要改它。 */
const ATTEMPT_URL = '/api/v1/admin/ielts/ielts/attempts';

const FILTER_OPTIONS = [
  { value: '', label: '全部' },
  { value: 'pending', label: '待判 pending' },
  { value: 'running', label: '判分中 running' },
  { value: 'failed', label: '失败 failed' },
];

const STATUS_LABEL: Record<string, string> = {
  pending: '待判',
  running: '判分中',
  failed: '失败',
  succeeded: '已出分',
  cancelled: '已取消',
  // attempt 状态（§8.8 queue rows 的 status 是场次状态）
  submitted: '已交卷',
  scoring: '评分中',
  scored: '已出分',
  score_failed: '评分失败',
  in_progress: '进行中',
  voided: '已作废',
};

function asRecord(raw: unknown): Record<string, unknown> {
  return raw != null && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
}

function asNumber(raw: unknown): number | null {
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
}

function asId(raw: unknown): string | null {
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw);
  return null;
}

function asText(raw: unknown): string | null {
  return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
}

function asRow(raw: unknown): QueueRow | null {
  const row = asRecord(raw);
  const attemptId = asId(row.attemptId);
  if (!attemptId) return null;
  return {
    attemptId,
    userId: asId(row.userId),
    studentName: asText(row.studentName),
    status: typeof row.status === 'string' ? row.status : '',
    jobStatus: typeof row.jobStatus === 'string' ? row.jobStatus : '',
    failureReason: asText(row.failureReason),
    attemptNo: asNumber(row.attemptNo),
    updatedAt: asNumber(row.updatedAt),
    band: asNumber(row.band),
    costMicros: asNumber(row.costMicros),
    timedOut: row.timedOut === true,
  };
}

function asQueue(raw: unknown): QueueData {
  const row = asRecord(raw);
  const rows = Array.isArray(row.rows)
    ? row.rows.flatMap((item) => {
        const mapped = asRow(item);
        return mapped ? [mapped] : [];
      })
    : [];
  return {
    pending: asNumber(row.pending) ?? 0,
    running: asNumber(row.running) ?? 0,
    failed: asNumber(row.failed) ?? 0,
    timedOut: asNumber(row.timedOut) ?? 0,
    rows,
  };
}

function errorText(error: unknown, fallback: string): string {
  if (error instanceof BusinessError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function formatEpoch(value: number | null): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function bandText(value: number | null): string {
  return value == null ? '—' : String(value);
}

/** costMicros 是微单位；页面只展示到 4 位小数，空值不补 0。 */
function costText(value: number | null): string {
  if (value == null) return '—';
  return `¥${(value / 1_000_000).toFixed(4)}`;
}

function statusLabel(status: string): string {
  return STATUS_LABEL[status] ?? status ?? '—';
}

export default function SpeakingQueuePage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [voidTarget, setVoidTarget] = useState<QueueRow | null>(null);
  const [voidReason, setVoidReason] = useState('');

  const query = useQuery({
    queryKey: ['admin', 'ielts-speaking', 'queue'],
    queryFn: async () => asQueue(await apiClient.get(QUEUE_URL)),
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'ielts-speaking', 'queue'] });
  };

  const rescore = useMutation({
    mutationFn: async (attemptId: string) =>
      apiClient.post(`${ATTEMPT_URL}/${encodeURIComponent(attemptId)}/rescore`),
    onSuccess: () => {
      setNotice('已重新入队，稍后刷新查看最新状态');
      refresh();
    },
    onError: (error) => setNotice(errorText(error, '重跑评分失败')),
  });

  const voidAttempt = useMutation({
    mutationFn: async ({ attemptId, reason }: { attemptId: string; reason: string }) =>
      apiClient.post(`${ATTEMPT_URL}/${encodeURIComponent(attemptId)}/void`, { reason }),
    onSuccess: () => {
      setVoidTarget(null);
      setVoidReason('');
      setNotice('已作废该场次');
      refresh();
    },
    onError: (error) => setNotice(errorText(error, '作废失败')),
  });

  const rows = useMemo(() => {
    const all = query.data?.rows ?? [];
    return status ? all.filter((row) => row.jobStatus === status) : all;
  }, [query.data?.rows, status]);

  const openReport = (row: QueueRow) => {
    if (!row.userId) {
      setNotice('该场次缺少 userId，无法打开学员场次页');
      return;
    }
    window.open(
      `/people/students/${encodeURIComponent(row.userId)}/ielts`,
      '_blank',
      'noopener,noreferrer',
    );
  };

  const reasonValid = voidReason.trim().length > 0 && voidReason.trim().length <= 500;

  const columns: TableColumn<Row>[] = [
    {
      key: 'attemptId',
      header: 'attemptId',
      width: proportional(0.9, { minWidth: 90 }),
      renderCell: (row) => row.attemptId,
    },
    {
      key: 'studentName',
      header: '学员',
      width: proportional(1, { minWidth: 100 }),
      renderCell: (row) => row.studentName || row.userId || '—',
    },
    {
      key: 'status',
      header: '状态',
      width: proportional(0.9, { minWidth: 100 }),
      renderCell: (row) => (
        <Stack direction="horizontal" gap={1} vAlign="center" wrap="wrap">
          <Badge
            label={statusLabel(row.status)}
            variant={
              row.jobStatus === 'failed'
                ? 'error'
                : row.jobStatus === 'running' || row.jobStatus === 'pending'
                  ? 'info'
                  : 'neutral'
            }
          />
          {row.timedOut ? <Badge label="超时" variant="warning" /> : null}
        </Stack>
      ),
    },
    {
      key: 'failureReason',
      header: '失败原因',
      width: proportional(1.4, { minWidth: 140 }),
      renderCell: (row) => row.failureReason || '—',
    },
    {
      key: 'band',
      header: 'band',
      width: pixel(70),
      renderCell: (row) => bandText(row.band),
    },
    {
      key: 'costMicros',
      header: '成本',
      width: pixel(100),
      renderCell: (row) => costText(row.costMicros),
    },
    {
      key: 'updatedAt',
      header: '更新时间',
      width: proportional(1.2, { minWidth: 150 }),
      renderCell: (row) => formatEpoch(row.updatedAt),
    },
    {
      key: 'actions',
      header: '操作',
      width: pixel(250),
      renderCell: (row) => (
        <Stack direction="horizontal" gap={1} wrap="wrap">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            label="重跑评分"
            isDisabled={rescore.isPending || voidAttempt.isPending}
            onClick={() => {
              setNotice(null);
              rescore.mutate(row.attemptId);
            }}
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            label="作废"
            isDisabled={
              rescore.isPending ||
              voidAttempt.isPending ||
              row.status === 'voided' ||
              row.status === 'cancelled'
            }
            onClick={() => {
              setNotice(null);
              setVoidReason('');
              setVoidTarget(row);
            }}
          />
          <Button
            type="button"
            size="sm"
            variant="ghost"
            label="查看报告"
            onClick={() => openReport(row)}
          />
        </Stack>
      ),
    },
  ];

  if (query.isLoading) return <Thinking variant="page" label="加载口语评分队列…" />;

  if (query.isError) {
    return (
      <Stack gap={4} padding={0}>
        <PageHeader title="口语场次" description="实时口语评分失败与复核队列" />
        <EmptyState title="加载失败" />
        <Text type="body">{errorText(query.error, '请稍后重试')}</Text>
        <Button label="重试" variant="secondary" onClick={() => void query.refetch()} />
      </Stack>
    );
  }

  const data = query.data;
  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="口语场次"
        description="实时口语评分队列：待判、判分中、失败、超时和成本。重跑与作废沿用现有管理端接口。"
      />

      <Grid columns={{ minWidth: 140, max: 4 }} gap={3}>
        <StatCard title="待判 pending" value={data?.pending ?? 0} />
        <StatCard title="判分中 running" value={data?.running ?? 0} />
        <StatCard title="失败 failed" value={data?.failed ?? 0} />
        <StatCard title="超时 timedOut" value={data?.timedOut ?? 0} />
      </Grid>

      <Stack direction="horizontal" gap={3} vAlign="center" wrap="wrap">
        <Selector
          label="状态筛选"
          isLabelHidden
          options={FILTER_OPTIONS}
          value={status}
          onChange={(value) => setStatus(value)}
        />
        <Text type="supporting" color="secondary">
          共 {data?.rows.length ?? 0} 条{status ? `，当前筛选 ${rows.length} 条` : ''}
          ，按更新时间倒序
        </Text>
        <Button
          label={query.isFetching ? '刷新中' : '刷新'}
          size="sm"
          variant="ghost"
          isDisabled={query.isFetching}
          onClick={() => void query.refetch()}
        />
      </Stack>

      {notice ? (
        <Card padding={3}>
          <Text type="body">{notice}</Text>
        </Card>
      ) : null}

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
          emptyState={
            <EmptyState title={status ? '该状态下暂无口语场次' : '暂无口语场次'} isCompact />
          }
        />
      </div>

      <Text type="supporting" color="secondary">
        重跑评分只接受已出分或判分失败的场次；作废保留场次与录音，仅停止计分并取消未完成任务。
      </Text>

      <Dialog
        isOpen={voidTarget != null}
        onOpenChange={(open) => {
          if (!open) setVoidTarget(null);
        }}
        purpose="info"
      >
        <Stack gap={4} padding={4}>
          <Stack gap={1}>
            <Text type="large">作废该口语场次？</Text>
            <Text type="supporting">
              作废后场次和录音保留，只停止计分并取消未完成的评分任务。原因必填 1–500 字。
            </Text>
          </Stack>
          <TextArea
            label="作废原因"
            value={voidReason}
            onChange={setVoidReason}
            rows={3}
            placeholder="必填，1–500 字"
            isDisabled={voidAttempt.isPending}
          />
          <Text type="supporting">{voidReason.trim().length}/500</Text>
          <Stack direction="horizontal" gap={2} justify="end">
            <Button
              type="button"
              label="取消"
              variant="ghost"
              isDisabled={voidAttempt.isPending}
              onClick={() => setVoidTarget(null)}
            />
            <Button
              type="button"
              label="确认作废"
              variant="destructive"
              isDisabled={!reasonValid || voidAttempt.isPending}
              isLoading={voidAttempt.isPending}
              onClick={() => {
                if (!voidTarget || !reasonValid) return;
                voidAttempt.mutate({ attemptId: voidTarget.attemptId, reason: voidReason.trim() });
              }}
            />
          </Stack>
        </Stack>
      </Dialog>
    </Stack>
  );
}
