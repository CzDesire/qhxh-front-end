import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  Card,
  Grid,
  NumberInput,
  Selector,
  Stack,
  Text,
  TextArea,
  TextInput,
} from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import type { ScoreBoardCaseDto } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';

const EXAM_TYPES = ['ielts', 'alevel'] as const;

const DEFAULT_VALUES: Partial<ScoreBoardCaseDto> = {
  studentName: '',
  beforeScore: 0,
  afterScore: 0,
  examType: 'ielts',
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

  const handleChange = <K extends keyof ScoreBoardCaseDto>(key: K, value: ScoreBoardCaseDto[K]) => {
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
    <Stack gap={6} style={{ maxWidth: '42rem', marginInline: 'auto' }} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center">
        <Button
          label="Back"
          icon={<ArrowLeft size={16} />}
          variant="secondary"
          size="sm"
          isIconOnly
          onClick={() => navigate('/content/score-board')}
        />
        <Text type="display-2" as="h1">
          {isEdit ? 'Edit Score Board Case' : 'Add Score Board Case'}
        </Text>
      </Stack>

      <Card padding={6}>
        <form onSubmit={handleSubmit}>
          <Stack gap={4}>
            <TextInput
              label="Student Name"
              value={values.studentName || ''}
              onChange={(value) => handleChange('studentName', value)}
              placeholder="Enter student name"
              isRequired
            />

            <Grid columns={2} gap={4}>
              <NumberInput
                label="Before Score"
                value={values.beforeScore ?? null}
                onChange={(value) => handleChange('beforeScore', value)}
              />
              <NumberInput
                label="After Score"
                value={values.afterScore ?? null}
                onChange={(value) => handleChange('afterScore', value)}
              />
            </Grid>

            <Selector
              label="Exam Type"
              options={[...EXAM_TYPES]}
              value={values.examType || 'ielts'}
              onChange={(value) => handleChange('examType', value as ScoreBoardCaseDto['examType'])}
            />

            <TextArea
              label="Description"
              value={values.description || ''}
              onChange={(value) => handleChange('description', value)}
              placeholder="Enter description"
              rows={4}
            />

            <Stack direction="horizontal" gap={3} justify="end">
              <Button
                type="button"
                label="Cancel"
                variant="secondary"
                onClick={() => navigate('/content/score-board')}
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
