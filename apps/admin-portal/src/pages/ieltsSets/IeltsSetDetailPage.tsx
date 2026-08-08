import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CheckboxInput,
  Grid,
  NumberInput,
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
import { ImageUploadField } from '../../features/content/components/ImageUploadField';

const TABS = [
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
};

const EMPTY: IeltsSetForm = {
  title: '',
  setNo: '',
  setId: '',
  description: '',
  sortOrder: 0,
  isFree: false,
  hasListening: false,
  hasReading: false,
  hasWriting: false,
  hasSpeaking: false,
};

function asBool(v: unknown): boolean {
  return v === true || v === 1 || v === '1' || v === 'true';
}

export default function IeltsSetDetailPage() {
  const navigate = useNavigate();
  const { setId } = useParams();
  const isNew = setId === 'new' || !setId;
  const { list, create, update } = useContentCrud<IeltsSetAdminMeta & { id: number }>('ielts-sets');
  const [tab, setTab] = useState('meta');
  const [values, setValues] = useState<IeltsSetForm>(EMPTY);
  const [contentNotes, setContentNotes] = useState({
    listening: '',
    reading: '',
    writing: '',
    speaking: '',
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
        description: existing.description || '',
        sortOrder: existing.sortOrder ?? 0,
        isFree: asBool(existing.isFree),
      });
    }
  }, [existing]);

  if (!isNew && list.isLoading) return <Thinking variant="page" />;

  if (!isNew && !list.isLoading && !existing) {
    return (
      <Stack gap={4}>
        <Text>套题不存在</Text>
        <Button label="返回列表" onClick={() => navigate('/content/ielts-sets')} />
      </Stack>
    );
  }

  const handleChange = <K extends keyof IeltsSetForm>(key: K, value: IeltsSetForm[K]) => {
    setValues((prev) => {
      const next = { ...prev, [key]: value };
      // setNo / setId 保持同步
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

    const payload = {
      title,
      setNo: setNo || undefined,
      setId: setNo || undefined,
      description: values.description || '',
      sortOrder: values.sortOrder ?? 0,
      isFree: asBool(values.isFree),
      coverUrl: values.coverUrl,
    };

    if (isNew) {
      await create.mutateAsync(payload as Partial<IeltsSetAdminMeta & { id: number }>);
    } else if (existing) {
      await update.mutateAsync({
        id: existing.id,
        payload: payload as Partial<IeltsSetAdminMeta & { id: number }>,
      });
    }
    navigate('/content/ielts-sets');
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
            onClick={() => navigate('/content/ielts-sets')}
          />
          <Stack gap={1}>
            <Text type="display-2" as="h1">
              {isNew ? '新建雅思套题' : `套题 ${displayCode}`}
            </Text>
            {!isNew ? (
              <Stack direction="horizontal" gap={2}>
                <Badge label={values.title || displayCode || ''} />
                <Badge label={free ? '免费试做' : '付费'} variant={free ? 'success' : 'neutral'} />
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
              <NumberInput
                label="排序"
                value={values.sortOrder ?? 0}
                onChange={(value) => handleChange('sortOrder', value || 0)}
              />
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
              <Stack direction="horizontal" gap={4} style={{ flexWrap: 'wrap' }}>
                <CheckboxInput
                  label="免费试做 isFree"
                  value={free}
                  onChange={(value) => handleChange('isFree', value)}
                />
                <CheckboxInput
                  label="听力已配置"
                  value={values.hasListening ?? false}
                  onChange={(value) => handleChange('hasListening', value)}
                  isDisabled
                />
                <CheckboxInput
                  label="阅读已配置"
                  value={values.hasReading ?? false}
                  onChange={(value) => handleChange('hasReading', value)}
                  isDisabled
                />
                <CheckboxInput
                  label="写作已配置"
                  value={values.hasWriting ?? false}
                  onChange={(value) => handleChange('hasWriting', value)}
                  isDisabled
                />
                <CheckboxInput
                  label="口语已配置"
                  value={values.hasSpeaking ?? false}
                  onChange={(value) => handleChange('hasSpeaking', value)}
                  isDisabled
                />
              </Stack>
              <Text type="supporting" color="secondary">
                四科配置状态由 section 数据自动汇总，不可手改；完整题目编辑后续对接 section 接口。
              </Text>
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
              `/api/v1/admin/ielts-sets/:id/sections` 后扩展。
            </Text>
            <TextArea
              label="内容配置（JSON 或备注）"
              value={contentNotes[tab as keyof typeof contentNotes] || ''}
              onChange={(value) => setContentNotes((prev) => ({ ...prev, [tab]: value }))}
              rows={12}
              placeholder={`粘贴 ${tab} 内容 JSON，或填写配置说明`}
            />
            <Text type="supporting" color="secondary">
              当前环境 section 内容由后端独立表维护；此备注仅本地草稿，保存元信息不会写入 section。
            </Text>
          </Stack>
        </Card>
      )}
    </Stack>
  );
}
