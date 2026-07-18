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
import type { ScoreBoardCaseDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';

const EXAM_OPTIONS = [
  { value: 'ielts', label: '雅思' },
  { value: 'alevel', label: 'A-Level' },
];

const DEFAULT_VALUES: Partial<ScoreBoardCaseDto> = {
  studentName: '',
  beforeScore: 0,
  afterScore: 0,
  examType: 'ielts',
  subject: '',
  testDate: '',
  comment: '',
  description: '',
};

export default function ScoreBoardFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { list, create, update } = useContentCrud<ScoreBoardCaseDto>('scoreBoard');
  const [values, setValues] = useState<Partial<ScoreBoardCaseDto>>(DEFAULT_VALUES);

  useEffect(() => {
    if (isEdit && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      setValues(row || DEFAULT_VALUES);
    }
  }, [isEdit, id, list.data]);

  const handleChange = <K extends keyof ScoreBoardCaseDto>(
    key: K,
    value: ScoreBoardCaseDto[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isEdit) {
      await update.mutateAsync({ id: Number(id), payload: values });
    } else {
      await create.mutateAsync(values);
    }
    navigate('/content/score-board');
  };

  const isSubmitting = create.isPending || update.isPending;

  return (
    <FormPageShell
      title={isEdit ? '编辑提分案例' : '新建提分案例'}
      onBack={() => navigate('/content/score-board')}
    >
      <form onSubmit={handleSubmit}>
        <Stack gap={4}>
          <TextInput
            label="学生名"
            value={values.studentName || ''}
            onChange={(value) => handleChange('studentName', value)}
            placeholder="可匿名化，2–20 字"
            isRequired
          />
          <Grid columns={2} gap={4}>
            <Selector
              label="考试类型"
              options={EXAM_OPTIONS.map((o) => o.value)}
              value={values.examType || 'ielts'}
              onChange={(value) =>
                handleChange('examType', value as ScoreBoardCaseDto['examType'])
              }
            />
            <TextInput
              label="科目"
              value={values.subject || ''}
              onChange={(value) => handleChange('subject', value)}
              placeholder="IELTS 总分 / A-Level Math"
            />
          </Grid>
          <Grid columns={2} gap={4}>
            <NumberInput
              label="提分前"
              value={values.beforeScore ?? null}
              onChange={(value) => handleChange('beforeScore', value)}
              isRequired
            />
            <NumberInput
              label="提分后"
              value={values.afterScore ?? null}
              onChange={(value) => handleChange('afterScore', value)}
              isRequired
            />
          </Grid>
          <TextInput
            label="考试日期"
            value={values.testDate || ''}
            onChange={(value) => handleChange('testDate', value)}
            placeholder="YYYY-MM-DD"
          />
          <TextArea
            label="学员短评"
            value={values.comment || ''}
            onChange={(value) => handleChange('comment', value)}
            rows={3}
          />
          <TextArea
            label="补充描述"
            value={values.description || ''}
            onChange={(value) => handleChange('description', value)}
            rows={3}
          />
          <Stack direction="horizontal" gap={3} justify="end">
            <Button
              type="button"
              label="取消"
              variant="secondary"
              onClick={() => navigate('/content/score-board')}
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
