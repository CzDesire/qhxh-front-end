import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Grid, NumberInput, Stack, TextArea, TextInput } from '@qhxh/ui';
import type { TeacherDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';
import { ImageUploadField } from '../../features/content/components/ImageUploadField';

const DEFAULT_VALUES: Partial<TeacherDto> = {
  name: '',
  avatar: '',
  title: '',
  introduction: '',
  subjects: [],
  displayOrder: 0,
};

export default function TeacherFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { list, create, update } = useContentCrud<TeacherDto>('teachers');
  const [values, setValues] = useState<Partial<TeacherDto>>(DEFAULT_VALUES);
  const [subjectsText, setSubjectsText] = useState('');

  useEffect(() => {
    if (isEdit && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      if (row) {
        setValues(row);
        setSubjectsText(row.subjects?.join(', ') || '');
      }
    }
  }, [isEdit, id, list.data]);

  const handleChange = <K extends keyof TeacherDto>(key: K, value: TeacherDto[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...values,
      subjects: subjectsText
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean),
    };
    if (isEdit) {
      await update.mutateAsync({ id: Number(id), payload });
    } else {
      await create.mutateAsync(payload);
    }
    navigate('/content/teachers');
  };

  const isSubmitting = create.isPending || update.isPending;

  return (
    <FormPageShell
      title={isEdit ? '编辑名师' : '新建名师'}
      onBack={() => navigate('/content/teachers')}
    >
      <form onSubmit={handleSubmit}>
        <Stack gap={4}>
          <TextInput
            label="姓名"
            value={values.name || ''}
            onChange={(value) => handleChange('name', value)}
            placeholder="2–20 字"
            isRequired
          />
          <ImageUploadField
            label="头像"
            value={values.avatar || ''}
            onChange={(url) => handleChange('avatar', url)}
            variant="avatar"
            hint="可选，建议方形清晰头像"
          />
          <TextInput
            label="职称"
            value={values.title || ''}
            onChange={(value) => handleChange('title', value)}
            placeholder="如：雅思听力 / 口语主讲"
            isRequired
          />
          <TextInput
            label="授课科目"
            value={subjectsText}
            onChange={setSubjectsText}
            placeholder="逗号分隔，如 IELTS 听力, A-Level Math"
            isRequired
          />
          <Grid columns={2} gap={4}>
            <NumberInput
              label="展示排序"
              value={values.displayOrder ?? null}
              onChange={(value) => handleChange('displayOrder', value)}
            />
          </Grid>
          <TextArea
            label="简介"
            value={values.introduction || ''}
            onChange={(value) => handleChange('introduction', value)}
            placeholder="10–500 字"
            rows={4}
            isRequired
          />
          <Stack direction="horizontal" gap={3} justify="end">
            <Button
              type="button"
              label="取消"
              variant="secondary"
              onClick={() => navigate('/content/teachers')}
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
