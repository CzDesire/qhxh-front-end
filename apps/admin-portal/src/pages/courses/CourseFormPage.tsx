import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  Card,
  CheckboxInput,
  Grid,
  NumberInput,
  Stack,
  Text,
  TextArea,
  TextInput,
} from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import type { CourseDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';

const DEFAULT_VALUES: Partial<CourseDto> = {
  title: '',
  coverUrl: '',
  description: '',
  teacherId: undefined,
  isPublic: true,
};

export default function CourseFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { list, create, update } = useContentCrud<CourseDto>('courses');
  const [values, setValues] = useState<Partial<CourseDto>>(DEFAULT_VALUES);

  useEffect(() => {
    if (isEdit && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      setValues(row || DEFAULT_VALUES);
    }
  }, [isEdit, id, list.data]);

  const handleChange = <K extends keyof CourseDto>(key: K, value: CourseDto[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isEdit) {
      await update.mutateAsync({ id: Number(id), payload: values });
    } else {
      await create.mutateAsync(values);
    }
    navigate('/content/courses');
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
          onClick={() => navigate('/content/courses')}
        />
        <Text type="display-2" as="h1">
          {isEdit ? 'Edit Course' : 'Add Course'}
        </Text>
      </Stack>

      <Card padding={6}>
        <form onSubmit={handleSubmit}>
          <Stack gap={4}>
            <TextInput
              label="Title"
              value={values.title || ''}
              onChange={(value) => handleChange('title', value)}
              placeholder="Enter title"
              isRequired
            />

            <TextInput
              label="Cover URL"
              value={values.coverUrl || ''}
              onChange={(value) => handleChange('coverUrl', value)}
              placeholder="Enter cover URL"
            />

            <Grid columns={2} gap={4}>
              <NumberInput
                label="Teacher ID"
                value={values.teacherId ?? null}
                onChange={(value) => handleChange('teacherId', value ?? undefined)}
                hasClear
                placeholder="Enter teacher ID"
              />
              <Stack
                direction="horizontal"
                gap={2}
                vAlign="end"
                style={{ paddingBottom: 'var(--spacing-2)' }}
              >
                <CheckboxInput
                  label="Public"
                  value={values.isPublic ?? true}
                  onChange={(value) => handleChange('isPublic', value)}
                />
              </Stack>
            </Grid>

            <TextArea
              label="Description"
              value={values.description || ''}
              onChange={(value) => handleChange('description', value)}
              placeholder="Enter description"
              rows={4}
            />

            <Stack direction="horizontal" gap={3} justify="end">
              <Button
                type="button"
                label="Cancel"
                variant="secondary"
                onClick={() => navigate('/content/courses')}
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
