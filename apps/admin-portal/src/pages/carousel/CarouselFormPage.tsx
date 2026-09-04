import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, CheckboxInput, Grid, NumberInput, Stack, TextInput } from '@qhxh/ui';
import type { CarouselDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';
import { ImageUploadField } from '../../features/content/components/ImageUploadField';
import { toStableOssUrl } from '../../features/content/api/ossUpload';

const DEFAULT_VALUES: Partial<CarouselDto> = {
  title: '',
  subtitle: '',
  imageUrl: '',
  linkUrl: '',
  buttonText: '',
  sortOrder: 0,
  isEnabled: true,
};

export default function CarouselFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { list, create, update } = useContentCrud<CarouselDto>('carousels');
  const [values, setValues] = useState<Partial<CarouselDto>>(DEFAULT_VALUES);

  useEffect(() => {
    if (isEdit && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      if (!row) {
        setValues(DEFAULT_VALUES);
        return;
      }
      const stable = (row as CarouselDto & { imageUrlStable?: string }).imageUrlStable;
      setValues({
        ...row,
        imageUrl: stable || toStableOssUrl(row.imageUrl || ''),
      });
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
    <FormPageShell
      title={isEdit ? '编辑轮播图' : '新建轮播图'}
      onBack={() => navigate('/content/carousel')}
    >
      <form onSubmit={handleSubmit}>
        <Stack gap={4}>
          <TextInput
            label="标题"
            value={values.title || ''}
            onChange={(value) => handleChange('title', value)}
            placeholder="1–50 字主标题"
            isRequired
          />
          <TextInput
            label="副标题"
            value={values.subtitle || ''}
            onChange={(value) => handleChange('subtitle', value)}
            placeholder="可选，≤100 字"
          />
          <ImageUploadField
            label="轮播图片"
            value={values.imageUrl || ''}
            onChange={(url) => handleChange('imageUrl', url)}
            variant="banner"
            hint="建议宽图约 1920×1080，JPEG / PNG / WebP。已启用且排序最前的一张会作为用户端首屏背景。"
            isRequired
          />
          <Grid columns={2} gap={4}>
            <TextInput
              label="跳转链接"
              value={values.linkUrl || ''}
              onChange={(value) => handleChange('linkUrl', value)}
              placeholder="/ielts 或完整 URL"
            />
            <TextInput
              label="按钮文案"
              value={values.buttonText || ''}
              onChange={(value) => handleChange('buttonText', value)}
              placeholder="如：开始练习"
            />
          </Grid>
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
                label="启用"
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
              onClick={() => navigate('/content/carousel')}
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
