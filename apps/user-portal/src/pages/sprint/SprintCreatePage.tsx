import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, EmptyState, Heading, Selector, Stack, Text, TextArea, TextInput } from '@qhxh/ui';
import { BusinessError } from '@qhxh/api';
import type { SprintFileBindDto, SprintTeacherOptionDto } from '@qhxh/types';
import { useMyTeachers, useSprintMutations } from '../../features/sprint/hooks/useSprintTasks';

export default function SprintCreatePage() {
  const navigate = useNavigate();
  const teachers = useMyTeachers();
  const { create, uploadSprintFile } = useSprintMutations();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [remark, setRemark] = useState('');
  const [teacherId, setTeacherId] = useState<number | null>(null);
  const [files, setFiles] = useState<SprintFileBindDto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const teacherLabel = (t: SprintTeacherOptionDto) => {
    const name = t.displayName || String(t.teacherId);
    const subjects = (t.subjects || []).filter(Boolean).join(' / ');
    return subjects ? `${name}（${subjects}）` : name;
  };
  const options = (teachers.data?.rows || []).map(teacherLabel);
  const selectedName = (() => {
    const t = teachers.data?.rows.find((row) => row.teacherId === teacherId);
    return t ? teacherLabel(t) : '';
  })();

  const onPick = async (list: FileList | null) => {
    if (!list?.length) return;
    setUploading(true);
    setMsg(null);
    try {
      const uploaded: SprintFileBindDto[] = [];
      for (const file of Array.from(list)) {
        const r = await uploadSprintFile(file);
        uploaded.push({
          ossId: String(r.ossId),
          url: r.url,
          fileName: r.fileName,
          contentType: r.contentType,
          fileSize: r.fileSize,
        });
      }
      setFiles((prev) => [...prev, ...uploaded].slice(0, 10));
    } catch (e) {
      setMsg(e instanceof BusinessError ? e.message : '上传失败');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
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
        files,
      });
      navigate(`/sprint/${task.id}`);
    } catch (e) {
      setMsg(e instanceof BusinessError ? e.message : '创建冲刺任务失败');
    }
  };

  const rows = teachers.data?.rows || [];

  return (
    <Stack
      gap={5}
      style={{ maxWidth: 720, margin: '0 auto', padding: 'var(--spacing-8) var(--spacing-6)' }}
    >
      <Stack gap={2}>
        <Heading level={1} style={{ fontSize: 'clamp(24px, 3vw, 32px)' }}>
          上传作业
        </Heading>
        <Text type="body" color="secondary">
          选择任意一位老师；完成后可在同一条任务查看答案
        </Text>
      </Stack>

      {teachers.isLoading ? (
        <Text type="supporting">加载教师列表…</Text>
      ) : rows.length === 0 ? (
        <EmptyState title="暂无在职教师可指定" />
      ) : (
        <Stack gap={4}>
          <TextInput label="标题" value={title} onChange={setTitle} placeholder="例如 IAL 数学卷" />
          <Selector
            label="指定教师"
            options={options}
            value={selectedName}
            onChange={(name) => {
              const t = rows.find((x) => teacherLabel(x) === name);
              setTeacherId(t ? t.teacherId : null);
            }}
          />
          <TextArea label="备注" value={remark} onChange={setRemark} placeholder="可选，说明卡点" />
          <input
            ref={fileRef}
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.zip"
            style={{ display: 'none' }}
            onChange={(e) => onPick(e.target.files)}
          />
          <Button
            label={uploading ? '上传中…' : '选择作业文件'}
            variant="secondary"
            isDisabled={uploading}
            onClick={() => fileRef.current?.click()}
          />
          {files.map((f) => (
            <Text key={f.ossId} type="supporting">
              {f.fileName}
            </Text>
          ))}
          {msg ? (
            <Text type="supporting" style={{ color: 'var(--geist-red-700)' }}>
              {msg}
            </Text>
          ) : null}
          <Stack direction="horizontal" gap={2}>
            <Button label="返回" variant="ghost" onClick={() => navigate('/sprint')} />
            <Button
              label="创建冲刺任务"
              isDisabled={create.isPending || uploading || rows.length === 0}
              onClick={() => void onCreate()}
            />
          </Stack>
        </Stack>
      )}
    </Stack>
  );
}
