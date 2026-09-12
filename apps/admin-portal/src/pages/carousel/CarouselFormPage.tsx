import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, CheckboxInput, Grid, Stack, Text, TextInput } from '@qhxh/ui';
import type { CarouselDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';
import { ImageUploadField } from '../../features/content/components/ImageUploadField';
import { toStableOssUrl } from '../../features/content/api/ossUpload';
import { contentPaths } from '../../routes/contentPaths';
import { pickLiveHero } from './liveHero';

const DEFAULT_VALUES: Partial<CarouselDto> = {
  title: '',
  subtitle: '',
  imageUrl: '',
  linkUrl: '',
  buttonText: '',
  sortOrder: 0,
  isEnabled: false,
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
      const live = pickLiveHero(list.data);
      setValues({
        ...row,
        imageUrl: stable || toStableOssUrl(row.imageUrl || ''),
        isEnabled: live?.id === row.id,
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
    navigate(contentPaths.homeHero);
  };

  const isSubmitting = create.isPending || update.isPending;

  return (
    <FormPageShell
      title={isEdit ? '编辑 Hero 图' : '上传 Hero 图'}
      onBack={() => navigate(contentPaths.homeHero)}
    >
      <form onSubmit={handleSubmit}>
        <Stack gap={4}>
          <TextInput
            label="标题"
            value={values.title || ''}
            onChange={(value) => handleChange('title', value)}
            placeholder="后台识别用，1–50 字"
            isRequired
          />
          <TextInput
            label="副标题"
            value={values.subtitle || ''}
            onChange={(value) => handleChange('subtitle', value)}
            placeholder="可选，≤100 字"
          />
          <ImageUploadField
            label="Hero 图片"
            value={values.imageUrl || ''}
            onChange={(url) => handleChange('imageUrl', url)}
            variant="banner"
            hint="建议宽图约 1920×1080，JPEG / PNG / WebP。默认为候选图；要立刻上线请勾选下方选项，或保存后在列表里点「设为生效」。"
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
          <Stack gap={1}>
            <CheckboxInput
              label="保存后立即设为当前生效"
              value={values.isEnabled ?? false}
              onChange={(value) => handleChange('isEnabled', value)}
            />
            <Text type="supporting">
              用户端首页同时只能有一张生效 Hero。勾选后，其他候选图会自动取消生效。
            </Text>
          </Stack>
          <Stack direction="horizontal" gap={3} justify="end">
            <Button
              type="button"
              label="取消"
              variant="secondary"
              onClick={() => navigate(contentPaths.homeHero)}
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
