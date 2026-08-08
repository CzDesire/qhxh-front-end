import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Grid, NumberInput, Selector, Stack, TextArea, TextInput } from '@qhxh/ui';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';
import type { AdminJijingRow } from './JijingListPage';

const SUBJECTS = ['listening', 'reading', 'writing', 'speaking'] as const;

const DEFAULT_VALUES: Partial<AdminJijingRow> = {
  title: '',
  examType: 'ielts',
  skill: 'speaking',
  examDate: '',
  summary: '',
  content: '',
  source: '',
  sortOrder: 0,
  status: '0',
  viewCount: 0,
};

export default function JijingFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id) && id !== 'new';
  const { list, create, update } = useContentCrud<AdminJijingRow>('jijing');
  const [values, setValues] = useState<Partial<AdminJijingRow>>(DEFAULT_VALUES);

  useEffect(() => {
    if (isEdit && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      if (row) {
        setValues({
          ...row,
          examDate: row.examDate ? String(row.examDate).slice(0, 10) : '',
        });
      }
    }
  }, [isEdit, id, list.data]);

  const handleChange = <K extends keyof AdminJijingRow>(key: K, value: AdminJijingRow[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Partial<AdminJijingRow> = {
      title: values.title,
      examType: values.examType || 'ielts',
      skill: values.skill || 'speaking',
      content: values.content || '',
      summary: values.summary || '',
      source: values.source || '',
      examDate: values.examDate || null,
      sortOrder: values.sortOrder ?? 0,
      status: values.status ?? '0',
    };
    if (isEdit) {
      await update.mutateAsync({ id: Number(id), payload });
    } else {
      await create.mutateAsync(payload);
    }
    navigate('/content/jijing');
  };

  const isSubmitting = create.isPending || update.isPending;

  return (
    <FormPageShell
      title={isEdit ? '编辑机经' : '新建机经'}
      onBack={() => navigate('/content/jijing')}
      maxWidth="56rem"
    >
      <form onSubmit={handleSubmit}>
        <Stack gap={4}>
          <Grid columns={2} gap={4}>
            <Selector
              label="科目"
              options={[...SUBJECTS]}
              value={values.skill || 'speaking'}
              onChange={(value) => handleChange('skill', value)}
            />
            <TextInput
              label="考试类型"
              value={values.examType || 'ielts'}
              onChange={(value) => handleChange('examType', value)}
            />
          </Grid>
          <TextInput
            label="标题"
            value={values.title || ''}
            onChange={(value) => handleChange('title', value)}
            isRequired
          />
          <Grid columns={2} gap={4}>
            <TextInput
              label="考试日"
              value={values.examDate || ''}
              onChange={(value) => handleChange('examDate', value)}
              placeholder="YYYY-MM-DD"
            />
            <NumberInput
              label="排序"
              value={values.sortOrder ?? null}
              onChange={(value) => handleChange('sortOrder', value ?? 0)}
            />
          </Grid>
          <TextInput
            label="来源"
            value={values.source || ''}
            onChange={(value) => handleChange('source', value)}
            placeholder="机经汇总 / 官方回忆"
          />
          <TextArea
            label="列表摘要"
            value={values.summary || ''}
            onChange={(value) => handleChange('summary', value)}
            rows={2}
          />
          <TextArea
            label="详情正文 HTML"
            value={values.content || ''}
            onChange={(value) => handleChange('content', value)}
            rows={8}
            placeholder="<p>...</p>"
            isRequired
          />
          <Selector
            label="状态"
            options={['0', '1']}
            value={values.status || '0'}
            onChange={(value) => handleChange('status', value)}
          />
          <Stack direction="horizontal" gap={3} justify="end">
            <Button
              type="button"
              label="取消"
              variant="secondary"
              onClick={() => navigate('/content/jijing')}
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
