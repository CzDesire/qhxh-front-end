import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AttachmentRow,
  Button,
  EmptyState,
  Heading,
  StatusStepper,
  TeacherAvatar,
  Text,
  Thinking,
} from '@qhxh/ui';
import { BusinessError } from '@qhxh/api';
import type { SprintFileMetaDto } from '@qhxh/types';
import { SPRINT_STEPS, formatFileSize, formatRelativeTime, sprintStepIndex } from '@qhxh/utils';
import { useSprintMutations, useSprintTask } from '../../features/sprint/hooks/useSprintTasks';
import '../../features/sprint/sprint.css';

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
      <div className="sprint-page">
        <div className="sprint-shell">
          <EmptyState title="任务不存在" />
          <Button label="返回" variant="ghost" onClick={() => navigate('/sprint')} />
        </div>
      </div>
    );
  }

  const cancelled = data.status === 'cancelled';
  const teacherName = data.teacherName || '教师';

  return (
    <div className="sprint-page">
      <div className="sprint-shell">
        <Button label="返回列表" variant="ghost" onClick={() => navigate('/sprint')} />
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 16,
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            marginTop: 16,
          }}
        >
          <div>
            <Heading level={1} style={{ fontSize: 'clamp(24px, 3vw, 32px)' }}>
              {data.title}
            </Heading>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 10 }}>
              <TeacherAvatar name={teacherName} src={data.teacherAvatarUrl} size={36} />
              <Text type="supporting" color="secondary">
                {teacherName}
                {data.teacherTitle ? ` · ${data.teacherTitle}` : ''}
                {data.createdAt ? ` · ${formatRelativeTime(data.createdAt)}` : ''}
                {data.subject ? ` · ${data.subject}` : ''}
              </Text>
            </div>
          </div>
          <StatusStepper
            steps={SPRINT_STEPS}
            currentIndex={sprintStepIndex(data.status)}
            cancelled={cancelled}
          />
        </div>

        {data.remark ? <blockquote className="sprint-quote">{data.remark}</blockquote> : null}

        {msg ? (
          <Text
            type="supporting"
            style={{ color: 'var(--geist-red-700)', display: 'block', marginTop: 12 }}
          >
            {msg}
          </Text>
        ) : null}

        <div className="sprint-columns" style={{ marginTop: 24 }}>
          <section className="sprint-panel">
            <Text type="large" as="h2">
              我交的卷
            </Text>
            <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
              {(data.studentFiles || []).map((f) => (
                <FileItem key={f.id} file={f} onDownload={() => void onDownload(f.id)} />
              ))}
            </div>
          </section>
          <section className="sprint-panel">
            <Text type="large" as="h2">
              老师的答案
            </Text>
            <div style={{ marginTop: 12 }}>
              {data.currentAnswer ? (
                <div style={{ display: 'grid', gap: 8 }}>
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
                </div>
              ) : cancelled ? (
                <div className="sprint-wait">任务已取消，不会再收到答案</div>
              ) : (
                <div className="sprint-wait">老师还在看这份作业</div>
              )}
            </div>
          </section>
        </div>

        {data.status === 'pending_teacher' ? (
          <div style={{ marginTop: 20 }}>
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
          </div>
        ) : null}
      </div>
    </div>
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
