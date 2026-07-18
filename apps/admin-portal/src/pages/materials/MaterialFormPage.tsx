import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  CheckboxInput,
  Grid,
  NumberInput,
  Selector,
  Stack,
  TextInput,
} from '@qhxh/ui';
import type { MaterialDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';

const FILE_TYPES = ['pdf', 'audio', 'video', 'image'] as const;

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
    navigate('/content/materials');
  };

  const isSubmitting = create.isPending || update.isPending;

  return (
    <FormPageShell
      title={isEdit ? '编辑教辅资料' : '新建教辅资料'}
      onBack={() => navigate('/content/materials')}
    >
      <form onSubmit={handleSubmit}>
        <Stack gap={4}>
          <TextInput
            label="标题"
            value={values.title || ''}
            onChange={(value) => handleChange('title', value)}
            isRequired
          />
          <TextInput
            label="文件 URL"
            value={values.fileUrl || ''}
            onChange={(value) => handleChange('fileUrl', value)}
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
              onClick={() => navigate('/content/materials')}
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
