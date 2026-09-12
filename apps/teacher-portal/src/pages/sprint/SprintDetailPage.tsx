import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AttachmentRow,
  Button,
  Dialog,
  EmptyState,
  FileDropzone,
  Stack,
  StatusStepper,
  TeacherAvatar,
  Text,
  TextArea,
  Thinking,
} from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import { BusinessError } from '@qhxh/api';
import type { SprintFileBindDto, SprintFileMetaDto } from '@qhxh/types';
import {
  SPRINT_FILE_ACCEPT,
  SPRINT_MAX_FILES,
  SPRINT_STEPS,
  formatFileSize,
  formatRelativeTime,
  sprintStepIndex,
} from '@qhxh/utils';
import { useSprintDetail, useSprintMutations } from '../../features/teacher/hooks/useSprint';
import '../../features/teacher/components/sprint/sprint.css';

export default function SprintDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const taskId = Number(id);
  const detail = useSprintDetail(taskId);
  const { claim, answer, uploadSprintFile, downloadSprintFile } = useSprintMutations();
  const [remark, setRemark] = useState('');
  const [pendingFiles, setPendingFiles] = useState<SprintFileBindDto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const data = detail.data;

  const onDownload = async (fileId: number) => {
    try {
      const d = await downloadSprintFile(taskId, fileId);
      window.open(d.downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (e) {
      setMsg(e instanceof BusinessError ? e.message : '下载失败');
    }
  };

  const onFiles = async (list: FileList) => {
    const room = SPRINT_MAX_FILES - pendingFiles.length;
    if (room <= 0) return;
    setUploading(true);
    setMsg(null);
    try {
      const uploaded: SprintFileBindDto[] = [];
      for (const file of Array.from(list).slice(0, room)) {
        const r = await uploadSprintFile(file);
        uploaded.push({
          ossId: String(r.ossId),
          url: r.url,
          fileName: r.fileName,
          contentType: r.contentType,
          fileSize: r.fileSize,
        });
      }
      setPendingFiles((prev) => [...prev, ...uploaded].slice(0, SPRINT_MAX_FILES));
    } catch (e) {
      setMsg(e instanceof BusinessError ? e.message : '上传失败');
    } finally {
      setUploading(false);
    }
  };

  const submitAnswer = async () => {
    if (!pendingFiles.length) {
      setMsg('请先上传答案文件');
      return;
    }
    try {
      await answer.mutateAsync({
        id: taskId,
        payload: { remark: remark.trim() || undefined, files: pendingFiles },
      });
      setPendingFiles([]);
      setRemark('');
      setConfirmOverwrite(false);
      setMsg('答案已上传');
    } catch (e) {
      setMsg(e instanceof BusinessError ? e.message : '上传答案失败');
    }
  };

  if (detail.isLoading) return <Thinking variant="page" />;
  if (!data) {
    return (
      <Stack gap={3}>
        <Button
          label="返回"
          variant="ghost"
          icon={<ArrowLeft size={16} />}
          onClick={() => navigate('/sprint')}
        />
        <EmptyState title="任务不存在" />
      </Stack>
    );
  }

  const canAnswer = data.status !== 'cancelled';
  const showClaim = data.status === 'pending_teacher';
  const overwrite = data.status === 'answered';
  const cancelled = data.status === 'cancelled';
  const studentName = data.studentName || '学员';
  const history = data.answerHistory || [];

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={2} vAlign="center">
        <Button
          label="返回"
          variant="ghost"
          icon={<ArrowLeft size={16} />}
          onClick={() => navigate('/sprint')}
        />
        <Text type="display-2" as="h1">
          {data.title}
        </Text>
      </Stack>

      <div className="sprint-task-body">
        <TeacherAvatar name={studentName} src={data.studentAvatarUrl} size={40} />
        <Text type="supporting" color="secondary">
          {studentName}
          {data.createdAt ? ` · ${formatRelativeTime(data.createdAt)}` : ''}
          {data.subject ? ` · ${data.subject}` : ''}
        </Text>
        <StatusStepper
          steps={SPRINT_STEPS}
          currentIndex={sprintStepIndex(data.status)}
          cancelled={cancelled}
        />
      </div>

      {data.remark ? (
        <blockquote className="sprint-quote">学员备注：{data.remark}</blockquote>
      ) : null}

      {msg ? (
        <Text
          type="supporting"
          style={{ color: msg.includes('已') ? 'var(--geist-green-700)' : 'var(--geist-red-700)' }}
        >
          {msg}
        </Text>
      ) : null}

      <div className="sprint-columns">
        <section className="sprint-panel">
          <Text type="large" as="h2">
            学员作业
          </Text>
          <Stack gap={2} style={{ marginTop: 12 }}>
            {(data.studentFiles || []).map((f) => (
              <FileItem key={f.id} file={f} onDownload={() => void onDownload(f.id)} />
            ))}
          </Stack>
        </section>
        <section className="sprint-panel">
          <Text type="large" as="h2">
            当前答案
          </Text>
          <div style={{ marginTop: 12 }}>
            {data.currentAnswer ? (
              <Stack gap={2}>
                <Text type="supporting" color="secondary">
                  v{data.currentAnswer.version}
                  {data.currentAnswer.answeredAt
                    ? ` · ${formatRelativeTime(data.currentAnswer.answeredAt)}`
                    : ''}
                </Text>
                {data.currentAnswer.remark ? (
                  <Text type="body">{data.currentAnswer.remark}</Text>
                ) : null}
                {data.currentAnswer.files.map((f) => (
                  <FileItem key={f.id} file={f} onDownload={() => void onDownload(f.id)} />
                ))}
              </Stack>
            ) : (
              <div className="sprint-wait">{cancelled ? '任务已取消' : '答案尚未上传'}</div>
            )}
          </div>
        </section>
      </div>

      {history.length > 0 ? (
        <section className="sprint-panel">
          <Stack direction="horizontal" justify="between" vAlign="center">
            <Text type="large" as="h2">
              历史版本
            </Text>
            <Button
              label={showHistory ? '收起' : `展开（${history.length}）`}
              size="sm"
              variant="ghost"
              onClick={() => setShowHistory((v) => !v)}
            />
          </Stack>
          {showHistory ? (
            <Stack gap={4} style={{ marginTop: 12 }}>
              {history.map((h) => (
                <Stack key={h.version} gap={2}>
                  <Text type="label">
                    v{h.version}
                    {h.answeredAt ? ` · ${formatRelativeTime(h.answeredAt)}` : ''}
                  </Text>
                  {h.remark ? <Text type="supporting">{h.remark}</Text> : null}
                  {h.files.map((f) => (
                    <FileItem key={f.id} file={f} onDownload={() => void onDownload(f.id)} />
                  ))}
                </Stack>
              ))}
            </Stack>
          ) : null}
        </section>
      ) : null}

      {canAnswer ? (
        <section className="sprint-panel">
          <Stack gap={3}>
            <Text type="large" as="h2">
              {overwrite ? '重新上传答案' : '上传答案'}
            </Text>
            {showClaim ? (
              <Button
                label="开始处理"
                variant="secondary"
                isDisabled={claim.isPending}
                onClick={async () => {
                  try {
                    await claim.mutateAsync(taskId);
                    setMsg('开始处理');
                  } catch (e) {
                    setMsg(e instanceof BusinessError ? e.message : '认领失败');
                  }
                }}
              />
            ) : null}
            <TextArea label="答案备注" value={remark} onChange={setRemark} placeholder="可选" />
            <FileDropzone
              accept={SPRINT_FILE_ACCEPT}
              uploading={uploading}
              disabled={pendingFiles.length >= SPRINT_MAX_FILES}
              hint="PDF / 图片 / Word / ZIP · 每个不超过 20MB · 最多 10 个"
              onFiles={(list) => void onFiles(list)}
            >
              <Stack gap={2}>
                {pendingFiles.map((f) => (
                  <AttachmentRow
                    key={f.ossId}
                    fileName={f.fileName}
                    contentType={f.contentType}
                    meta={typeof f.fileSize === 'number' ? formatFileSize(f.fileSize) : undefined}
                    actionLabel="移除"
                    onAction={() =>
                      setPendingFiles((prev) => prev.filter((x) => x.ossId !== f.ossId))
                    }
                  />
                ))}
              </Stack>
            </FileDropzone>
            <Button
              label={overwrite ? '覆盖当前答案' : '上传答案'}
              isDisabled={answer.isPending || uploading}
              onClick={() => {
                if (overwrite) setConfirmOverwrite(true);
                else void submitAnswer();
              }}
            />
          </Stack>
        </section>
      ) : null}

      <Dialog isOpen={confirmOverwrite} onOpenChange={setConfirmOverwrite} purpose="info">
        <Stack gap={4} padding={4}>
          <Stack gap={1}>
            <Text type="large">覆盖当前答案？</Text>
            <Text type="supporting">学员将只看到新答案</Text>
          </Stack>
          <Stack direction="horizontal" gap={2} justify="end">
            <Button label="取消" variant="ghost" onClick={() => setConfirmOverwrite(false)} />
            <Button label="确认覆盖" onClick={() => void submitAnswer()} />
          </Stack>
        </Stack>
      </Dialog>
    </Stack>
  );
}

function FileItem({ file, onDownload }: { file: SprintFileMetaDto; onDownload: () => void }) {
  return (
    <AttachmentRow
      fileName={file.fileName}
      contentType={file.contentType}
      meta={typeof file.fileSize === 'number' ? formatFileSize(file.fileSize) : undefined}
      actionLabel="下载"
      onAction={onDownload}
    />
  );
}
