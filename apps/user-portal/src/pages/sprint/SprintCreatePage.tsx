import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AttachmentRow,
  Button,
  EmptyState,
  FileDropzone,
  Heading,
  Stack,
  Text,
  TextArea,
  TextInput,
} from '@qhxh/ui';
import { BusinessError } from '@qhxh/api';
import type { SprintFileBindDto } from '@qhxh/types';
import { SPRINT_FILE_ACCEPT, SPRINT_MAX_FILES, formatFileSize } from '@qhxh/utils';
import { useMyTeachers, useSprintMutations } from '../../features/sprint/hooks/useSprintTasks';
import { SprintTeacherPicker } from '../../features/sprint/components/SprintTeacherPicker';
import '../../features/sprint/sprint.css';

export default function SprintCreatePage() {
  const navigate = useNavigate();
  const teachers = useMyTeachers();
  const { create, uploadSprintFile } = useSprintMutations();
  const [title, setTitle] = useState('');
  const [remark, setRemark] = useState('');
  const [teacherId, setTeacherId] = useState<number | null>(null);
  const [subjectFilter, setSubjectFilter] = useState('');
  const [files, setFiles] = useState<SprintFileBindDto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const rows = teachers.data?.rows || [];
  const selected = rows.find((t) => t.teacherId === teacherId);
  const subject = (subjectFilter || selected?.subjects?.[0] || '').slice(0, 32);

  const onFiles = async (list: FileList) => {
    const room = SPRINT_MAX_FILES - files.length;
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
      setFiles((prev) => [...prev, ...uploaded].slice(0, SPRINT_MAX_FILES));
    } catch (e) {
      setMsg(e instanceof BusinessError ? e.message : '上传失败');
    } finally {
      setUploading(false);
    }
  };

  const onCreate = async () => {
    if (!title.trim()) {
      setMsg('请填写标题');
      return;
    }
    if (!teacherId) {
      setMsg('请指定教师');
      return;
    }
    if (!files.length) {
      setMsg('请至少上传 1 个作业文件');
      return;
    }
    try {
      const task = await create.mutateAsync({
        title: title.trim(),
        teacherId,
        remark: remark.trim() || undefined,
        subject: subject || undefined,
        files,
      });
      navigate(`/sprint/${task.id}`);
    } catch (e) {
      setMsg(e instanceof BusinessError ? e.message : '创建冲刺任务失败');
    }
  };

  return (
    <div className="sprint-page">
      <div className="sprint-shell sprint-shell-narrow">
        <div className="sprint-form">
          <Stack gap={2} hAlign="start">
            <Button label="返回列表" variant="ghost" onClick={() => navigate('/sprint')} />
            <Heading level={1} style={{ fontSize: 'clamp(24px, 3vw, 32px)' }}>
              把作业交出去
            </Heading>
            <Text type="body" color="secondary">
              选择文件和老师，答案会回到同一条任务
            </Text>
          </Stack>

          {teachers.isLoading ? (
            <Text type="supporting">加载教师列表…</Text>
          ) : rows.length === 0 ? (
            <EmptyState title="暂无在职教师可指定" />
          ) : (
            <>
              <TextInput
                label="标题"
                value={title}
                onChange={setTitle}
                placeholder="例如 IAL 数学 P3 / 雅思写作 Task 2"
              />

              <FileDropzone
                accept={SPRINT_FILE_ACCEPT}
                uploading={uploading}
                disabled={files.length >= SPRINT_MAX_FILES}
                hint="PDF / 图片 / Word / ZIP · 每个不超过 20MB · 最多 10 个"
                onFiles={(list) => void onFiles(list)}
              >
                <Stack gap={2}>
                  {files.map((f) => (
                    <AttachmentRow
                      key={f.ossId}
                      fileName={f.fileName}
                      contentType={f.contentType}
                      meta={typeof f.fileSize === 'number' ? formatFileSize(f.fileSize) : undefined}
                      actionLabel="移除"
                      onAction={() => setFiles((prev) => prev.filter((x) => x.ossId !== f.ossId))}
                    />
                  ))}
                </Stack>
              </FileDropzone>

              <SprintTeacherPicker
                teachers={rows}
                value={teacherId}
                subjectFilter={subjectFilter}
                onSubjectFilter={setSubjectFilter}
                onChange={setTeacherId}
              />

              <TextArea
                label="备注"
                value={remark}
                onChange={setRemark}
                placeholder="可选，说明卡在哪一题、要哪种讲解"
              />

              {msg ? (
                <Text type="supporting" style={{ color: 'var(--geist-red-700)' }}>
                  {msg}
                </Text>
              ) : null}

              <div className="sprint-sticky-bar">
                <Button label="返回" variant="ghost" onClick={() => navigate('/sprint')} />
                <Button
                  label="交给这位老师"
                  isDisabled={create.isPending || uploading || rows.length === 0}
                  onClick={() => void onCreate()}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
