import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  Card,
  CheckboxInput,
  DateTimeInput,
  Selector,
  Stack,
  Text,
  TextArea,
  TextInput,
  Thinking,
} from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import type { DateTimeInputProps } from '@astryxdesign/core';
import { useHomeworkDetail, useHomeworkMutations } from '../../features/teacher/hooks/useHomework';
import { useAvailableExamSets } from '../../features/teacher/hooks/useTeacherIelts';
import { useStudents } from '../../features/teacher/hooks/useStudents';
import { useCourses } from '../../features/teacher/hooks/useCourses';

interface FormState {
  title: string;
  description: string;
  subject: string;
  hwType: 'general' | 'ielts_set';
  setId?: number;
  courseId?: number;
  dueAt: string;
  assignedStudentIds: number[];
  status: 'draft' | 'published';
}

const DEFAULT: FormState = {
  title: '',
  description: '',
  subject: 'IELTS',
  hwType: 'general',
  dueAt: '',
  assignedStudentIds: [],
  status: 'published',
};

const SUBJECTS = ['IELTS', 'A-Level', '其他'];
const HOMEWORK_TYPES: Array<{ value: FormState['hwType']; label: string }> = [
  { value: 'general', label: '普通作业' },
  { value: 'ielts_set', label: '雅思套题' },
];
const HOMEWORK_TYPE_LABEL: Record<FormState['hwType'], string> = {
  general: '普通作业',
  ielts_set: '雅思套题',
};

export default function HomeworkFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const homeworkId = id ? Number(id) : undefined;

  const detail = useHomeworkDetail(homeworkId);
  const students = useStudents();
  const courses = useCourses();
  const examSets = useAvailableExamSets();
  const { create, update } = useHomeworkMutations();

  const [values, setValues] = useState<FormState>(DEFAULT);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  useEffect(() => {
    if (isEdit && detail.data) {
      setValues({
        title: detail.data.title,
        description: detail.data.description,
        subject: detail.data.subject || 'IELTS',
        hwType: detail.data.hwType === 'ielts_set' ? 'ielts_set' : 'general',
        setId: detail.data.setId ?? undefined,
        courseId: detail.data.courseId,
        dueAt: detail.data.dueAt,
        assignedStudentIds: detail.data.assignedStudentIds || [],
        status: detail.data.status === 'draft' ? 'draft' : 'published',
      });
    }
  }, [isEdit, detail.data]);

  const hasSubmissions = (detail.data?.submissionCount || 0) > 0;
  const isExpired = detail.data?.status === 'expired';

  const studentOptions = useMemo(
    () =>
      (students.data || []).map((s) => ({
        id: s.id,
        label: `${s.name}${s.subject ? ` · ${s.subject}` : ''}`,
      })),
    [students.data],
  );

  const courseOptions = useMemo(
    () => [
      { id: 0, label: '不关联课程' },
      ...(courses.data || []).map((c) => ({ id: c.id, label: c.title })),
    ],
    [courses.data],
  );

  const examSetOptions = useMemo(
    () =>
      (examSets.data || []).map((set) => ({
        id: Number(set.setId),
        label: [set.title, set.date].filter(Boolean).join(' · '),
      })),
    [examSets.data],
  );

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  // 编辑旧作业时，原套题可能已不在 ready/reviewable；必须重新选择才能提交。
  const selectedSetMissing =
    Boolean(values.setId) &&
    !examSets.isLoading &&
    !examSetOptions.some((set) => set.id === values.setId);

  const validate = () => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!values.title.trim() || values.title.length > 100) {
      next.title = '标题必填，1–100 字';
    }
    if (!values.description.trim()) {
      next.description = '请填写作业说明';
    }
    if (values.hwType === 'ielts_set' && (!values.setId || selectedSetMissing)) {
      next.setId = selectedSetMissing
        ? '当前套题不在可布置范围，请重新选择'
        : '雅思套题作业必须选择套题';
    }
    if (!values.dueAt) {
      next.dueAt = '请选择截止时间';
    } else if (!isEdit || !isExpired) {
      if (new Date(values.dueAt).getTime() <= Date.now()) {
        next.dueAt = '截止时间必须晚于当前时间';
      }
    }
    if (values.assignedStudentIds.length === 0) {
      next.assignedStudentIds = '请至少选择 1 名学员';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (status: 'draft' | 'published') => {
    const payload = { ...values, status };
    setValues(payload);
    if (status === 'published' && !validate()) return;
    if (status === 'draft') {
      if (!payload.title.trim()) {
        setErrors({ title: '草稿也需填写标题' });
        return;
      }
      if (payload.hwType === 'ielts_set' && (!payload.setId || selectedSetMissing)) {
        setErrors({
          setId: selectedSetMissing
            ? '当前套题不在可布置范围，请重新选择'
            : '雅思套题作业必须选择套题',
        });
        return;
      }
    } else if (!validate()) {
      return;
    }

    const body = {
      title: payload.title.trim(),
      description: payload.description.trim(),
      subject: payload.subject,
      hwType: payload.hwType,
      setId: payload.hwType === 'ielts_set' ? (payload.setId ?? undefined) : undefined,
      courseId: payload.courseId || undefined,
      dueAt: payload.dueAt,
      assignedStudentIds: payload.assignedStudentIds,
      status,
      attachmentUrls: [] as string[],
    };

    if (isEdit && homeworkId) {
      await update.mutateAsync({ id: homeworkId, payload: body });
    } else {
      await create.mutateAsync(body);
    }
    navigate('/homework');
  };

  const toggleStudent = (studentId: number, checked: boolean) => {
    if (hasSubmissions) return;
    setField(
      'assignedStudentIds',
      checked
        ? [...values.assignedStudentIds, studentId]
        : values.assignedStudentIds.filter((id) => id !== studentId),
    );
  };

  if (isEdit && detail.isLoading) return <Thinking variant="page" />;

  const isSubmitting = create.isPending || update.isPending;

  return (
    <Stack gap={6} style={{ maxWidth: '42rem', marginInline: 'auto' }} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center">
        <Button
          label="返回"
          icon={<ArrowLeft size={16} />}
          variant="secondary"
          size="sm"
          isIconOnly
          onClick={() => navigate('/homework')}
        />
        <Text type="display-2" as="h1">
          {isEdit ? '编辑作业' : '新建作业'}
        </Text>
      </Stack>

      <Card padding={6}>
        <Stack gap={4}>
          <TextInput
            label="标题"
            value={values.title}
            onChange={(v) => setField('title', v)}
            placeholder="输入作业标题"
            isRequired
            status={errors.title ? { type: 'error', message: errors.title } : undefined}
          />

          <Stack direction="horizontal" gap={4}>
            <Selector
              label="科目"
              options={SUBJECTS}
              value={values.subject}
              onChange={(v) => setField('subject', v)}
            />
            <Selector
              label="作业类型"
              options={HOMEWORK_TYPES.map((type) => type.label)}
              value={HOMEWORK_TYPE_LABEL[values.hwType]}
              onChange={(label) => {
                const found = HOMEWORK_TYPES.find((type) => type.label === label);
                const nextType = found?.value ?? 'general';
                setField('hwType', nextType);
                if (nextType === 'general') setField('setId', undefined);
              }}
            />
            <Selector
              label="关联课程（可选）"
              options={courseOptions.map((c) => c.label)}
              value={
                courseOptions.find((c) => c.id === (values.courseId || 0))?.label || '不关联课程'
              }
              onChange={(label) => {
                const found = courseOptions.find((c) => c.label === label);
                setField('courseId', found && found.id !== 0 ? found.id : undefined);
              }}
            />
          </Stack>

          {values.hwType === 'ielts_set' ? (
            <Stack gap={1}>
              <Selector
                label="雅思套题"
                options={['请选择套题', ...examSetOptions.map((set) => set.label)]}
                value={examSetOptions.find((set) => set.id === values.setId)?.label ?? '请选择套题'}
                onChange={(label) => {
                  const found = examSetOptions.find((set) => set.label === label);
                  setField('setId', found?.id);
                }}
                description={
                  examSets.isLoading
                    ? '正在加载可用套题…'
                    : selectedSetMissing
                      ? '当前套题不在可布置范围，请重新选择'
                      : examSetOptions.length === 0
                        ? '暂无 ready / reviewable 的套题'
                        : '只列出已就绪或可复核的套题'
                }
              />
              {errors.setId ? (
                <Text type="supporting" style={{ color: 'var(--color-error)' }}>
                  {errors.setId}
                </Text>
              ) : null}
            </Stack>
          ) : null}

          <TextArea
            label="说明"
            value={values.description}
            onChange={(v) => setField('description', v)}
            placeholder="作业要求与说明"
            rows={5}
            isRequired
            status={errors.description ? { type: 'error', message: errors.description } : undefined}
          />

          <DateTimeInput
            label="截止时间"
            value={(values.dueAt || undefined) as DateTimeInputProps['value']}
            onChange={(value) => setField('dueAt', value || '')}
            isRequired
          />
          {errors.dueAt ? (
            <Text type="supporting" style={{ color: 'var(--color-error)' }}>
              {errors.dueAt}
            </Text>
          ) : null}

          <Stack gap={2}>
            <Text type="label">指派学员 {hasSubmissions ? '（已有提交，不可修改名单）' : ''}</Text>
            {studentOptions.length === 0 ? (
              <Text type="supporting">暂无学员，请先联系管理员排课</Text>
            ) : (
              <Stack gap={2}>
                {studentOptions.map((s) => (
                  <CheckboxInput
                    key={s.id}
                    label={s.label}
                    value={values.assignedStudentIds.includes(s.id)}
                    onChange={(checked) => toggleStudent(s.id, checked)}
                    isDisabled={hasSubmissions}
                  />
                ))}
              </Stack>
            )}
            {errors.assignedStudentIds ? (
              <Text type="supporting" style={{ color: 'var(--color-error)' }}>
                {errors.assignedStudentIds}
              </Text>
            ) : null}
          </Stack>

          <Stack direction="horizontal" gap={3} justify="end">
            <Button
              type="button"
              label="取消"
              variant="secondary"
              onClick={() => navigate('/homework')}
            />
            <Button
              type="button"
              label="存草稿"
              variant="secondary"
              isDisabled={isSubmitting}
              isLoading={isSubmitting && values.status === 'draft'}
              onClick={() => submit('draft')}
            />
            <Button
              type="button"
              label={isEdit ? '保存并发布' : '发布'}
              variant="primary"
              isDisabled={isSubmitting}
              isLoading={isSubmitting && values.status === 'published'}
              onClick={() => submit('published')}
            />
          </Stack>
        </Stack>
      </Card>
    </Stack>
  );
}
