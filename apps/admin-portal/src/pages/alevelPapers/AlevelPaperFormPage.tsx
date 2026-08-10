import { useEffect, useRef, useState } from 'react';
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
import type {
  AlevelPaperListItem,
  AlevelPaperPrimaryMode,
  AlevelSeason,
  AlevelSubject,
} from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FormPageShell } from '../../features/content/components/FormPageShell';
import { uploadOssFile } from '../../features/content/api/ossUpload';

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
  questionPaperUrl: '',
  markSchemeUrl: '',
};

export default function AlevelPaperFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const { list, create, update } = useContentCrud<AlevelPaperListItem>('alevel-papers');
  const [values, setValues] = useState<Partial<AlevelPaperListItem>>(DEFAULT_VALUES);
  const [kpText, setKpText] = useState('');
  const [questionsJson, setQuestionsJson] = useState('[]');
  const [uploadingQp, setUploadingQp] = useState(false);
  const [uploadingMs, setUploadingMs] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const qpInputRef = useRef<HTMLInputElement>(null);
  const msInputRef = useRef<HTMLInputElement>(null);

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

  const uploadPdf = async (file: File, kind: 'qp' | 'ms') => {
    setUploadError(null);
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setUploadError('请上传 PDF 文件');
      return;
    }
    if (kind === 'qp') setUploadingQp(true);
    else setUploadingMs(true);
    try {
      const result = await uploadOssFile(file);
      if (kind === 'qp') {
        handleChange('questionPaperUrl', result.url);
        if (result.ossId != null) handleChange('questionPaperOssId', result.ossId);
      } else {
        handleChange('markSchemeUrl', result.url);
        if (result.ossId != null) handleChange('markSchemeOssId', result.ossId);
      }
    } catch {
      setUploadError('上传失败，请检查 OSS 配置与权限');
    } finally {
      if (kind === 'qp') setUploadingQp(false);
      else setUploadingMs(false);
    }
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
      primaryMode: values.primaryMode || 'paper_task',
    };
    if (isNew) {
      const created = (await create.mutateAsync(payload)) as { id?: number } | undefined;
      const newId = created?.id != null ? Number(created.id) : undefined;
      if (newId && Number.isFinite(newId)) {
        // 试卷任务为主：保存后回到编辑页补文件；仍提供录入题目入口
        navigate(`/content/alevel-papers/${newId}`);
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
            真题主路径为「试卷任务」：请上传 Question Paper 与 Mark
            Scheme（PDF）。在线小题为辅，可在保存后「录入题目」。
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

          <div>
            <Text type="label" weight="medium">
              Question Paper（试题 PDF）
            </Text>
            <Stack direction="horizontal" gap={3} style={{ marginTop: 8 }} vAlign="center">
              <input
                ref={qpInputRef}
                type="file"
                accept="application/pdf,.pdf"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void uploadPdf(f, 'qp');
                  e.target.value = '';
                }}
              />
              <Button
                type="button"
                label={uploadingQp ? '上传中…' : '上传试题 PDF'}
                variant="secondary"
                size="sm"
                onClick={() => qpInputRef.current?.click()}
                isDisabled={uploadingQp}
                isLoading={uploadingQp}
              />
              {values.questionPaperUrl ? (
                <a href={values.questionPaperUrl} target="_blank" rel="noreferrer">
                  已上传 · 预览
                </a>
              ) : (
                <Text type="supporting" color="secondary">
                  未上传
                </Text>
              )}
              {values.questionPaperUrl ? (
                <Button
                  type="button"
                  label="清除"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    handleChange('questionPaperUrl', '');
                    handleChange('questionPaperOssId', undefined as never);
                  }}
                />
              ) : null}
            </Stack>
            <TextInput
              label="或直接填写试题 URL"
              value={values.questionPaperUrl || ''}
              onChange={(value) => handleChange('questionPaperUrl', value)}
              placeholder="https://..."
            />
          </div>

          <div>
            <Text type="label" weight="medium">
              Mark Scheme（评分细则 PDF）
            </Text>
            <Stack direction="horizontal" gap={3} style={{ marginTop: 8 }} vAlign="center">
              <input
                ref={msInputRef}
                type="file"
                accept="application/pdf,.pdf"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void uploadPdf(f, 'ms');
                  e.target.value = '';
                }}
              />
              <Button
                type="button"
                label={uploadingMs ? '上传中…' : '上传评分细则 PDF'}
                variant="secondary"
                size="sm"
                onClick={() => msInputRef.current?.click()}
                isDisabled={uploadingMs}
                isLoading={uploadingMs}
              />
              {values.markSchemeUrl ? (
                <a href={values.markSchemeUrl} target="_blank" rel="noreferrer">
                  已上传 · 预览
                </a>
              ) : (
                <Text type="supporting" color="secondary">
                  未上传
                </Text>
              )}
              {values.markSchemeUrl ? (
                <Button
                  type="button"
                  label="清除"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    handleChange('markSchemeUrl', '');
                    handleChange('markSchemeOssId', undefined as never);
                  }}
                />
              ) : null}
            </Stack>
            <TextInput
              label="或直接填写评分细则 URL"
              value={values.markSchemeUrl || ''}
              onChange={(value) => handleChange('markSchemeUrl', value)}
              placeholder="https://..."
            />
          </div>

          {uploadError ? (
            <Text type="supporting" style={{ color: '#b42318' }}>
              {uploadError}
            </Text>
          ) : null}

          <TextInput
            label="知识点（逗号分隔）"
            value={kpText}
            onChange={setKpText}
            placeholder="代数, 函数"
          />
          <Text type="supporting" color="secondary">
            在线小题（辅路径）可在「录入题目」中维护。试卷任务主路径不依赖拆题入库。
          </Text>
          <TextArea
            label="题目 JSON（兼容/可不填）"
            value={questionsJson}
            onChange={setQuestionsJson}
            rows={3}
            placeholder="建议使用「录入题目」"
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
                label="录入题目（辅）"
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
