import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, CheckboxInput, Grid, NumberInput, Stack, Text, TextInput } from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import type { CarouselDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';

const DEFAULT_VALUES: Partial<CarouselDto> = {
  title: '',
  imageUrl: '',
  linkUrl: '',
  sortOrder: 0,
  isEnabled: true,
};

export default function CarouselFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { list, create, update } = useContentCrud<CarouselDto>('carousel');
  const [values, setValues] = useState<Partial<CarouselDto>>(DEFAULT_VALUES);

  useEffect(() => {
    if (isEdit && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      setValues(row || DEFAULT_VALUES);
    }
  }, [isEdit, id, list.data]);

  const handleChange = <K extends keyof CarouselDto>(key: K, value: CarouselDto[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isEdit) {
      await update.mutateAsync({ id: Number(id), payload: values });
    } else {
      await create.mutateAsync(values);
    }
    navigate('/content/carousel');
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
          onClick={() => navigate('/content/carousel')}
        />
        <Text type="display-2" as="h1">
          {isEdit ? 'Edit Carousel' : 'Add Carousel'}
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
              label="Image URL"
              value={values.imageUrl || ''}
              onChange={(value) => handleChange('imageUrl', value)}
              placeholder="Enter image URL"
            />

            <TextInput
              label="Link URL"
              value={values.linkUrl || ''}
              onChange={(value) => handleChange('linkUrl', value)}
              placeholder="Enter link URL"
            />

            <Grid columns={2} gap={4}>
              <NumberInput
                label="Sort Order"
                value={values.sortOrder ?? null}
                onChange={(value) => handleChange('sortOrder', value)}
              />
              <Stack
                direction="horizontal"
                gap={2}
                vAlign="end"
                style={{ paddingBottom: 'var(--spacing-2)' }}
              >
                <CheckboxInput
                  label="Enabled"
                  value={values.isEnabled ?? true}
                  onChange={(value) => handleChange('isEnabled', value)}
                />
              </Stack>
            </Grid>

            <Stack direction="horizontal" gap={3} justify="end">
              <Button
                type="button"
                label="Cancel"
                variant="secondary"
                onClick={() => navigate('/content/carousel')}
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
