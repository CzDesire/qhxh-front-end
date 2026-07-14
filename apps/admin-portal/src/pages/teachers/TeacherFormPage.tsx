import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, Stack, Text, TextArea, TextInput } from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import type { TeacherDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';

const DEFAULT_VALUES: Partial<TeacherDto> = {
  name: '',
  avatar: '',
  title: '',
  introduction: '',
};

export default function TeacherFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { list, create, update } = useContentCrud<TeacherDto>('teachers');
  const [values, setValues] = useState<Partial<TeacherDto>>(DEFAULT_VALUES);

  useEffect(() => {
    if (isEdit && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      setValues(row || DEFAULT_VALUES);
    }
  }, [isEdit, id, list.data]);

  const handleChange = <K extends keyof TeacherDto>(key: K, value: TeacherDto[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isEdit) {
      await update.mutateAsync({ id: Number(id), payload: values });
    } else {
      await create.mutateAsync(values);
    }
    navigate('/content/teachers');
  };

  const isSubmitting = create.isPending || update.isPending;

  return (
    <Stack gap={6} style={{ maxWidth: '42rem', marginInline: 'auto' }} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center">
        <Button
          label="Back"
          icon={<ArrowLeft size={16} />}
          variant="secondary"
          size="sm"
          isIconOnly
          onClick={() => navigate('/content/teachers')}
        />
        <Text type="display-2" as="h1">
          {isEdit ? 'Edit Teacher' : 'Add Teacher'}
        </Text>
      </Stack>

      <Card padding={6}>
        <form onSubmit={handleSubmit}>
          <Stack gap={4}>
            <TextInput
              label="Name"
              value={values.name || ''}
              onChange={(value) => handleChange('name', value)}
              placeholder="Enter name"
              isRequired
            />

            <TextInput
              label="Avatar URL"
              value={values.avatar || ''}
              onChange={(value) => handleChange('avatar', value)}
              placeholder="Enter avatar URL"
            />

            <TextInput
              label="Title"
              value={values.title || ''}
              onChange={(value) => handleChange('title', value)}
              placeholder="Enter title"
            />

            <TextArea
              label="Introduction"
              value={values.introduction || ''}
              onChange={(value) => handleChange('introduction', value)}
              placeholder="Enter introduction"
              rows={4}
            />

            <Stack direction="horizontal" gap={3} justify="end">
              <Button
                type="button"
                label="Cancel"
                variant="secondary"
                onClick={() => navigate('/content/teachers')}
              />
              <Button
                type="submit"
                label={isSubmitting ? 'Saving...' : 'Save'}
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
