import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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
import type { IeltsSetAdminMeta } from '@qhxh/types';
import { useContentCrud } from '../../features/content/hooks/useContentCrud';

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const EXAM_TYPES = ['Academic', 'General'] as const;
const TABS = [
  { id: 'meta', label: '元信息' },
  { id: 'listening', label: '听力' },
  { id: 'reading', label: '阅读' },
  { id: 'writing', label: '写作' },
  { id: 'speaking', label: '口语' },
] as const;

function weekdayFromDate(dateStr: string) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return WEEKDAYS[d.getDay()];
}

const EMPTY: Partial<IeltsSetAdminMeta> = {
  setId: '',
  date: '',
  weekday: '',
  examType: 'Academic',
  region: '大陆',
  difficulty: 3,
  isFree: false,
  hasListening: false,
  hasReading: false,
  hasWriting: false,
  hasSpeaking: false,
};

export default function IeltsSetDetailPage() {
  const navigate = useNavigate();
  const { setId } = useParams();
  const isNew = setId === 'new' || !setId;
  const { list, create, update } = useContentCrud<IeltsSetAdminMeta>('ielts-sets');
  const [tab, setTab] = useState('meta');
  const [values, setValues] = useState<Partial<IeltsSetAdminMeta>>(EMPTY);
  const [contentNotes, setContentNotes] = useState({
    listening: '',
    reading: '',
    writing: '',
    speaking: '',
  });

  const existing = useMemo(
    () => (isNew ? undefined : list.data?.find((item) => item.setId === setId)),
    [isNew, list.data, setId],
  );

  useEffect(() => {
    if (existing) setValues(existing);
  }, [existing]);

  if (!isNew && list.isLoading) return <Thinking variant="page" />;

  const handleChange = <K extends keyof IeltsSetAdminMeta>(
    key: K,
    value: IeltsSetAdminMeta[K],
  ) => {
    setValues((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'date' && typeof value === 'string') {
        next.weekday = weekdayFromDate(value);
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...values,
      weekday: values.weekday || weekdayFromDate(values.date || ''),
    };
    if (isNew) {
      await create.mutateAsync(payload);
    } else if (existing) {
      await update.mutateAsync({ id: existing.id, payload });
    }
    navigate('/content/ielts-sets');
  };

  const isSubmitting = create.isPending || update.isPending;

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
            onClick={() => navigate('/content/ielts-sets')}
          />
          <Stack gap={1}>
            <Text type="display-2" as="h1">
              {isNew ? '新建雅思套题' : `套题 ${existing?.setId || setId}`}
            </Text>
            {!isNew && existing ? (
              <Stack direction="horizontal" gap={2}>
                <Badge label={existing.examType} />
                <Badge
                  label={existing.isFree ? '免费试做' : '付费'}
                  variant={existing.isFree ? 'success' : 'neutral'}
                />
              </Stack>
            ) : null}
          </Stack>
        </Stack>
      </Stack>

      <TabList value={tab} onChange={setTab} hasDivider>
        {TABS.map((t) => (
          <Tab key={t.id} value={t.id} label={t.label} />
        ))}
      </TabList>

      {tab === 'meta' ? (
        <Card padding={6}>
          <form onSubmit={handleSubmit}>
            <Stack gap={4}>
              <Grid columns={2} gap={4}>
                <TextInput
                  label="套题 ID (setId)"
                  value={values.setId || ''}
                  onChange={(value) => handleChange('setId', value)}
                  placeholder="如 2024-01-13"
                  isRequired
                  isDisabled={!isNew}
                />
                <TextInput
                  label="考试日期"
                  value={values.date || ''}
                  onChange={(value) => handleChange('date', value)}
                  placeholder="YYYY-MM-DD"
                  isRequired
                />
              </Grid>
              <Grid columns={2} gap={4}>
                <TextInput
                  label="星期"
                  value={values.weekday || ''}
                  onChange={(value) => handleChange('weekday', value)}
                  placeholder="由日期自动计算"
                />
                <Selector
                  label="考试类型"
                  options={[...EXAM_TYPES]}
                  value={values.examType || 'Academic'}
                  onChange={(value) => handleChange('examType', value)}
                />
              </Grid>
              <Grid columns={2} gap={4}>
                <TextInput
                  label="考区"
                  value={values.region || ''}
                  onChange={(value) => handleChange('region', value)}
                  isRequired
                />
                <NumberInput
                  label="难度 (1–5 星)"
                  value={values.difficulty ?? null}
                  onChange={(value) =>
                    handleChange('difficulty', Math.min(5, Math.max(1, value || 1)) as 1 | 2 | 3 | 4 | 5)
                  }
                />
              </Grid>
              <Stack direction="horizontal" gap={4} style={{ flexWrap: 'wrap' }}>
                <CheckboxInput
                  label="免费试做 isFree"
                  value={values.isFree ?? false}
                  onChange={(value) => handleChange('isFree', value)}
                />
                <CheckboxInput
                  label="听力已配置"
                  value={values.hasListening ?? false}
                  onChange={(value) => handleChange('hasListening', value)}
                />
                <CheckboxInput
                  label="阅读已配置"
                  value={values.hasReading ?? false}
                  onChange={(value) => handleChange('hasReading', value)}
                />
                <CheckboxInput
                  label="写作已配置"
                  value={values.hasWriting ?? false}
                  onChange={(value) => handleChange('hasWriting', value)}
                />
                <CheckboxInput
                  label="口语已配置"
                  value={values.hasSpeaking ?? false}
                  onChange={(value) => handleChange('hasSpeaking', value)}
                />
              </Stack>
              <Stack direction="horizontal" gap={3} justify="end">
                <Button
                  type="button"
                  label="取消"
                  variant="secondary"
                  onClick={() => navigate('/content/ielts-sets')}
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
      ) : (
        <Card padding={6}>
          <Stack gap={4}>
            <Text type="large">
              {tab === 'listening' && '听力 Part 1–4（audioUrl、duration、questions[]）'}
              {tab === 'reading' && '阅读 Passage 1–3（title、bodyHtml、questions[]）'}
              {tab === 'writing' && '写作 Task 1–2（description、chartImageUrl、wordCountMin）'}
              {tab === 'speaking' && '口语 Part 1–3（questions、cueCard、prepareSeconds）'}
            </Text>
            <Text type="supporting">
              一期支持在此维护各科 JSON / 说明；完整题目编辑器可对接
              `/api/admin/ielts/sets/:setId/{tab}` 后扩展。
            </Text>
            <TextArea
              label="内容配置（JSON 或备注）"
              value={contentNotes[tab as keyof typeof contentNotes] || ''}
              onChange={(value) =>
                setContentNotes((prev) => ({ ...prev, [tab]: value }))
              }
              rows={12}
              placeholder={`粘贴 ${tab} 内容 JSON，或填写配置说明`}
            />
            <Stack direction="horizontal" justify="end">
              <Button
                label="标记已配置并保存"
                variant="primary"
                onClick={async () => {
                  const flagKey =
                    tab === 'listening'
                      ? 'hasListening'
                      : tab === 'reading'
                        ? 'hasReading'
                        : tab === 'writing'
                          ? 'hasWriting'
                          : 'hasSpeaking';
                  const payload = { ...values, [flagKey]: true };
                  if (existing) {
                    await update.mutateAsync({ id: existing.id, payload });
                    setValues(payload);
                  }
                }}
              />
            </Stack>
          </Stack>
        </Card>
      )}
    </Stack>
  );
}
