import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  Selector,
  Stack,
  TextArea,
  TextInput,
} from '@qhxh/ui';
import type { ScheduleDto, ScheduleStatus } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';

const STATUSES: ScheduleStatus[] = ['scheduled', 'completed', 'cancelled', 'rescheduled'];

const DEFAULT_VALUES: Partial<ScheduleDto> = {
  title: '',
  startTime: '',
  endTime: '',
  teacherName: '',
  studentName: '',
  subject: '',
  location: '',
  classinUrl: '',
  status: 'scheduled',
  remark: '',
};

export default function ScheduleDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { list, update } = useContentCrud<ScheduleDto>('schedule');
  const [values, setValues] = useState<Partial<ScheduleDto>>(DEFAULT_VALUES);

  useEffect(() => {
    if (list.data && id) {
      const row = list.data.find((item) => item.id === Number(id));
      if (row) setValues(row);
    }
  }, [list.data, id]);

  const handleChange = <K extends keyof ScheduleDto>(key: K, value: ScheduleDto[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await update.mutateAsync({ id: Number(id), payload: values });
    navigate('/schedule/list');
  };

  const isSubmitting = update.isPending;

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
            placeholder="ISO 时间"
          />
          <TextInput
            label="结束时间"
            value={values.endTime || ''}
            onChange={(value) => handleChange('endTime', value)}
          />
          <TextInput
            label="教师"
            value={values.teacherName || ''}
            onChange={(value) => handleChange('teacherName', value)}
          />
          <TextInput
            label="学员"
            value={values.studentName || ''}
            onChange={(value) => handleChange('studentName', value)}
          />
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
              isDisabled={isSubmitting}
              isLoading={isSubmitting}
            />
          </Stack>
        </Stack>
      </form>
    </FormPageShell>
  );
}
