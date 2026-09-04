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
  TextInput,
} from '@qhxh/ui';
import type {
  AlevelPaperListItem,
  AlevelPaperPrimaryMode,
  AlevelSeason,
  AlevelSubject,
} from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';

const SUBJECTS: AlevelSubject[] = ['math', 'physics', 'chemistry', 'biology', 'economics'];
const SEASONS: AlevelSeason[] = ['summer', 'winter'];
const PRIMARY_MODES: { value: AlevelPaperPrimaryMode; label: string }[] = [
  { value: 'paper_task', label: '试卷任务（主，下载+回传）' },
  { value: 'both', label: '任务 + 在线小题' },
  { value: 'online', label: '仅在线练习' },
];
const EXAM_BOARDS = ['cie', 'edexcel', 'aqa', 'ocr', 'other'];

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
  primaryMode: 'paper_task',
  examBoard: 'cie',
};

export default function AlevelPaperFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const { list, create, update } = useContentCrud<AlevelPaperListItem>('alevel-papers');
  const [values, setValues] = useState<Partial<AlevelPaperListItem>>(DEFAULT_VALUES);
  const [kpText, setKpText] = useState('');

  useEffect(() => {
    if (!isNew && list.data) {
      const row = list.data.find((item) => item.id === Number(id));
      if (row) {
        setValues({
          ...DEFAULT_VALUES,
          ...row,
          primaryMode: row.primaryMode || 'paper_task',
        });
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
    const payload: Partial<AlevelPaperListItem> = {
      ...values,
      knowledgePoints: kpText
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean),
      practiced: values.practiced ?? false,
      primaryMode: values.primaryMode || 'paper_task',
    };
    // 试题 / 评分细则 / 题目结构统一在「录入题目」维护，此处不写 URL 与 JSON
    delete payload.questionPaperUrl;
    delete payload.markSchemeUrl;
    delete payload.questionPaperOssId;
    delete payload.markSchemeOssId;

    if (isNew) {
      const created = (await create.mutateAsync(payload)) as { id?: number } | undefined;
      const newId = created?.id != null ? Number(created.id) : undefined;
      if (newId && Number.isFinite(newId)) {
        navigate(`/content/alevel-papers/${newId}/questions`);
        return;
      }
      navigate('/content/alevel-papers');
      return;
    }
    await update.mutateAsync({ id: Number(id), payload });
    navigate('/content/alevel-papers');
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
          <Text type="supporting" color="secondary">
            此处只维护试卷元数据。试题 PDF、评分细则与 AI 拆题请在「录入题目」中上传与操作
            {isNew ? '（保存后自动跳转）' : ''}。
          </Text>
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
          <Grid columns={3} gap={4}>
            <NumberInput
              label="难度"
              value={values.difficulty ?? null}
              onChange={(value) => handleChange('difficulty', value)}
            />
            <Selector
              label="考局"
              options={[...EXAM_BOARDS]}
              value={values.examBoard || 'cie'}
              onChange={(value) => handleChange('examBoard', value)}
            />
            <Selector
              label="主交互模式"
              options={PRIMARY_MODES.map((m) => m.value)}
              value={values.primaryMode || 'paper_task'}
              onChange={(value) => handleChange('primaryMode', value as AlevelPaperPrimaryMode)}
            />
          </Grid>

          <TextInput
            label="知识点（逗号分隔）"
            value={kpText}
            onChange={setKpText}
            placeholder="代数, 函数"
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
              label={isSubmitting ? '保存中…' : isNew ? '保存并录入题目' : '保存'}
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
