import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  Card,
  CheckboxInput,
  DateTimeInput,
  Stack,
  Text,
  TextArea,
  TextInput,
} from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import type { DateTimeInputProps } from '@astryxdesign/core';
import { useTeacherCrud } from '../../features/teacher/hooks/useTeacherCrud';

interface Homework {
  id: number;
  title: string;
  className: string;
  subject: string;
  deadline: string;
  description: string;
  status: 'published' | 'draft';
}

const DEFAULT_VALUES: Partial<Homework> = {
  title: '',
  className: '',
  subject: '',
  deadline: '',
  description: '',
  status: 'draft',
};

export default function HomeworkFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { list, create, update } = useTeacherCrud<Homework>('homework');
  const [values, setValues] = useState<Partial<Homework>>(DEFAULT_VALUES);

  useEffect(() => {
    if (isEdit && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      setValues(row || DEFAULT_VALUES);
    }
  }, [isEdit, id, list.data]);

  const handleChange = <K extends keyof Homework>(key: K, value: Homework[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isEdit) {
      await update.mutateAsync({ id: Number(id), payload: values });
    } else {
      await create.mutateAsync(values);
    }
    navigate('/homework');
  };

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
          {isEdit ? '编辑作业' : '发布作业'}
        </Text>
      </Stack>

      <Card padding={6}>
        <form onSubmit={handleSubmit}>
          <Stack gap={4}>
            <TextInput
              label="作业名称"
              value={values.title || ''}
              onChange={(value) => handleChange('title', value)}
              placeholder="输入作业名称"
              isRequired
            />

            <Stack direction="horizontal" gap={4}>
              <TextInput
                label="班级"
                value={values.className || ''}
                onChange={(value) => handleChange('className', value)}
                placeholder="选择班级"
                isRequired
              />
              <TextInput
                label="科目"
                value={values.subject || ''}
                onChange={(value) => handleChange('subject', value)}
                placeholder="选择科目"
                isRequired
              />
            </Stack>

            <DateTimeInput
              label="截止时间"
              value={(values.deadline || undefined) as DateTimeInputProps['value']}
              onChange={(value) => handleChange('deadline', value || '')}
              isRequired
            />

            <TextArea
              label="说明"
              value={values.description || ''}
              onChange={(value) => handleChange('description', value)}
              placeholder="输入作业说明"
              rows={4}
            />

            <CheckboxInput
              label="立即发布"
              value={values.status === 'published'}
              onChange={(checked) => handleChange('status', checked ? 'published' : 'draft')}
            />

            <Stack direction="horizontal" gap={3} justify="end">
              <Button
                type="button"
                label="取消"
                variant="secondary"
                onClick={() => navigate('/homework')}
              />
              <Button
                type="submit"
                label={isSubmitting ? '保存中...' : '保存'}
                variant="primary"
                isDisabled={isSubmitting}
                isLoading={isSubmitting}
              />
            </Stack>
          </Stack>
        </form>
      </Card>
    </Stack>
  );
}
