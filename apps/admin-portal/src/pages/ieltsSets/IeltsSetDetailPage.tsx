import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CheckboxInput,
  Grid,
  NumberInput,
  Selector,
  Stack,
  Text,
  TextArea,
  TextInput,
  Thinking,
} from '@qhxh/ui';
import { TabList, Tab } from '@astryxdesign/core';
import { ArrowLeft } from 'lucide-react';
import type { IeltsBankType, IeltsSetAdminMeta } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';
import { FileUploadField } from '../../features/content/components/FileUploadField';
import { ImageUploadField } from '../../features/content/components/ImageUploadField';
import { signOssUrl, toStableOssUrl } from '../../features/content/api/ossUpload';
import { ListeningPartEditor } from './ListeningPartEditor';
import { ReadingPassageEditor } from './ReadingPassageEditor';
import { WritingTaskEditor } from './WritingTaskEditor';
import { SpeakingPartEditor } from './SpeakingPartEditor';
import { ExamPublishPanel } from './ExamPublishPanel';
import { IeltsPdfIngestPanel } from './IeltsPdfIngestPanel';
import { clampIeltsPdfSection } from '../../features/content/api/ieltsPdfIngest';
import { examTypeLabel, listeningExamDurationText } from './examLabels';
import { contentPaths } from '../../routes/contentPaths';
import { IELTS_BANK_OPTIONS, ieltsBankMeta, ieltsBankOf } from './ieltsBanks';

const AUDIO_ACCEPT = 'audio/*,.mp3,.wav,.m4a,.aac,.ogg';
const EXAM_TYPE_OPTIONS = [
  { value: '', label: '未分类' },
  { value: 'academic', label: '学术类' },
  { value: 'general_training', label: '培训类' },
];

type SetExamMeta = Omit<IeltsSetAdminMeta, 'examType'> & {
  id: number;
  examType?: string | null;
  examPublishStatus?: string | null;
  examAudioUrl?: string | null;
  examAudioDurationMs?: number | null;
  speakingReady?: boolean | number | null;
};

const ALL_TABS = [
  { id: 'meta', label: '元信息' },
  { id: 'listening', label: '听力' },
  { id: 'reading', label: '阅读' },
  { id: 'writing', label: '写作' },
  { id: 'speaking', label: '口语' },
] as const;

type IeltsSetForm = Partial<IeltsSetAdminMeta> & {
  title?: string;
  setNo?: string;
  description?: string;
  sortOrder?: number;
  examType?: string;
  examAudioUrl?: string;
  examAudioDurationText?: string;
};

type DeepLinkSkill = 'listening' | 'reading' | 'writing' | 'speaking';

const SECTION_PARAM_KEYS = ['section', 'part', 'passage', 'task'] as const;

function readDeepLinkSkill(value: string | null): DeepLinkSkill | null {
  if (value === 'listening' || value === 'reading' || value === 'writing' || value === 'speaking') {
    return value;
  }
  return null;
}

/** 兼容 section/part/passage/task 四种别名，取第一个合法的正整数。 */
function readDeepLinkSection(params: URLSearchParams): number | null {
  for (const key of SECTION_PARAM_KEYS) {
    const raw = params.get(key);
    if (!raw) continue;
    const parsed = Number(raw);
    if (Number.isSafeInteger(parsed) && parsed > 0) return parsed;
  }
  return null;
}

function readDeepLinkQuestionNo(params: URLSearchParams): number | null {
  const raw = params.get('q');
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function asBool(v: unknown): boolean {
  return v === true || v === 1 || v === '1' || v === 'true';
}

function contractExamType(value: unknown): string {
  if (value === 'academic' || value === 'general_training') return value;
  return '';
}

function durationMsOf(text: string | undefined): number | null {
  const trimmed = (text || '').trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return Number.isSafeInteger(n) ? n : null;
}

function tabsFor(bank: IeltsBankType) {
  if (bank === 'set') return ALL_TABS;
  return ALL_TABS.filter((t) => t.id === 'meta' || t.id === bank);
}

export default function IeltsSetDetailPage() {
  const navigate = useNavigate();
  const { bank, setId } = useParams();
  const [searchParams] = useSearchParams();
  const deepLinkSkill = readDeepLinkSkill(searchParams.get('skill'));
  const deepLinkSection = readDeepLinkSection(searchParams);
  const deepLinkQuestionNo = readDeepLinkQuestionNo(searchParams);
  const isNew = setId === 'new' || !setId;
  const { list, create, update } = useContentCrud<SetExamMeta>('ielts-sets');
  const [tab, setTab] = useState<string>(deepLinkSkill ?? 'meta');
  const [audioPlayUrl, setAudioPlayUrl] = useState('');
  const [values, setValues] = useState<IeltsSetForm>({
    title: '',
    setNo: '',
    setId: '',
    bankType: ieltsBankOf(bank),
    description: '',
    sortOrder: 0,
    isFree: false,
    hasListening: false,
    hasReading: false,
    hasWriting: false,
    hasSpeaking: false,
  });

  const existing = useMemo(() => {
    if (isNew || !list.data) return undefined;
    return list.data.find(
      (item) =>
        String(item.id) === String(setId) ||
        String(item.setId || '') === String(setId) ||
        String(item.setNo || '') === String(setId),
    );
  }, [isNew, list.data, setId]);

  useEffect(() => {
    if (existing) {
      setValues({
        ...existing,
        title: existing.title || '',
        setNo: existing.setNo || existing.setId || '',
        setId: existing.setId || existing.setNo || '',
        bankType: ieltsBankOf(existing.bankType || bank),
        description: existing.description || '',
        sortOrder: existing.sortOrder ?? 0,
        isFree: asBool(existing.isFree),
        examType: contractExamType(existing.examType),
        examAudioUrl: existing.examAudioUrl || '',
        examAudioDurationText:
          existing.examAudioDurationMs == null ? '' : String(existing.examAudioDurationMs),
      });
    }
  }, [existing, bank]);

  useEffect(() => {
    const stable = values.examAudioUrl;
    if (!stable) {
      setAudioPlayUrl('');
      return;
    }
    let cancelled = false;
    void signOssUrl(stable).then(
      (url) => {
        if (!cancelled) setAudioPlayUrl(url);
      },
      () => {
        if (!cancelled) setAudioPlayUrl(stable);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [values.examAudioUrl]);

  const bankType = ieltsBankOf(values.bankType || bank);
  const bankMeta = ieltsBankMeta(bankType);
  const visibleTabs = tabsFor(bankType);
  const listPath = contentPaths.ieltsBank(bankType);

  useEffect(() => {
    if (deepLinkSkill) setTab(deepLinkSkill);
  }, [deepLinkSkill]);

  useEffect(() => {
    if (!visibleTabs.some((t) => t.id === tab)) setTab('meta');
  }, [tab, visibleTabs]);

  const initialSection =
    deepLinkSkill !== null && deepLinkSkill === tab && deepLinkSection !== null
      ? (clampIeltsPdfSection(deepLinkSkill, deepLinkSection) ?? 1)
      : undefined;
  const deepLinkQuestion = deepLinkSkill === tab ? deepLinkQuestionNo : null;

  if (!isNew && list.isLoading) return <Thinking variant="page" />;

  if (!isNew && !list.isLoading && !existing) {
    return (
      <Stack gap={4}>
        <Text>套题不存在</Text>
        <Button label="返回目录" onClick={() => navigate(listPath)} />
      </Stack>
    );
  }

  const handleChange = <K extends keyof IeltsSetForm>(key: K, value: IeltsSetForm[K]) => {
    setValues((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'setNo' && typeof value === 'string') next.setId = value;
      if (key === 'setId' && typeof value === 'string') next.setNo = value;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const setNo = (values.setNo || values.setId || '').trim();
    const title = (values.title || setNo || '').trim();
    if (!title) return;

    const durationText = (values.examAudioDurationText || '').trim();
    if (durationText && !/^\d+$/.test(durationText)) return;
    const payload = {
      title,
      setNo: setNo || undefined,
      setId: setNo || undefined,
      bankType,
      description: values.description || '',
      sortOrder: values.sortOrder ?? 0,
      isFree: asBool(values.isFree),
      coverUrl: values.coverUrl,
      examType: contractExamType(values.examType) || null,
      examAudioUrl: values.examAudioUrl || null,
      examAudioDurationMs: durationText ? Number(durationText) : null,
    };

    if (isNew) {
      await create.mutateAsync(payload);
    } else if (existing) {
      await update.mutateAsync({
        id: existing.id,
        payload,
      });
    }
    navigate(contentPaths.ieltsBank(bankType));
  };

  const isSubmitting = create.isPending || update.isPending;
  const displayCode = values.setNo || values.setId || existing?.id || setId;
  const free = asBool(values.isFree);

  return (
    <Stack gap={4} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center" justify="between">
        <Stack direction="horizontal" gap={3} vAlign="center">
          <Button
            label="返回"
            icon={<ArrowLeft size={16} />}
            variant="secondary"
            size="sm"
            isIconOnly
            onClick={() => navigate(listPath)}
          />
          <Stack gap={1}>
            <Text type="display-2" as="h1">
              {isNew ? `新建${bankMeta.label}套题` : `${bankMeta.label} ${displayCode}`}
            </Text>
            {!isNew ? (
              <Stack direction="horizontal" gap={2}>
                <Badge label={values.title || displayCode || ''} />
                <Badge label={bankMeta.label} />
                <Badge label={free ? '免费试做' : '付费'} variant={free ? 'success' : 'neutral'} />
              </Stack>
            ) : null}
          </Stack>
        </Stack>
      </Stack>

      {existing?.id ? (
        <ExamPublishPanel
          setId={existing.id}
          examPublishStatus={existing.examPublishStatus}
          speakingReady={existing.speakingReady === true || existing.speakingReady === 1}
        />
      ) : null}

      {existing?.id && bankType === 'set' ? (
        <IeltsPdfIngestPanel
          setId={existing.id}
          onApplied={() => {
            void list.refetch();
          }}
        />
      ) : null}

      <TabList value={tab} onChange={setTab} hasDivider>
        {visibleTabs.map((t) => (
          <Tab key={t.id} value={t.id} label={t.label} />
        ))}
      </TabList>

      {deepLinkQuestion !== null && tab !== 'meta' ? (
        <Text type="supporting">{`深链定位：第 ${deepLinkQuestion} 题`}</Text>
      ) : null}

      {tab === 'meta' ? (
        <Card padding={6}>
          <form onSubmit={handleSubmit}>
            <Stack gap={4}>
              <Grid columns={2} gap={4}>
                <TextInput
                  label="套题编号 (setNo)"
                  value={values.setNo || values.setId || ''}
                  onChange={(value) => handleChange('setNo', value)}
                  placeholder="如 C18T1"
                  isRequired
                  isDisabled={!isNew}
                />
                <TextInput
                  label="标题"
                  value={values.title || ''}
                  onChange={(value) => handleChange('title', value)}
                  placeholder="如 Cambridge 18 Test 1"
                  isRequired
                />
              </Grid>
              <Grid columns={2} gap={4}>
                <Selector
                  label="所属目录"
                  options={IELTS_BANK_OPTIONS}
                  value={bankType}
                  onChange={(value) => handleChange('bankType', ieltsBankOf(value))}
                />
                <NumberInput
                  label="排序"
                  value={values.sortOrder ?? 0}
                  onChange={(value) => handleChange('sortOrder', value || 0)}
                />
              </Grid>
              <ImageUploadField
                label="套题封面"
                value={values.coverUrl || ''}
                onChange={(url) => handleChange('coverUrl', url)}
                variant="cover"
                hint="可选"
              />
              <TextArea
                label="描述"
                value={values.description || ''}
                onChange={(value) => handleChange('description', value)}
                rows={3}
                placeholder="套题简介"
              />
              <Grid columns={2} gap={4}>
                <Selector
                  label="考试类型 examType"
                  options={EXAM_TYPE_OPTIONS}
                  value={contractExamType(values.examType)}
                  onChange={(value) => handleChange('examType', contractExamType(value))}
                />
                <TextInput
                  label="正式音频时长（毫秒）"
                  value={values.examAudioDurationText || ''}
                  onChange={(value) => handleChange('examAudioDurationText', value)}
                  placeholder="25–40 分钟，例如 1800000"
                />
              </Grid>
              {existing?.examType && !contractExamType(existing.examType) ? (
                <Text type="supporting">
                  {`已存类型「${existing.examType}」不是 academic 或 general_training。保存元信息后会清空。`}
                </Text>
              ) : null}
              {examTypeLabel(values.examType) ? (
                <Text type="supporting">{examTypeLabel(values.examType)}</Text>
              ) : null}
              <FileUploadField
                label="正式听力音频 examAudioUrl"
                value={values.examAudioUrl || ''}
                onChange={(url) => handleChange('examAudioUrl', url ? toStableOssUrl(url) : '')}
                accept={AUDIO_ACCEPT}
                hint="考场使用这一条连续音频，不使用各 Part 的练习音频"
              />
              {audioPlayUrl ? (
                // eslint-disable-next-line jsx-a11y/media-has-caption -- 正式音频预览，无字幕轨
                <audio controls src={audioPlayUrl} preload="none" style={{ width: '100%' }} />
              ) : null}
              <Text type="body">
                {listeningExamDurationText(durationMsOf(values.examAudioDurationText))}
              </Text>
              <Stack direction="horizontal" gap={4} style={{ flexWrap: 'wrap' }}>
                <CheckboxInput
                  label="免费试做 isFree"
                  value={free}
                  onChange={(value) => handleChange('isFree', value)}
                />
                {bankType === 'set' || bankType === 'listening' ? (
                  <CheckboxInput
                    label="听力已配置"
                    value={values.hasListening ?? false}
                    onChange={(value) => handleChange('hasListening', value)}
                    isDisabled
                  />
                ) : null}
                {bankType === 'set' || bankType === 'reading' ? (
                  <CheckboxInput
                    label="阅读已配置"
                    value={values.hasReading ?? false}
                    onChange={(value) => handleChange('hasReading', value)}
                    isDisabled
                  />
                ) : null}
                {bankType === 'set' || bankType === 'writing' ? (
                  <CheckboxInput
                    label="写作已配置"
                    value={values.hasWriting ?? false}
                    onChange={(value) => handleChange('hasWriting', value)}
                    isDisabled
                  />
                ) : null}
                {bankType === 'set' || bankType === 'speaking' ? (
                  <CheckboxInput
                    label="口语已配置"
                    value={values.hasSpeaking ?? false}
                    onChange={(value) => handleChange('hasSpeaking', value)}
                    isDisabled
                  />
                ) : null}
              </Stack>
              <Text type="supporting" color="secondary">
                {bankType === 'set'
                  ? '四科配置状态由 section 数据自动汇总，不可手改。请到对应科目 Tab 录入内容。'
                  : `${bankMeta.label}内容请到「${bankMeta.label}」Tab 录入。`}
              </Text>
              <Stack direction="horizontal" gap={3} justify="end">
                <Button
                  type="button"
                  label="取消"
                  variant="secondary"
                  onClick={() => navigate(listPath)}
                />
                <Button
                  type="submit"
                  label={isSubmitting ? '保存中…' : '保存元信息'}
                  variant="primary"
                  isDisabled={isSubmitting}
                  isLoading={isSubmitting}
                />
              </Stack>
            </Stack>
          </form>
        </Card>
      ) : isNew || !existing?.id ? (
        <Card padding={6}>
          <Stack gap={3}>
            <Text type="large">{visibleTabs.find((t) => t.id === tab)?.label || ''}</Text>
            <Text type="supporting">请先在「元信息」保存套题，获得套题 ID 后再录入该科内容。</Text>
          </Stack>
        </Card>
      ) : tab === 'listening' ? (
        <ListeningPartEditor setId={existing.id} initialSection={initialSection} />
      ) : tab === 'reading' ? (
        <ReadingPassageEditor setId={existing.id} initialSection={initialSection} />
      ) : tab === 'writing' ? (
        <WritingTaskEditor setId={existing.id} initialSection={initialSection} />
      ) : (
        <SpeakingPartEditor setId={existing.id} initialSection={initialSection} />
      )}
    </Stack>
  );
}
