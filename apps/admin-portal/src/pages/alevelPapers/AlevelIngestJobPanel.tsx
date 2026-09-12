import { Button, ProgressBar, Stack, Text } from '@qhxh/ui';

export type IngestJobView = {
  id?: number;
  jobId?: string;
  paperId?: number;
  status: string;
  phase?: string;
  phaseLabel?: string;
  progress?: number;
  message?: string;
  currentFile?: number;
  totalFiles?: number;
  fileName?: string;
  count?: number;
  committed?: boolean;
  mock?: boolean;
  warnings?: string[];
  errorMsg?: string;
  duplicate?: boolean;
  accepted?: boolean;
  active?: boolean;
  questions?: Record<string, unknown>[];
};

export function isIngestActive(status?: string) {
  return status === 'queued' || status === 'running' || status === 'cancelling';
}

export function ingestAppliedKey(paperId: number) {
  return `qhxh-alevel-ingest-applied-${paperId}`;
}

function statusColor(status: string) {
  if (status === 'done') return 'var(--geist-green-700, #28a948)';
  if (status === 'failed') return 'var(--geist-red-700, #fc0035)';
  if (status === 'cancelled' || status === 'cancelling') return 'var(--geist-gray-700, #666)';
  return 'var(--geist-blue-700, #2563eb)';
}

function statusText(job: IngestJobView) {
  switch (job.status) {
    case 'queued':
      return '排队中';
    case 'running':
      return '进行中';
    case 'cancelling':
      return '正在停止';
    case 'cancelled':
      return '已取消';
    case 'done':
      return '已完成';
    case 'failed':
      return '失败';
    default:
      return job.status;
  }
}

export function AlevelIngestJobPanel({
  job,
  cancelling,
  showApply,
  onCancel,
  onApply,
}: {
  job: IngestJobView;
  cancelling?: boolean;
  showApply?: boolean;
  onCancel?: () => void;
  onApply?: () => void;
}) {
  if (!job || job.status === 'idle') return null;
  const active = isIngestActive(job.status);
  const progress = Math.max(
    0,
    Math.min(100, Number(job.progress ?? (job.status === 'done' ? 100 : 0))),
  );
  const fileBit =
    job.totalFiles && job.totalFiles > 0
      ? ` · 文件 ${job.currentFile ?? 0}/${job.totalFiles}${job.fileName ? `（${job.fileName}）` : ''}`
      : '';

  return (
    <Stack
      gap={2}
      style={{
        border: '1px solid var(--geist-gray-200, #e5e5e5)',
        borderRadius: 8,
        padding: '12px 14px',
        background: 'var(--geist-gray-50, #fafafa)',
      }}
    >
      <Stack
        direction="horizontal"
        hAlign="between"
        vAlign="center"
        gap={2}
        style={{ flexWrap: 'wrap' }}
      >
        <Text type="label" weight="medium">
          切图任务
        </Text>
        <Text type="supporting" style={{ color: statusColor(job.status) }}>
          {statusText(job)}
          {job.phaseLabel && active ? ` · ${job.phaseLabel}` : ''}
          {job.count != null && job.status === 'done' ? ` · ${job.count} 题` : ''}
          {job.mock ? ' · mock' : ''}
        </Text>
      </Stack>

      {active && <ProgressBar value={progress} max={100} />}

      <Text type="supporting" color="secondary">
        {(job.message || job.errorMsg || job.phaseLabel || '处理中') + fileBit}
      </Text>

      {job.warnings && job.warnings.length > 0 && (
        <Text type="supporting" color="secondary">
          警告：{job.warnings.slice(0, 4).join('；')}
          {job.warnings.length > 4 ? '…' : ''}
        </Text>
      )}

      <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
        {active && onCancel && (
          <Button
            label={cancelling || job.status === 'cancelling' ? '正在取消…' : '取消任务'}
            variant="secondary"
            size="sm"
            isDisabled={cancelling || job.status === 'cancelling'}
            isLoading={cancelling}
            onClick={onCancel}
          />
        )}
        {showApply && onApply && (
          <Button label="载入草稿到编辑器" variant="primary" size="sm" onClick={onApply} />
        )}
      </Stack>
    </Stack>
  );
}
