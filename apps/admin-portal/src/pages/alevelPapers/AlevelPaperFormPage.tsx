import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  CheckboxInput,
  Grid,
  NumberInput,
  Selector,
  Stack,
  Text,
  TextArea,
  TextInput,
} from '@qhxh/ui';
import type { AlevelPaperListItem, AlevelSeason, AlevelSubject } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';

const SUBJECTS: AlevelSubject[] = ['math', 'physics', 'chemistry', 'biology', 'economics'];
const SEASONS: AlevelSeason[] = ['summer', 'winter'];

const DEFAULT_VALUES: Partial<AlevelPaperListItem> = {
  title: '',
  subject: 'math',
  year: new Date().getFullYear(),
  season: 'summer',
  paperNumber: 'P1',
  allowsImageAnswer: true,
  durationSeconds: 5400,
  totalScore: 100,
  difficulty: 3,
  isFree: false,
  practiced: false,
  questionCount: 0,
  knowledgePoints: [],
};

export default function AlevelPaperFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const { list, create, update } = useContentCrud<AlevelPaperListItem>('alevel-papers');
  const [values, setValues] = useState<Partial<AlevelPaperListItem>>(DEFAULT_VALUES);
  const [kpText, setKpText] = useState('');
  const [questionsJson, setQuestionsJson] = useState('[]');

  useEffect(() => {
    if (!isNew && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      if (row) {
        setValues(row);
        setKpText(row.knowledgePoints?.join(', ') || '');
      }
    }
  }, [isNew, id, list.data]);

  const handleChange = <K extends keyof AlevelPaperListItem>(
    key: K,
    value: AlevelPaperListItem[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let questionCount = values.questionCount || 0;
    try {
      const parsed = JSON.parse(questionsJson || '[]');
      if (Array.isArray(parsed)) questionCount = parsed.length || questionCount;
    } catch {
      // keep existing count
    }
    const payload: Partial<AlevelPaperListItem> = {
      ...values,
      knowledgePoints: kpText
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean),
      questionCount,
      practiced: values.practiced ?? false,
    };
    if (isNew) {
      const created = (await create.mutateAsync(payload)) as { id?: number } | undefined;
      const newId = created?.id != null ? Number(created.id) : undefined;
      // 新建后进入题目录入（AI / 人工）
      if (newId && Number.isFinite(newId)) {
        navigate(`/content/alevel-papers/${newId}/questions`);
        return;
      }
      navigate('/content/alevel-papers');
      return;
    }
    await update.mutateAsync({ id: Number(id), payload });
    navigate(`/content/alevel-papers/${id}/questions`);
  };

  const isSubmitting = create.isPending || update.isPending;

  return (
    <FormPageShell
      title={isNew ? '新建 A-Level 试卷' : '编辑 A-Level 试卷'}
      onBack={() => navigate('/content/alevel-papers')}
      maxWidth="56rem"
    >
      <form onSubmit={handleSubmit}>
        <Stack gap={4}>
          <TextInput
            label="试卷标题"
            value={values.title || ''}
            onChange={(value) => handleChange('title', value)}
            isRequired
          />
          <Grid columns={3} gap={4}>
            <Selector
              label="科目"
              options={[...SUBJECTS]}
              value={values.subject || 'math'}
              onChange={(value) => handleChange('subject', value as AlevelSubject)}
            />
            <NumberInput
              label="年份"
              value={values.year ?? null}
              onChange={(value) => handleChange('year', value)}
            />
            <Selector
              label="考季"
              options={[...SEASONS]}
              value={values.season || 'summer'}
              onChange={(value) => handleChange('season', value as AlevelSeason)}
            />
          </Grid>
          <Grid columns={3} gap={4}>
            <TextInput
              label="卷号"
              value={values.paperNumber || ''}
              onChange={(value) => handleChange('paperNumber', value)}
              isRequired
            />
            <NumberInput
              label="时长（秒）"
              value={values.durationSeconds ?? null}
              onChange={(value) => handleChange('durationSeconds', value)}
            />
            <NumberInput
              label="满分"
              value={values.totalScore ?? null}
              onChange={(value) => handleChange('totalScore', value)}
            />
          </Grid>
          <Grid columns={2} gap={4}>
            <NumberInput
              label="难度"
              value={values.difficulty ?? null}
              onChange={(value) => handleChange('difficulty', value)}
            />
            <NumberInput
              label="题量"
              value={values.questionCount ?? null}
              onChange={(value) => handleChange('questionCount', value)}
            />
          </Grid>
          <TextInput
            label="知识点（逗号分隔）"
            value={kpText}
            onChange={setKpText}
            placeholder="代数, 函数"
          />
          <Text type="supporting" color="secondary">
            题目请在保存试卷后，通过「录入题目」页维护（支持 PDF/拍照 AI 解析 + 人工编辑）。 下方
            JSON 仅作兼容展示，不再作为主录入方式。
          </Text>
          <TextArea
            label="题目 JSON（兼容/只读草稿，可不填）"
            value={questionsJson}
            onChange={setQuestionsJson}
            rows={4}
            placeholder="建议使用「录入题目」可视化编辑"
          />
          <Stack direction="horizontal" gap={4}>
            <CheckboxInput
              label="免费试做"
              value={values.isFree ?? false}
              onChange={(value) => handleChange('isFree', value)}
            />
            <CheckboxInput
              label="允许图片作答"
              value={values.allowsImageAnswer ?? true}
              onChange={(value) => handleChange('allowsImageAnswer', value)}
            />
          </Stack>
          <Stack direction="horizontal" gap={3} justify="end">
            <Button
              type="button"
              label="取消"
              variant="secondary"
              onClick={() => navigate('/content/alevel-papers')}
            />
            {!isNew && (
              <Button
                type="button"
                label="录入题目"
                variant="secondary"
                onClick={() => navigate(`/content/alevel-papers/${id}/questions`)}
              />
            )}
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
