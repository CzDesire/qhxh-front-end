import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge, Button, EmptyState, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { BusinessError } from '@qhxh/api';
import type { SprintFileMetaDto, SprintTaskStatus } from '@qhxh/types';
import { useSprintMutations, useSprintTask } from '../../features/sprint/hooks/useSprintTasks';

const STATUS_LABEL: Record<SprintTaskStatus, string> = {
  pending_teacher: '待教师处理',
  in_progress: '教师处理中',
  answered: '已有答案',
  cancelled: '已取消',
};

export default function SprintDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const taskId = Number(id);
  const detail = useSprintTask(taskId);
  const { cancel, downloadSprintFile } = useSprintMutations();
  const [msg, setMsg] = useState<string | null>(null);

  const onDownload = async (fileId: number) => {
    try {
      const d = await downloadSprintFile(taskId, fileId);
      window.open(d.downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (e) {
      setMsg(e instanceof BusinessError ? e.message : '下载失败');
    }
  };

  if (detail.isLoading) return <Thinking variant="page" label="加载中…" />;
  const data = detail.data;
  if (!data) {
    return (
      <Stack
        gap={3}
        style={{ maxWidth: 960, margin: '0 auto', padding: 'var(--spacing-8) var(--spacing-6)' }}
      >
        <EmptyState title="任务不存在" />
        <Button label="返回" variant="ghost" onClick={() => navigate('/sprint')} />
      </Stack>
    );
  }

  return (
    <Stack
      gap={5}
      style={{ maxWidth: 960, margin: '0 auto', padding: 'var(--spacing-8) var(--spacing-6)' }}
    >
      <Stack gap={2}>
        <Button label="返回列表" variant="ghost" onClick={() => navigate('/sprint')} />
        <Stack direction="horizontal" gap={2} vAlign="center">
          <Heading level={1} style={{ fontSize: 'clamp(24px, 3vw, 32px)' }}>
            {data.title}
          </Heading>
          <Badge label={STATUS_LABEL[data.status] || data.status} />
        </Stack>
        <Text type="supporting">
          教师：{data.teacherName || '-'} · {data.createdAt}
        </Text>
        {data.remark ? <Text type="body">备注：{data.remark}</Text> : null}
      </Stack>

      {msg ? (
        <Text type="supporting" style={{ color: 'var(--geist-red-700)' }}>
          {msg}
        </Text>
      ) : null}

      <Stack gap={2}>
        <Text type="large" as="h2">
          我的作业
        </Text>
        {(data.studentFiles || []).map((f) => (
          <FileRow key={f.id} file={f} onDownload={() => onDownload(f.id)} />
        ))}
      </Stack>

      <Stack gap={2}>
        <Text type="large" as="h2">
          老师答案
        </Text>
        {data.currentAnswer ? (
          <>
            <Text type="supporting">
              v{data.currentAnswer.version} · {data.currentAnswer.answeredAt}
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

      {data.status === 'pending_teacher' ? (
        <Button
          label="取消任务"
          variant="secondary"
          isDisabled={cancel.isPending}
          onClick={async () => {
            try {
              await cancel.mutateAsync(taskId);
              setMsg(null);
            } catch (e) {
              setMsg(e instanceof BusinessError ? e.message : '无法取消');
            }
          }}
        />
      ) : null}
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
