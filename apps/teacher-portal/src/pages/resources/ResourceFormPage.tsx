import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  Card,
  CheckboxInput,
  Selector,
  Stack,
  Text,
  TextArea,
  TextInput,
  Thinking,
} from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import { useStudents } from '../../features/teacher/hooks/useStudents';
import { useScheduleList } from '../../features/teacher/hooks/useSchedule';
import {
  useTeachResource,
  useTeachResourceMutations,
} from '../../features/teacher/hooks/useTeachResources';
import { uploadTeachFile } from '../../features/teacher/api/teachResourceApi';

const SUBJECTS = ['IELTS', 'A-Level', '其他'];

export default function ResourceFormPage({
  kind,
  title,
  basePath,
}: {
  kind: 'lesson_plan' | 'material';
  title: string;
  basePath: string;
}) {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const resourceId = id ? Number(id) : undefined;
  const detail = useTeachResource(resourceId);
  const students = useStudents();
  const schedules = useScheduleList();
  const { create, update } = useTeachResourceMutations(kind);

  const [values, setValues] = useState({
    title: '',
    content: '',
    subject: 'IELTS',
    slotId: 0,
    studentIds: [] as number[],
    status: 'published' as 'draft' | 'published',
    fileIds: [] as string[],
    fileNames: [] as string[],
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isEdit && detail.data) {
      setValues({
        title: detail.data.title,
        content: detail.data.content || '',
        subject: detail.data.subject || 'IELTS',
        slotId: detail.data.slotId || 0,
        studentIds: detail.data.studentIds || [],
        status: detail.data.status === 'draft' ? 'draft' : 'published',
        fileIds: [],
        fileNames: (detail.data.files || []).map((f) => f.originalName),
      });
    }
  }, [isEdit, detail.data]);

  const studentOptions = useMemo(
    () => (students.data || []).map((s) => ({ id: s.id, label: s.name })),
    [students.data],
  );
  const slotOptions = useMemo(
    () => [
      { id: 0, label: '不关联课次' },
      ...(schedules.data?.rows || []).map((s) => ({
        id: s.id,
        label: `${s.title || '课程'} · ${s.startTime}`,
      })),
    ],
    [schedules.data],
  );

  const toggleStudent = (studentId: number, checked: boolean) => {
    setValues((prev) => ({
      ...prev,
      studentIds: checked
        ? [...prev.studentIds, studentId]
        : prev.studentIds.filter((x) => x !== studentId),
    }));
  };

  const onUpload = async (file: File) => {
    const uploaded = await uploadTeachFile(file);
    setValues((prev) => ({
      ...prev,
      fileIds: [...prev.fileIds, uploaded.ossId],
      fileNames: [...prev.fileNames, uploaded.fileName || file.name],
    }));
  };

  const submit = async (status: 'draft' | 'published') => {
    setError(null);
    if (!values.title.trim()) {
      setError('请填写标题');
      return;
    }
    if (status === 'published' && values.studentIds.length === 0 && !values.slotId) {
      setError('请选择学员或关联课次');
      return;
    }
    const payload = {
      kind,
      title: values.title.trim(),
      content: values.content,
      subject: values.subject,
      slotId: values.slotId || undefined,
      status,
      studentIds: values.studentIds,
      fileIds: values.fileIds,
    };
    if (isEdit && resourceId) {
      await update.mutateAsync({ id: resourceId, payload });
    } else {
      await create.mutateAsync(payload);
    }
    navigate(basePath);
  };

  if (isEdit && detail.isLoading) return <Thinking variant="page" />;

  return (
    <Stack gap={6} style={{ maxWidth: '42rem', marginInline: 'auto' }} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center">
        <Button
          label="返回"
          icon={<ArrowLeft size={16} />}
          variant="secondary"
          size="sm"
          isIconOnly
          onClick={() => navigate(basePath)}
        />
        <Text type="display-2" as="h1">
          {isEdit ? `编辑${title}` : `新建${title}`}
        </Text>
      </Stack>
      <Card padding={6}>
        <Stack gap={4}>
          {error ? (
            <Text type="supporting" style={{ color: 'var(--color-error)' }}>
              {error}
            </Text>
          ) : null}
          <TextInput
            label="标题"
            value={values.title}
            onChange={(v) => setValues((p) => ({ ...p, title: v }))}
            isRequired
          />
          <Selector
            label="科目"
            options={SUBJECTS}
            value={values.subject}
            onChange={(v) => setValues((p) => ({ ...p, subject: v }))}
          />
          <Selector
            label="关联课次（可选）"
            options={slotOptions.map((s) => s.label)}
            value={slotOptions.find((s) => s.id === values.slotId)?.label}
            onChange={(label) => {
              const found = slotOptions.find((s) => s.label === label);
              setValues((p) => ({ ...p, slotId: found?.id || 0 }));
            }}
          />
          <TextArea
            label={kind === 'lesson_plan' ? '教案正文' : '资料说明'}
            value={values.content}
            onChange={(v) => setValues((p) => ({ ...p, content: v }))}
            rows={6}
          />
          <Stack gap={2}>
            <Text type="label">指派学员</Text>
            {studentOptions.length === 0 ? (
              <Text type="supporting">暂无绑定学员</Text>
            ) : (
              studentOptions.map((s) => (
                <CheckboxInput
                  key={s.id}
                  label={s.label}
                  value={values.studentIds.includes(s.id)}
                  onChange={(checked) => toggleStudent(s.id, checked)}
                />
              ))
            )}
          </Stack>
          <Stack gap={2}>
            <Text type="label">附件</Text>
            <input
              type="file"
              accept=".pdf,.ppt,.pptx,.doc,.docx,.jpg,.jpeg,.png,.webp"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onUpload(f);
              }}
            />
            {values.fileNames.map((name) => (
              <Text key={name} type="supporting">
                {name}
              </Text>
            ))}
          </Stack>
          <Stack direction="horizontal" gap={3} justify="end">
            <Button label="取消" variant="secondary" onClick={() => navigate(basePath)} />
            <Button
              label="存草稿"
              variant="secondary"
              onClick={() => void submit('draft')}
              isLoading={create.isPending || update.isPending}
            />
            <Button
              label="发布"
              variant="primary"
              onClick={() => void submit('published')}
              isLoading={create.isPending || update.isPending}
            />
          </Stack>
        </Stack>
      </Card>
    </Stack>
  );
}
