import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  Grid,
  NumberInput,
  Selector,
  Stack,
  TextArea,
  TextInput,
} from '@qhxh/ui';
import type { IeltsSubject, JijingDetail } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';

type JijingRow = JijingDetail & { id: number };

const SUBJECTS: IeltsSubject[] = ['listening', 'reading', 'writing', 'speaking'];

const DEFAULT_VALUES: Partial<JijingRow> = {
  jijingId: '',
  title: '',
  subject: 'speaking',
  examDate: '',
  year: new Date().getFullYear(),
  summary: '',
  contentHtml: '',
  tags: [],
  relatedSetIds: [],
  isFavorite: false,
  viewCount: 0,
};

export default function JijingFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id) && id !== 'new';
  const { list, create, update } = useContentCrud<JijingRow>('jijing');
  const [values, setValues] = useState<Partial<JijingRow>>(DEFAULT_VALUES);
  const [tagsText, setTagsText] = useState('');
  const [relatedText, setRelatedText] = useState('');

  useEffect(() => {
    if (isEdit && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      if (row) {
        setValues(row);
        setTagsText(row.tags?.join(', ') || '');
        setRelatedText(row.relatedSetIds?.join(', ') || '');
      }
    }
  }, [isEdit, id, list.data]);

  const handleChange = <K extends keyof JijingRow>(key: K, value: JijingRow[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Partial<JijingRow> = {
      ...values,
      jijingId: values.jijingId || `jj-${Date.now()}`,
      tags: tagsText
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean),
      relatedSetIds: relatedText
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean),
      isFavorite: false,
      viewCount: values.viewCount || 0,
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
            <TextInput
              label="机经 ID"
              value={values.jijingId || ''}
              onChange={(value) => handleChange('jijingId', value)}
              placeholder="可自动生成"
            />
            <Selector
              label="科目"
              options={[...SUBJECTS]}
              value={values.subject || 'speaking'}
              onChange={(value) => handleChange('subject', value as IeltsSubject)}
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
              isRequired
            />
            <NumberInput
              label="年份"
              value={values.year ?? null}
              onChange={(value) => handleChange('year', value)}
            />
          </Grid>
          <TextArea
            label="列表摘要"
            value={values.summary || ''}
            onChange={(value) => handleChange('summary', value)}
            rows={2}
            isRequired
          />
          <TextArea
            label="详情正文 HTML"
            value={values.contentHtml || ''}
            onChange={(value) => handleChange('contentHtml', value)}
            rows={8}
            placeholder="<p>...</p>"
            isRequired
          />
          <TextInput
            label="标签（逗号分隔）"
            value={tagsText}
            onChange={setTagsText}
          />
          <TextInput
            label="关联套题 setId（逗号分隔）"
            value={relatedText}
            onChange={setRelatedText}
            placeholder="2024-01-13"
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
