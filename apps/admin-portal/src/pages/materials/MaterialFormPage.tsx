import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, Grid, NumberInput, Selector, Stack, Text, TextInput } from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import type { MaterialDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';

const FILE_TYPES = ['pdf', 'audio', 'video', 'image'] as const;

const DEFAULT_VALUES: Partial<MaterialDto> = {
  title: '',
  fileUrl: '',
  fileType: 'pdf',
  size: 0,
  downloadCount: 0,
};

export default function MaterialFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { list, create, update } = useContentCrud<MaterialDto>('materials');
  const [values, setValues] = useState<Partial<MaterialDto>>(DEFAULT_VALUES);

  useEffect(() => {
    if (isEdit && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      setValues(row || DEFAULT_VALUES);
    }
  }, [isEdit, id, list.data]);

  const handleChange = <K extends keyof MaterialDto>(key: K, value: MaterialDto[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isEdit) {
      await update.mutateAsync({ id: Number(id), payload: values });
    } else {
      await create.mutateAsync(values);
    }
    navigate('/content/materials');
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
          onClick={() => navigate('/content/materials')}
        />
        <Text type="display-2" as="h1">
          {isEdit ? 'Edit Material' : 'Add Material'}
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
              label="File URL"
              value={values.fileUrl || ''}
              onChange={(value) => handleChange('fileUrl', value)}
              placeholder="Enter file URL"
              isRequired
            />

            <Grid columns={2} gap={4}>
              <Selector
                label="File Type"
                options={[...FILE_TYPES]}
                value={values.fileType || 'pdf'}
                onChange={(value) => handleChange('fileType', value as MaterialDto['fileType'])}
              />
              <NumberInput
                label="Size (bytes)"
                value={values.size ?? null}
                onChange={(value) => handleChange('size', value)}
              />
            </Grid>

            <Stack direction="horizontal" gap={3} justify="end">
              <Button
                type="button"
                label="Cancel"
                variant="secondary"
                onClick={() => navigate('/content/materials')}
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
