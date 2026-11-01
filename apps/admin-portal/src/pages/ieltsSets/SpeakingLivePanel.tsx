import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BusinessError } from '@qhxh/api';
import {
  Badge,
  Banner,
  Button,
  Card,
  CheckboxInput,
  Grid,
  Selector,
  Stack,
  Text,
  TextArea,
  TextInput,
  Thinking,
} from '@qhxh/ui';
import { apiClient } from '../../lib/api';
import { adminPath } from '../../features/content/hooks/useContentCrud';

/** 与后端 IeltsSpeakingLiveAdminService 对齐：GET/PUT /api/v1/admin/ielts-sets/{id}/speaking-live。 */
export interface SpeakingLiveFailure {
  code: string;
  path: string;
  message: string;
}

export interface SpeakingLiveConfig {
  enabled: boolean;
  voice: string | null;
  topic: string | null;
  difficulty: string | null;
  intro: string | null;
  speakingReady: boolean;
  failures: SpeakingLiveFailure[];
}

interface SaveResult {
  speakingReady: boolean;
  failures: SpeakingLiveFailure[];
}

const TOPIC_MAX = 64;
const INTRO_MAX = 512;
const CUSTOM_VOICE = '__custom__';
// Qwen3.8-Omni-Realtime 的有效音色（官方音色列表）；Mione 为英式女声，适合雅思。
// en-GB-A 等是 TTS 音色代码，Omni realtime 不接受，必须用这里的名字。
const VOICE_PRESETS = ['Mione', 'Jennifer', 'Aiden', 'Tina', 'Ethan', 'Ryan'];
const VOICE_OPTIONS = [
  { value: '', label: '使用全局默认音色' },
  ...VOICE_PRESETS.map((voice) => ({ value: voice, label: voice })),
  { value: CUSTOM_VOICE, label: '自定义…' },
];
const DIFFICULTY_OPTIONS = [
  { value: '', label: '未设置' },
  { value: 'easy', label: 'easy · 简单' },
  { value: 'medium', label: 'medium · 中等' },
  { value: 'hard', label: 'hard · 困难' },
];

function asRecord(raw: unknown): Record<string, unknown> {
  return raw != null && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
}

function asText(raw: unknown): string | null {
  return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
}

function asFailures(raw: unknown): SpeakingLiveFailure[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const row = asRecord(item);
    const message = typeof row.message === 'string' ? row.message : '';
    if (!message) return [];
    return [
      {
        code: typeof row.code === 'string' ? row.code : '',
        path: typeof row.path === 'string' ? row.path : '',
        message,
      },
    ];
  });
}

function asConfig(raw: unknown): SpeakingLiveConfig {
  const row = asRecord(raw);
  return {
    enabled: row.enabled === true,
    voice: asText(row.voice),
    topic: asText(row.topic),
    difficulty: asText(row.difficulty),
    intro: asText(row.intro),
    speakingReady: row.speakingReady === true,
    failures: asFailures(row.failures),
  };
}

function errorText(error: unknown): string {
  if (error instanceof BusinessError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return '请求失败';
}

/**
 * 套题「实时口语」配置。挂在口语 Part 编辑器顶部；
 * 保存只写 speaking_live_* 和 speakingReady，不发布套题。
 */
export function SpeakingLivePanel({ setId }: { setId: number }) {
  const queryClient = useQueryClient();
  const url = adminPath('ielts-sets', setId, 'speaking-live');
  const query = useQuery({
    queryKey: ['admin', 'ielts-sets', setId, 'speaking-live'],
    queryFn: async () => asConfig(await apiClient.get(url)),
  });

  const [enabled, setEnabled] = useState(false);
  const [voiceMode, setVoiceMode] = useState('');
  const [customVoice, setCustomVoice] = useState('');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [intro, setIntro] = useState('');
  const [result, setResult] = useState<SaveResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const data = query.data;
    if (!data) return;
    setEnabled(data.enabled);
    setTopic(data.topic ?? '');
    setDifficulty(data.difficulty ?? '');
    setIntro(data.intro ?? '');
    const voice = data.voice ?? '';
    if (voice && !VOICE_PRESETS.includes(voice)) {
      setVoiceMode(CUSTOM_VOICE);
      setCustomVoice(voice);
    } else {
      setVoiceMode(voice);
      setCustomVoice('');
    }
    // 不在这里清 result/message：save 成功后会 setQueryData 触发本 effect，
    // 清空会让刚保存的就绪状态与提示闪一下消失。
  }, [query.data]);

  const save = useMutation({
    mutationFn: async () =>
      (await apiClient.put(url, {
        enabled,
        voice: voiceMode === CUSTOM_VOICE ? customVoice.trim() : voiceMode,
        topic: topic.trim() || null,
        difficulty: difficulty || null,
        intro: intro.trim() || null,
      })) as unknown as SaveResult,
    onSuccess: (data) => {
      const next: SaveResult = {
        speakingReady: data?.speakingReady === true,
        failures: asFailures(data?.failures),
      };
      setResult(next);
      setMessage('实时口语配置已保存');
      queryClient.setQueryData(
        ['admin', 'ielts-sets', setId, 'speaking-live'],
        (prev: SpeakingLiveConfig | undefined) =>
          prev
            ? {
                ...prev,
                enabled,
                voice: voiceMode === CUSTOM_VOICE ? customVoice.trim() || null : voiceMode || null,
                topic: topic.trim() || null,
                difficulty: difficulty || null,
                intro: intro.trim() || null,
                speakingReady: next.speakingReady,
                failures: next.failures,
              }
            : prev,
      );
      void queryClient.invalidateQueries({ queryKey: ['admin', 'ielts-sets'] });
    },
    onError: (error) => {
      setResult(null);
      setMessage(null);
      setFormError(errorText(error));
    },
  });

  const ready = result ? result.speakingReady : (query.data?.speakingReady ?? false);
  const failures = result ? result.failures : (query.data?.failures ?? []);
  const customVoiceMissing = voiceMode === CUSTOM_VOICE && !customVoice.trim();
  const busy = query.isLoading || save.isPending;

  const readinessBadge = useMemo(
    () => (
      <Badge label={ready ? '口语就绪' : '口语未就绪'} variant={ready ? 'success' : 'warning'} />
    ),
    [ready],
  );

  const submit = () => {
    setFormError(null);
    setMessage(null);
    if (customVoiceMissing) {
      setFormError('自定义音色不能为空');
      return;
    }
    save.mutate();
  };

  if (query.isLoading) {
    return (
      <Card padding={4}>
        <Thinking variant="inline" label="加载实时口语配置…" />
      </Card>
    );
  }

  if (query.isError) {
    return (
      <Card padding={4}>
        <Stack gap={3}>
          <Text type="large">实时口语配置</Text>
          <Banner status="error" title={errorText(query.error)} />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            label="重试"
            onClick={() => void query.refetch()}
          />
        </Stack>
      </Card>
    );
  }

  return (
    <Card padding={6}>
      <Stack gap={4}>
        <Stack direction="horizontal" justify="between" vAlign="center" wrap="wrap" gap={2}>
          <Stack gap={1}>
            <Text type="large">实时口语配置</Text>
            <Text type="supporting" color="secondary">
              音色、话题和难度写入套题；speakingReady 只表示口语清单是否通过，不改变套题上架状态。
            </Text>
          </Stack>
          {readinessBadge}
        </Stack>

        <CheckboxInput
          label="开启实时口语 speakingLiveEnabled"
          description="关闭后该套题不能开考 live 口语；全局开关仍由 qhxh.ielts.speaking.live.enabled 控制。"
          value={enabled}
          onChange={setEnabled}
          isDisabled={save.isPending}
        />

        <Grid columns={2} gap={4}>
          <Stack gap={2}>
            <Selector
              label="音色 voice"
              options={VOICE_OPTIONS}
              value={voiceMode}
              onChange={(value) => setVoiceMode(value)}
              isDisabled={save.isPending}
            />
            {voiceMode === CUSTOM_VOICE ? (
              <TextInput
                label="自定义音色"
                value={customVoice}
                onChange={setCustomVoice}
                placeholder="例如 Mione（须为 Omni realtime 音色名）"
                status={
                  customVoiceMissing ? { type: 'error', message: '自定义音色不能为空' } : undefined
                }
              />
            ) : null}
          </Stack>
          <Selector
            label="难度 difficulty"
            options={DIFFICULTY_OPTIONS}
            value={difficulty}
            onChange={(value) => setDifficulty(value)}
            isDisabled={save.isPending}
          />
        </Grid>

        <TextInput
          label="话题 topic"
          description={`${topic.length}/${TOPIC_MAX} 字，可留空`}
          value={topic}
          onChange={(value) => setTopic(value.slice(0, TOPIC_MAX))}
          placeholder="例如 Hometown"
          isDisabled={save.isPending}
        />

        <TextArea
          label="口语首页简介 intro"
          description={`${intro.length}/${INTRO_MAX} 字，可留空`}
          value={intro}
          onChange={(value) => setIntro(value.slice(0, INTRO_MAX))}
          rows={3}
          placeholder="展示在口语首页的引导文案"
          isDisabled={save.isPending}
        />

        {failures.length > 0 ? (
          <Stack gap={2}>
            <Text type="label">口语清单失败项</Text>
            {failures.map((failure) => (
              <Stack key={`${failure.code}:${failure.path}`} gap={1}>
                <Text type="body">
                  {failure.code}
                  {failure.path ? ` · ${failure.path}` : ''}
                </Text>
                <Text type="supporting" color="secondary">
                  {failure.message}
                </Text>
              </Stack>
            ))}
          </Stack>
        ) : null}

        {formError ? <Banner status="error" title={formError} /> : null}
        {message ? <Banner status="success" title={message} /> : null}

        <Stack direction="horizontal" gap={2} justify="end">
          <Button
            type="button"
            label={save.isPending ? '保存中…' : '保存实时口语配置'}
            variant="primary"
            isDisabled={busy}
            isLoading={save.isPending}
            onClick={submit}
          />
        </Stack>
      </Stack>
    </Card>
  );
}
