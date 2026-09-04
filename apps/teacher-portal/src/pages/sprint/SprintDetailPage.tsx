import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge, Button, Card, Dialog, EmptyState, Stack, Text, TextArea, Thinking } from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import { BusinessError } from '@qhxh/api';
import type { SprintFileBindDto, SprintFileMetaDto, SprintTaskStatus } from '@qhxh/types';
import { useSprintDetail, useSprintMutations } from '../../features/teacher/hooks/useSprint';
import { formatDateTime } from '../../features/teacher/utils/format';

const STATUS_LABEL: Record<SprintTaskStatus, string> = {
  pending_teacher: '待处理',
  in_progress: '处理中',
  answered: '已交答案',
  cancelled: '已取消',
};

export default function SprintDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const taskId = Number(id);
  const detail = useSprintDetail(taskId);
  const { claim, answer, uploadSprintFile, downloadSprintFile } = useSprintMutations();
  const fileRef = useRef<HTMLInputElement>(null);
  const [remark, setRemark] = useState('');
  const [pendingFiles, setPendingFiles] = useState<SprintFileBindDto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);

  const data = detail.data;

  const onDownload = async (fileId: number) => {
    try {
      const d = await downloadSprintFile(taskId, fileId);
      window.open(d.downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (e) {
      setMsg(e instanceof BusinessError ? e.message : '下载失败');
    }
  };

  const onPick = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setMsg(null);
    try {
      const uploaded: SprintFileBindDto[] = [];
      for (const file of Array.from(files)) {
        const r = await uploadSprintFile(file);
        uploaded.push({
          ossId: String(r.ossId),
          url: r.url,
          fileName: r.fileName,
          contentType: r.contentType,
          fileSize: r.fileSize,
        });
      }
      setPendingFiles((prev) => [...prev, ...uploaded].slice(0, 10));
    } catch (e) {
      setMsg(e instanceof BusinessError ? e.message : '上传失败');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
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
        <Badge label={STATUS_LABEL[data.status]} />
      </Stack>
      <Text type="supporting">
        {data.studentName || '-'} · {formatDateTime(data.createdAt)}
        {data.subject ? ` · ${data.subject}` : ''}
      </Text>
      {data.remark ? <Text type="body">学员备注：{data.remark}</Text> : null}
      {msg ? (
        <Text
          type="supporting"
          style={{ color: msg.includes('已') ? 'var(--geist-green-700)' : 'var(--geist-red-700)' }}
        >
          {msg}
        </Text>
      ) : null}

      <Card padding={4}>
        <Stack gap={3}>
          <Text type="large" as="h2">
            学员作业
          </Text>
          {(data.studentFiles || []).map((f) => (
            <FileRow key={f.id} file={f} onDownload={() => onDownload(f.id)} />
          ))}
        </Stack>
      </Card>

      <Card padding={4}>
        <Stack gap={3}>
          <Text type="large" as="h2">
            当前答案
          </Text>
          {data.currentAnswer ? (
            <>
              <Text type="supporting">
                v{data.currentAnswer.version} · {formatDateTime(data.currentAnswer.answeredAt)}
              </Text>
              {data.currentAnswer.remark ? (
                <Text type="body">{data.currentAnswer.remark}</Text>
              ) : null}
              {data.currentAnswer.files.map((f) => (
                <FileRow key={f.id} file={f} onDownload={() => onDownload(f.id)} />
              ))}
            </>
          ) : (
            <EmptyState title="答案尚未上传" />
          )}
        </Stack>
      </Card>

      {(data.answerHistory || []).length > 0 ? (
        <Card padding={4}>
          <Stack gap={3}>
            <Text type="large" as="h2">
              历史版本
            </Text>
            {(data.answerHistory || []).map((h) => (
              <Stack key={h.version} gap={1}>
                <Text type="label">
                  v{h.version} · {formatDateTime(h.answeredAt)}
                </Text>
                {h.remark ? <Text type="supporting">{h.remark}</Text> : null}
                {h.files.map((f) => (
                  <FileRow key={f.id} file={f} onDownload={() => onDownload(f.id)} />
                ))}
              </Stack>
            ))}
          </Stack>
        </Card>
      ) : null}

      {canAnswer ? (
        <Card padding={4}>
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
            <input
              ref={fileRef}
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.zip"
              style={{ display: 'none' }}
              onChange={(e) => onPick(e.target.files)}
            />
            <Button
              label={uploading ? '上传中…' : '选择文件'}
              variant="secondary"
              isDisabled={uploading}
              onClick={() => fileRef.current?.click()}
            />
            {pendingFiles.map((f) => (
              <Text key={f.ossId} type="supporting">
                {f.fileName}
              </Text>
            ))}
            <Button
              label={overwrite ? '重新上传答案' : '上传答案'}
              isDisabled={answer.isPending || uploading}
              onClick={() => {
                if (overwrite) setConfirmOverwrite(true);
                else void submitAnswer();
              }}
            />
          </Stack>
        </Card>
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

function FileRow({ file, onDownload }: { file: SprintFileMetaDto; onDownload: () => void }) {
  return (
    <Stack direction="horizontal" gap={2} vAlign="center" justify="between">
      <Text type="body">{file.fileName}</Text>
      <Button label="下载" size="sm" variant="secondary" onClick={onDownload} />
    </Stack>
  );
}
