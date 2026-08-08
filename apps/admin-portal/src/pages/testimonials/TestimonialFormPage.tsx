import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, CheckboxInput, Grid, NumberInput, Stack, TextArea, TextInput } from '@qhxh/ui';
import type { TestimonialDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';
import { ImageUploadField } from '../../features/content/components/ImageUploadField';

const DEFAULT_VALUES: Partial<TestimonialDto> = {
  nickname: '',
  avatar: '',
  rating: 5,
  content: '',
  courseName: '',
  sortOrder: 0,
  isEnabled: true,
};

export default function TestimonialFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { list, create, update } = useContentCrud<TestimonialDto>('testimonials');
  const [values, setValues] = useState<Partial<TestimonialDto>>(DEFAULT_VALUES);

  useEffect(() => {
    if (isEdit && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      setValues(row || DEFAULT_VALUES);
    }
  }, [isEdit, id, list.data]);

  const handleChange = <K extends keyof TestimonialDto>(key: K, value: TestimonialDto[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isEdit) {
      await update.mutateAsync({ id: Number(id), payload: values });
    } else {
      await create.mutateAsync(values);
    }
    navigate('/content/testimonials');
  };

  const isSubmitting = create.isPending || update.isPending;

  return (
    <FormPageShell
      title={isEdit ? '编辑学员评价' : '新建学员评价'}
      onBack={() => navigate('/content/testimonials')}
    >
      <form onSubmit={handleSubmit}>
        <Stack gap={4}>
          <Grid columns={2} gap={4}>
            <TextInput
              label="昵称"
              value={values.nickname || ''}
              onChange={(value) => handleChange('nickname', value)}
              isRequired
            />
            <NumberInput
              label="星级 (1–5)"
              value={values.rating ?? null}
              onChange={(value) => handleChange('rating', value)}
              isRequired
            />
          </Grid>
          <ImageUploadField
            label="学员头像"
            value={values.avatar || ''}
            onChange={(url) => handleChange('avatar', url)}
            variant="avatar"
            hint="可选，建议方形头像"
          />
          <TextInput
            label="关联课程"
            value={values.courseName || ''}
            onChange={(value) => handleChange('courseName', value)}
            placeholder="如：雅思 1 对 1"
          />
          <TextArea
            label="评价正文"
            value={values.content || ''}
            onChange={(value) => handleChange('content', value)}
            rows={4}
            isRequired
          />
          <Grid columns={2} gap={4}>
            <NumberInput
              label="排序"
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
                label="上线展示"
                value={values.isEnabled ?? true}
                onChange={(value) => handleChange('isEnabled', value)}
              />
            </Stack>
          </Grid>
          <Stack direction="horizontal" gap={3} justify="end">
            <Button
              type="button"
              label="取消"
              variant="secondary"
              onClick={() => navigate('/content/testimonials')}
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
