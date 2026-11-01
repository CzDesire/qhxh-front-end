import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BusinessError } from '@qhxh/api';
import { Banner, Button, Card, ProgressBar, Stack, Text } from '@qhxh/ui';
import {
  IELTS_PDF_MAX_BYTES,
  applyPdfIngest,
  cancelPdfIngest,
  fetchLatestPdfIngest,
  fetchPdfIngestJob,
  fetchPdfIngestPackage,
  isPdfIngestActive,
  reportJumpPath,
  submitPdfIngest,
  type IeltsPdfIngestStatus,
  type IeltsPdfIngestView,
} from '../../features/content/api/ieltsPdfIngest';
import { uploadOssFile } from '../../features/content/api/ossUpload';
import { IeltsPdfReport } from './IeltsPdfReport';

type NoticeStatus = 'info' | 'error' | 'success';

interface Notice {
  status: NoticeStatus;
  title: string;
  description?: string;
}

function isPdfFileName(name: string): boolean {
  return /\.pdf$/i.test(name.trim());
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${Math.round(bytes)} B`;
}

function errorText(error: unknown): string {
  if (error instanceof BusinessError) return error.message || `请求失败（${error.code}）`;
  if (error instanceof Error) return error.message || '请求失败';
  return '请求失败';
}

function statusText(status: IeltsPdfIngestStatus): string {
  switch (status) {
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
      return '未开始';
  }
}

function statusColor(status: IeltsPdfIngestStatus): string {
  if (status === 'done') return 'var(--geist-green-700, #28a948)';
  if (status === 'failed') return 'var(--geist-red-700, #fc0035)';
  if (status === 'cancelled' || status === 'cancelling') return 'var(--geist-gray-700, #666)';
  return 'var(--geist-blue-700, #2563eb)';
}

function formatPackageJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
}

/**
 * 雅思真题 PDF 自动解析面板。
 * 流程：上传 PDF → 提交解析任务 → 每 3s 轮询 → 查看报告 → 手动载入草稿（不发布）。
 */
export function IeltsPdfIngestPanel({
  setId,
  disabled = false,
  onApplied,
}: {
  setId: number;
  disabled?: boolean;
  onApplied?: () => void;
}) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [job, setJob] = useState<IeltsPdfIngestView | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadSeq, setReloadSeq] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [uploadPercent, setUploadPercent] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [applying, setApplying] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pollError, setPollError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [packageOpen, setPackageOpen] = useState(false);
  const [packageLoading, setPackageLoading] = useState(false);
  const [packageData, setPackageData] = useState<unknown>(undefined);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setJob(null);
    setNotice(null);
    setPollError(null);
    setFile(null);
    setPickerOpen(false);
    setPackageOpen(false);
    setPackageData(undefined);
    void fetchLatestPdfIngest(setId)
      .then((view) => {
        if (!cancelled) setJob(view);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setJob(null);
          setNotice({ status: 'error', title: `读取解析状态失败：${errorText(error)}` });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [setId, reloadSeq]);

  const pollJobId = job && isPdfIngestActive(job.status) ? job.jobId : '';

  useEffect(() => {
    if (!pollJobId) return;
    let cancelled = false;
    let inFlight = false;
    const tick = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const view = await fetchPdfIngestJob(setId, pollJobId);
        if (!cancelled) {
          setJob(view);
          setPollError(null);
          if (!isPdfIngestActive(view.status)) setNotice(null);
        }
      } catch (error: unknown) {
        if (!cancelled) setPollError(errorText(error));
      } finally {
        inFlight = false;
      }
    };
    const timer = window.setInterval(() => {
      void tick();
    }, 3000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [setId, pollJobId]);

  const status: IeltsPdfIngestStatus = job?.status ?? 'idle';
  const active = job != null && isPdfIngestActive(job.status);
  const busy = submitting || cancelling || applying;
  const canAct = !disabled && !busy;
  const showPicker = !loading && (status === 'idle' || pickerOpen);

  const pickFile = () => {
    if (!canAct) return;
    inputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = event.target.files?.[0] ?? null;
    event.target.value = '';
    setNotice(null);
    if (!next) return;
    if (!isPdfFileName(next.name)) {
      setFile(null);
      setNotice({ status: 'error', title: '只支持 PDF 文件（后缀 .pdf）' });
      return;
    }
    if (next.size > IELTS_PDF_MAX_BYTES) {
      setFile(null);
      setNotice({
        status: 'error',
        title: `文件超过 50MB（当前 ${formatBytes(next.size)}），请压缩后重试`,
      });
      return;
    }
    setFile(next);
  };

  const runSubmit = async () => {
    setNotice(null);
    if (!file) {
      setNotice({ status: 'error', title: '请先选择 PDF 文件' });
      return;
    }
    if (!isPdfFileName(file.name)) {
      setNotice({ status: 'error', title: '只支持 PDF 文件（后缀 .pdf）' });
      return;
    }
    if (file.size > IELTS_PDF_MAX_BYTES) {
      setNotice({ status: 'error', title: '文件超过 50MB，请压缩后重试' });
      return;
    }
    setSubmitting(true);
    setUploadPercent(0);
    try {
      const uploaded = await uploadOssFile(file, {
        onProgress: (percent) => setUploadPercent(percent),
      });
      setUploadPercent(100);
      const view = await submitPdfIngest(setId, {
        fileUrl: uploaded.url,
        fileName: uploaded.fileName || file.name,
      });
      setJob(view);
      setFile(null);
      setPickerOpen(false);
      setPackageOpen(false);
      setPackageData(undefined);
      setNotice({
        status: 'info',
        title:
          view.message ||
          (view.duplicate ? '该套题已有解析任务在运行，不能重复提交' : '解析任务已提交，正在处理…'),
      });
    } catch (error: unknown) {
      setNotice({ status: 'error', title: `提交解析失败：${errorText(error)}` });
    } finally {
      setSubmitting(false);
      setUploadPercent(null);
    }
  };

  const runCancel = async () => {
    if (!job?.jobId) return;
    setCancelling(true);
    try {
      const view = await cancelPdfIngest(setId, job.jobId);
      setJob(view);
      setNotice({ status: 'info', title: '已请求取消，等待任务停止…' });
    } catch (error: unknown) {
      setNotice({ status: 'error', title: `取消任务失败：${errorText(error)}` });
    } finally {
      setCancelling(false);
    }
  };

  const runApply = async () => {
    if (!job?.jobId) return;
    setApplying(true);
    try {
      const result = await applyPdfIngest(setId, job.jobId, 'upsert');
      setJob((prev) =>
        prev ? { ...prev, applied: true, appliedAt: result.appliedAt, applyResult: result } : prev,
      );
      setNotice(null);
      onApplied?.();
    } catch (error: unknown) {
      setNotice({ status: 'error', title: `载入草稿失败：${errorText(error)}` });
    } finally {
      setApplying(false);
    }
  };

  const togglePackage = async () => {
    if (!job?.jobId) return;
    if (packageOpen) {
      setPackageOpen(false);
      return;
    }
    if (packageData !== undefined) {
      setPackageOpen(true);
      return;
    }
    setPackageLoading(true);
    try {
      const data = await fetchPdfIngestPackage(setId, job.jobId);
      setPackageData(data);
      setPackageOpen(true);
    } catch (error: unknown) {
      setNotice({ status: 'error', title: `读取解析包失败：${errorText(error)}` });
    } finally {
      setPackageLoading(false);
    }
  };

  const appliedFailures = job?.applied
    ? (job.applyResult?.readiness.failures ?? job.readiness?.failures ?? [])
    : [];

  return (
    <Card padding={6}>
      <Stack gap={3}>
        <Stack
          direction="horizontal"
          gap={2}
          vAlign="center"
          justify="between"
          style={{ flexWrap: 'wrap' }}
        >
          <Text type="large">从 PDF 解析</Text>
          <Text type="supporting" style={{ color: statusColor(status) }}>
            {loading ? '读取中…' : statusText(status)}
          </Text>
        </Stack>

        <Text type="supporting" color="secondary">
          上传单套 IELTS 真题 PDF（≤50MB，约 30–40 页），自动拆成听力/阅读/写作草稿；音频仍需在对应
          Part 单独上传。解析结果只载入草稿，不自动发布。
        </Text>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          aria-label="选择 PDF 文件"
          style={{ display: 'none' }}
          disabled={!canAct}
          onChange={handleFileChange}
        />

        {notice ? (
          <Banner status={notice.status} title={notice.title} description={notice.description} />
        ) : null}

        {pollError ? (
          <Banner
            status="info"
            title={`进度刷新失败：${pollError}`}
            description="仍在自动重试，任务可能继续在后台执行。"
          />
        ) : null}

        {loading ? <Text type="supporting">正在读取解析任务…</Text> : null}

        {!loading && !job ? (
          <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
            <Button
              label="重试读取"
              variant="secondary"
              size="sm"
              isDisabled={disabled}
              onClick={() => setReloadSeq((seq) => seq + 1)}
            />
          </Stack>
        ) : null}

        {showPicker ? (
          <Stack
            gap={2}
            style={{
              padding: 12,
              border: '1px dashed var(--geist-gray-300, #d4d4d4)',
              borderRadius: 8,
              background: 'var(--geist-gray-50, #fafafa)',
            }}
          >
            <Stack direction="horizontal" gap={2} vAlign="center" style={{ flexWrap: 'wrap' }}>
              <Button
                label={file ? '重新选择 PDF' : '选择 PDF'}
                variant="secondary"
                size="sm"
                isDisabled={!canAct}
                onClick={pickFile}
              />
              <Text type="supporting" style={{ wordBreak: 'break-all' }}>
                {file ? `${file.name}（${formatBytes(file.size)}）` : '尚未选择文件'}
              </Text>
            </Stack>
            {uploadPercent != null ? <ProgressBar value={uploadPercent} max={100} /> : null}
            <Text type="supporting" color="secondary">
              单套 PDF，≤50MB，约 30–40 页；音频仍需单独上传。
            </Text>
            <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
              <Button
                label={submitting ? '提交中…' : '开始解析'}
                variant="primary"
                isDisabled={!canAct || !file}
                isLoading={submitting}
                onClick={() => void runSubmit()}
              />
              {status !== 'idle' ? (
                <Button
                  label="收起"
                  variant="secondary"
                  isDisabled={busy}
                  onClick={() => {
                    setPickerOpen(false);
                    setFile(null);
                    setUploadPercent(null);
                  }}
                />
              ) : null}
            </Stack>
          </Stack>
        ) : null}

        {!loading && active ? (
          <Stack
            gap={2}
            style={{
              padding: 12,
              border: '1px solid var(--geist-gray-200, #e5e5e5)',
              borderRadius: 8,
              background: 'var(--geist-gray-50, #fafafa)',
            }}
          >
            <ProgressBar value={job.progress} max={100} />
            <Text type="body">
              {`${statusText(status)}${job.phaseLabel ? ` · ${job.phaseLabel}` : ''}`}
            </Text>
            <Text type="supporting" color="secondary">
              {job.message || job.errorMsg || '解析处理中，请稍候…'}
            </Text>
            <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
              <Button
                label={cancelling || job.status === 'cancelling' ? '正在取消…' : '取消任务'}
                variant="secondary"
                isDisabled={
                  disabled || cancelling || job.status === 'cancelling' || submitting || applying
                }
                isLoading={cancelling}
                onClick={() => void runCancel()}
              />
            </Stack>
          </Stack>
        ) : null}

        {!loading && status === 'failed' ? (
          <Stack gap={2}>
            <Banner
              status="error"
              title={job?.errorMsg || job?.message || '解析失败，请重新提交'}
            />
            <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
              <Button
                label="重新解析"
                variant="primary"
                isDisabled={disabled}
                onClick={() => setPickerOpen(true)}
              />
            </Stack>
          </Stack>
        ) : null}

        {!loading && status === 'cancelled' ? (
          <Stack gap={2}>
            <Banner status="info" title={job?.message || '解析任务已取消'} />
            <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
              <Button
                label="重新解析"
                variant="secondary"
                isDisabled={disabled}
                onClick={() => setPickerOpen(true)}
              />
            </Stack>
          </Stack>
        ) : null}

        {!loading && status === 'done' ? (
          <Stack gap={3}>
            {job?.applied ? (
              <Banner
                status="success"
                title="已载入草稿（只影响 draft，未发布）"
                description={
                  job.applyResult?.replayed ? '之前已载入过，显示当时的导入结果' : undefined
                }
              />
            ) : null}

            {job?.applied && appliedFailures.length > 0 ? (
              <Stack gap={1}>
                <Text type="label">上架清单失败项</Text>
                {appliedFailures.map((failure, index) => (
                  <Text key={`${failure.code}-${failure.path}-${index}`} type="supporting">
                    {failure.path ? `${failure.message}（${failure.path}）` : failure.message}
                  </Text>
                ))}
              </Stack>
            ) : null}

            {job?.applied ? (
              <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
                <Button
                  label="去编辑听力"
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate(reportJumpPath(setId, 'listening', 1))}
                />
                <Button
                  label="去编辑阅读"
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate(reportJumpPath(setId, 'reading', 1))}
                />
                <Button
                  label="去编辑写作"
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate(reportJumpPath(setId, 'writing', 1))}
                />
              </Stack>
            ) : null}

            {job?.report ? (
              <IeltsPdfReport setId={setId} report={job.report} onJump={(link) => navigate(link)} />
            ) : (
              <Banner status="info" title="解析已完成，但没有返回解析报告" />
            )}

            <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
              {!job?.applied ? (
                <Button
                  label={applying ? '载入中…' : '载入草稿'}
                  variant="primary"
                  isDisabled={disabled || applying || busy}
                  isLoading={applying}
                  onClick={() => void runApply()}
                />
              ) : null}
              <Button
                label="重新解析"
                variant="secondary"
                isDisabled={disabled || busy}
                onClick={() => setPickerOpen(true)}
              />
              <Button
                label={packageOpen ? '收起 package' : '查看 package'}
                variant="secondary"
                isDisabled={disabled || busy}
                isLoading={packageLoading}
                onClick={() => void togglePackage()}
              />
            </Stack>

            {packageOpen ? (
              <pre
                style={{
                  maxHeight: 320,
                  overflow: 'auto',
                  margin: 0,
                  padding: 12,
                  borderRadius: 8,
                  border: '1px solid var(--geist-gray-200, #e5e5e5)',
                  background: 'var(--geist-gray-50, #fafafa)',
                  fontSize: 12,
                  lineHeight: 1.5,
                }}
              >
                {formatPackageJson(packageData)}
              </pre>
            ) : null}
          </Stack>
        ) : null}
      </Stack>
    </Card>
  );
}
