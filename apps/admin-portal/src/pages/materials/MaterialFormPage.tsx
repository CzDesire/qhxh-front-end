import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, CheckboxInput, Grid, NumberInput, Selector, Stack, TextInput } from '@qhxh/ui';
import type { MaterialDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';
import { FileUploadField } from '../../features/content/components/FileUploadField';
import { contentPaths } from '../../routes/contentPaths';

const FILE_TYPES = ['pdf', 'audio', 'video', 'image'] as const;

function acceptForType(fileType?: MaterialDto['fileType']): string | undefined {
  switch (fileType) {
    case 'pdf':
      return 'application/pdf,.pdf';
    case 'audio':
      return 'audio/*,.mp3,.wav,.m4a,.aac,.ogg';
    case 'video':
      return 'video/*,.mp4,.webm,.mov,.m4v';
    case 'image':
      return 'image/jpeg,image/png,image/webp,image/gif,image/*';
    default:
      return undefined;
  }
}

const DEFAULT_VALUES: Partial<MaterialDto> = {
  title: '',
  fileUrl: '',
  fileType: 'pdf',
  size: 0,
  downloadCount: 0,
  subject: '',
  status: true,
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
    navigate(contentPaths.materials);
  };

  const isSubmitting = create.isPending || update.isPending;

  return (
    <FormPageShell
      title={isEdit ? '编辑教辅资料' : '新建教辅资料'}
      onBack={() => navigate(contentPaths.materials)}
    >
      <form onSubmit={handleSubmit}>
        <Stack gap={4}>
          <TextInput
            label="标题"
            value={values.title || ''}
            onChange={(value) => handleChange('title', value)}
            isRequired
          />
          <FileUploadField
            label="资料文件"
            value={values.fileUrl || ''}
            onChange={(url, meta) => {
              handleChange('fileUrl', url);
              if (meta?.size != null) handleChange('size', meta.size);
              if (url && meta?.fileName) {
                const lower = meta.fileName.toLowerCase();
                if (lower.endsWith('.pdf')) handleChange('fileType', 'pdf');
                else if (/\.(mp3|wav|m4a|aac|ogg)$/.test(lower)) handleChange('fileType', 'audio');
                else if (/\.(mp4|webm|mov|m4v)$/.test(lower)) handleChange('fileType', 'video');
                else if (/\.(jpe?g|png|gif|webp|bmp|svg)$/.test(lower))
                  handleChange('fileType', 'image');
              }
            }}
            accept={acceptForType(values.fileType)}
            hint="上传 PDF / 音视频 / 图片到 OSS，无需手填地址"
            isRequired
          />
          <Grid columns={2} gap={4}>
            <Selector
              label="文件类型"
              options={[...FILE_TYPES]}
              value={values.fileType || 'pdf'}
              onChange={(value) => handleChange('fileType', value as MaterialDto['fileType'])}
            />
            <TextInput
              label="科目"
              value={values.subject || ''}
              onChange={(value) => handleChange('subject', value)}
            />
          </Grid>
          <Grid columns={2} gap={4}>
            <NumberInput
              label="大小（字节）"
              value={values.size ?? null}
              onChange={(value) => handleChange('size', value)}
            />
            <NumberInput
              label="下载次数（只读运营）"
              value={values.downloadCount ?? null}
              onChange={(value) => handleChange('downloadCount', value)}
            />
          </Grid>
          <CheckboxInput
            label="上线"
            value={values.status ?? true}
            onChange={(value) => handleChange('status', value)}
          />
          <Stack direction="horizontal" gap={3} justify="end">
            <Button
              type="button"
              label="取消"
              variant="secondary"
              onClick={() => navigate(contentPaths.materials)}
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
