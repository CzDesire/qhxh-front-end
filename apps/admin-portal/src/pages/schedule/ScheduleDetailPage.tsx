import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, CheckboxInput, Selector, Stack, Text, TextArea, TextInput } from '@qhxh/ui';
import type { ScheduleDto, ScheduleStatus } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';
import { fetchBindings } from '../../features/people/api/peopleApi';

const STATUSES: ScheduleStatus[] = ['scheduled', 'completed', 'cancelled', 'rescheduled'];

const DEFAULT_VALUES: Partial<ScheduleDto> = {
  title: '',
  startTime: '',
  endTime: '',
  teacherName: '',
  studentName: '',
  studentIds: [],
  subject: '',
  location: '',
  classinUrl: '',
  status: 'scheduled',
  remark: '',
};

export default function ScheduleDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { list, update } = useContentCrud<ScheduleDto>('schedules');
  const [values, setValues] = useState<Partial<ScheduleDto>>(DEFAULT_VALUES);

  useEffect(() => {
    if (list.data && id) {
      const row = list.data.find((item) => item.id === Number(id));
      if (row) {
        const studentIds = row.studentIds?.length
          ? row.studentIds
          : row.students?.map((s) => s.id) || (row.studentId ? [row.studentId] : []);
        setValues({ ...row, studentIds });
      }
    }
  }, [list.data, id]);

  const bindings = useQuery({
    queryKey: ['admin', 'people', 'bindings', values.teacherId],
    queryFn: () => fetchBindings({ teacherId: values.teacherId!, status: 'active', pageSize: 200 }),
    enabled: Boolean(values.teacherId),
  });

  const boundStudents = useMemo(
    () => (bindings.data?.rows || []).filter((b) => b.status === 'active'),
    [bindings.data],
  );

  const handleChange = <K extends keyof ScheduleDto>(key: K, value: ScheduleDto[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const toggleStudent = (studentId: number, checked: boolean) => {
    const current = values.studentIds || [];
    handleChange(
      'studentIds',
      checked ? [...current, studentId] : current.filter((x) => x !== studentId),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await update.mutateAsync({
      id: Number(id),
      payload: {
        ...values,
        studentIds: values.studentIds || [],
      },
    });
    navigate('/schedule/list');
  };

  const isSubmitting = update.isPending;
  const selectedIds = values.studentIds || [];

  return (
    <FormPageShell title="排课详情" onBack={() => navigate('/schedule/list')}>
      <form onSubmit={handleSubmit}>
        <Stack gap={4}>
          <TextInput
            label="课程标题"
            value={values.title || ''}
            onChange={(value) => handleChange('title', value)}
            isRequired
          />
          <TextInput
            label="开始时间"
            value={values.startTime || ''}
            onChange={(value) => handleChange('startTime', value)}
            placeholder="yyyy-MM-dd HH:mm:ss"
          />
          <TextInput
            label="结束时间"
            value={values.endTime || ''}
            onChange={(value) => handleChange('endTime', value)}
          />
          <Text type="label">教师</Text>
          <Text type="body">{values.teacherName || values.teacherId || '—'}</Text>
          <Stack gap={2}>
            <Text type="label">学员（可多选）</Text>
            {bindings.isLoading ? (
              <Text type="supporting">加载绑定学员…</Text>
            ) : boundStudents.length === 0 ? (
              <Text type="supporting">该老师暂无绑定学员</Text>
            ) : (
              boundStudents.map((b) => (
                <CheckboxInput
                  key={b.studentId}
                  label={b.studentName || String(b.studentId)}
                  value={selectedIds.includes(b.studentId)}
                  onChange={(checked) => toggleStudent(b.studentId, checked)}
                />
              ))
            )}
          </Stack>
          <TextInput
            label="科目"
            value={values.subject || ''}
            onChange={(value) => handleChange('subject', value)}
          />
          <TextInput
            label="地点"
            value={values.location || ''}
            onChange={(value) => handleChange('location', value)}
          />
          <TextInput
            label="ClassIn 链接"
            value={values.classinUrl || ''}
            onChange={(value) => handleChange('classinUrl', value)}
          />
          <Selector
            label="状态"
            options={[...STATUSES]}
            value={values.status || 'scheduled'}
            onChange={(value) => handleChange('status', value as ScheduleStatus)}
          />
          <TextArea
            label="备注"
            value={values.remark || ''}
            onChange={(value) => handleChange('remark', value)}
            rows={3}
          />
          <Stack direction="horizontal" gap={3} justify="end">
            <Button
              type="button"
              label="取消"
              variant="secondary"
              onClick={() => navigate('/schedule/list')}
            />
            <Button
              type="submit"
              label={isSubmitting ? '保存中…' : '保存'}
              variant="primary"
              isDisabled={isSubmitting || selectedIds.length === 0}
              isLoading={isSubmitting}
            />
          </Stack>
        </Stack>
      </form>
    </FormPageShell>
  );
}
