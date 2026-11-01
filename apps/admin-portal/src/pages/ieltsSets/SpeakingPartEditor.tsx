import { useEffect, useMemo, useState } from 'react';
import {
  Banner,
  Button,
  Card,
  NumberInput,
  Stack,
  Text,
  TextArea,
  TextInput,
  Thinking,
} from '@qhxh/ui';
import { Plus, Save, Trash2 } from 'lucide-react';
import type { IeltsListeningQuestionAdmin, IeltsSpeakingPartAdmin } from '@qhxh/types';
import { useIeltsSkillSection } from '../../features/content/hooks/useIeltsSkillSection';
import { QuestionListEditor } from './QuestionListEditor';
import { SpeakingLivePanel } from './SpeakingLivePanel';
import { ExamDurationNote } from './examLabels';
import {
  normalizeQuestion,
  num,
  questionSnapshots,
  questionToPayload,
  str,
  type DraftQuestion,
  type QTypeSpec,
} from './questionDraft';

const PARTS = [1, 2, 3] as const;

const Q_TYPES: QTypeSpec[] = [{ value: 'speaking', label: '口语 speaking' }];

interface Draft {
  title: string;
  durationMinutes: number;
  prepareSeconds: number;
  cueCardTopic: string;
  cueCardPrompts: string[];
  questions: DraftQuestion[];
}

const EMPTY_DRAFT: Draft = {
  title: '',
  durationMinutes: 12,
  prepareSeconds: 60,
  cueCardTopic: '',
  cueCardPrompts: [],
  questions: [],
};

export function SpeakingPartEditor({
  setId,
  initialSection,
}: {
  setId: number;
  initialSection?: number;
}) {
  const [part, setPart] = useState(initialSection ?? 1);
  const { query, save } = useIeltsSkillSection<IeltsSpeakingPartAdmin>(setId, 'speaking', part);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [snapshot, setSnapshot] = useState('');
  const [jsonText, setJsonText] = useState('');
  const [showJson, setShowJson] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setPart(initialSection ?? 1);
  }, [initialSection]);

  useEffect(() => {
    if (!query.data) return;
    const next = draftFromApi(query.data, part);
    setDraft(next);
    setSnapshot(serializeDraft(next));
    setError(null);
  }, [query.data, part]);

  const dirty = serializeDraft(draft) !== snapshot;
  const exists = Boolean(query.data?.exists);
  const questionCount = draft.questions.length;

  const changePart = (next: number) => {
    if (next === part) return;
    if (
      dirty &&
      !window.confirm(`Part ${part} 有未保存修改，切换将丢失。确定切换到 Part ${next}？`)
    ) {
      return;
    }
    setPart(next);
    setMessage(null);
    setError(null);
  };

  const patch = (partial: Partial<Draft>) => setDraft((prev) => ({ ...prev, ...partial }));

  const handleSave = async () => {
    setError(null);
    setMessage(null);
    try {
      const data = await save.mutateAsync(toPayload(draft, part));
      const next = draftFromApi(data, part);
      setDraft(next);
      setSnapshot(serializeDraft(next));
      setMessage(`Part ${part} 已保存（${next.questions.length} 题）`);
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败');
    }
  };

  const importJson = () => {
    setError(null);
    setMessage(null);
    try {
      const parsed = JSON.parse(jsonText);
      const next = draftFromJson(parsed, part, draft);
      setDraft(next);
      setShowJson(false);
      setMessage('JSON 已填入表单，请核对后点击保存入库');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'JSON 无法解析');
    }
  };

  const saving = save.isPending;
  const headerNote = useMemo(() => {
    if (query.isLoading) return '加载中…';
    return exists ? `已入库 · ${questionCount} 题` : `尚未入库 · ${questionCount} 题草稿`;
  }, [query.isLoading, exists, questionCount]);

  const loaded = Boolean(query.data && Number(query.data.part) === part);

  return (
    <Stack gap={4}>
      <SpeakingLivePanel setId={setId} />
      <Stack
        direction="horizontal"
        gap={2}
        style={{ flexWrap: 'wrap' }}
        vAlign="center"
        justify="between"
      >
        <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
          {PARTS.map((p) => (
            <Button
              key={p}
              type="button"
              size="sm"
              variant={p === part ? 'primary' : 'secondary'}
              label={`Part ${p}`}
              onClick={() => changePart(p)}
            />
          ))}
        </Stack>
        <Stack direction="horizontal" gap={2} vAlign="center">
          <Text type="supporting" color="secondary">
            {headerNote}
            {dirty ? ' · 未保存' : ''}
          </Text>
          <Button
            type="button"
            size="sm"
            variant="primary"
            label={saving ? '保存中…' : '保存本 Part'}
            icon={<Save size={14} />}
            isDisabled={saving || !loaded}
            isLoading={saving}
            onClick={() => void handleSave()}
          />
        </Stack>
      </Stack>

      {query.isError ? (
        <Banner
          status="error"
          title={query.error instanceof Error ? query.error.message : '加载口语失败'}
        />
      ) : null}
      {error ? <Banner status="error" title={error} /> : null}
      {message ? <Banner status="success" title={message} /> : null}

      {!loaded ? (
        <Card padding={6}>
          <Thinking variant="page" label="加载口语内容…" />
        </Card>
      ) : null}

      {loaded ? (
        <>
          <Card padding={6}>
            <Stack gap={4}>
              <Text type="large">Part {part} 配置</Text>
              <TextInput
                label="标题"
                value={draft.title}
                onChange={(value) => patch({ title: value })}
                placeholder={`Speaking Part ${part}`}
              />
              <ExamDurationNote detail="口语考场不读此分钟数。Part 2 准备 60 秒、陈述上限 120 秒由考场固定。Part 1 和 Part 3 的上限写在每道题的 maxSeconds。" />
              {part === 2 ? (
                <NumberInput
                  label="准备时间 prepareSeconds（秒）"
                  value={draft.prepareSeconds}
                  onChange={(value) => patch({ prepareSeconds: value || 0 })}
                />
              ) : null}
            </Stack>
          </Card>

          {part === 2 ? (
            <Card padding={6}>
              <Stack gap={4}>
                <Stack direction="horizontal" justify="between" vAlign="center">
                  <Text type="large">Cue Card（话题卡）</Text>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    label="添加提示点"
                    icon={<Plus size={14} />}
                    onClick={() => patch({ cueCardPrompts: [...draft.cueCardPrompts, ''] })}
                  />
                </Stack>
                <TextInput
                  label="话题 topic"
                  value={draft.cueCardTopic}
                  onChange={(value) => patch({ cueCardTopic: value })}
                  placeholder="Describe a person who inspired you"
                />
                <Text type="supporting" color="secondary">
                  提示点 prompts：考生作答时应覆盖的要点（You should say: ...）。
                </Text>
                {draft.cueCardPrompts.map((prompt, idx) => (
                  <Stack key={`prompt-${idx}`} direction="horizontal" gap={2} vAlign="end">
                    <TextInput
                      label={`提示点 ${idx + 1}`}
                      value={prompt}
                      onChange={(value) => {
                        const next = [...draft.cueCardPrompts];
                        next[idx] = value;
                        patch({ cueCardPrompts: next });
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      isIconOnly
                      label="删除提示点"
                      icon={<Trash2 size={14} />}
                      onClick={() =>
                        patch({ cueCardPrompts: draft.cueCardPrompts.filter((_, i) => i !== idx) })
                      }
                    />
                  </Stack>
                ))}
              </Stack>
            </Card>
          ) : null}

          <Card padding={6}>
            <QuestionListEditor
              title="问题列表"
              questions={draft.questions}
              onChange={(questions) => patch({ questions })}
              qTypes={Q_TYPES}
              defaultQType="speaking"
              examMode="speaking"
              emptyHint={
                part === 2
                  ? 'Part 2 以话题卡为主；如需记录追问可在此添加。'
                  : '添加考官提问（Part 1 / Part 3 的问答）。'
              }
              showAnswer={false}
              showExaminerAudio={false}
            />
          </Card>

          <Card padding={6}>
            <Stack gap={3}>
              <Stack direction="horizontal" justify="between" vAlign="center">
                <Text type="large">JSON 导入本 Part</Text>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  label={showJson ? '收起' : '展开'}
                  onClick={() => setShowJson((v) => !v)}
                />
              </Stack>
              <Text type="supporting" color="secondary">
                粘贴后只填入表单，必须再点「保存本 Part」才会入库。
              </Text>
              {showJson ? (
                <Stack gap={3}>
                  <TextArea
                    label="Part JSON"
                    value={jsonText}
                    onChange={setJsonText}
                    rows={10}
                    placeholder='{"cueCard":{"topic":"...","prompts":[...]},"questions":[...]}'
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    label="导入到表单"
                    onClick={importJson}
                  />
                </Stack>
              ) : null}
            </Stack>
          </Card>
        </>
      ) : null}
    </Stack>
  );
}

function draftFromApi(data: IeltsSpeakingPartAdmin, part: number): Draft {
  const cj = data.contentJson || {};
  const cueCard = (data.cueCard ?? cj.cueCard) as { topic?: unknown; prompts?: unknown } | null;
  return {
    title: str(data.title ?? cj.title) || `Speaking Part ${part}`,
    durationMinutes: num(data.durationMinutes ?? cj.durationMinutes, 12),
    prepareSeconds: num(data.prepareSeconds ?? cj.prepareSeconds, 60),
    cueCardTopic: str(cueCard?.topic),
    cueCardPrompts: Array.isArray(cueCard?.prompts)
      ? cueCard.prompts.map((p) => str(p)).filter(Boolean)
      : [],
    questions: (data.questions || []).map((q, i) => normalizeQuestion(q, i, 'speaking')),
  };
}

function draftFromJson(parsed: unknown, part: number, current: Draft): Draft {
  if (Array.isArray(parsed)) {
    return {
      ...current,
      questions: parsed.map((q, i) =>
        normalizeQuestion(q as IeltsListeningQuestionAdmin, i, 'speaking'),
      ),
    };
  }
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as IeltsSpeakingPartAdmin;
    return draftFromApi({ ...obj, part, setId: obj.setId || 0 }, part);
  }
  throw new Error('JSON 需为题目数组或 Part 对象');
}

function toPayload(draft: Draft, part: number): Record<string, unknown> {
  return {
    title: draft.title.trim() || undefined,
    durationMinutes: draft.durationMinutes,
    prepareSeconds: draft.prepareSeconds,
    cueCard:
      part === 2
        ? {
            topic: draft.cueCardTopic.trim(),
            prompts: draft.cueCardPrompts.map((p) => p.trim()).filter(Boolean),
          }
        : undefined,
    questions: draft.questions.map((q, i) => questionToPayload(q, i)),
  };
}

function serializeDraft(d: Draft): string {
  return JSON.stringify({
    title: d.title,
    durationMinutes: d.durationMinutes,
    prepareSeconds: d.prepareSeconds,
    cueCardTopic: d.cueCardTopic,
    cueCardPrompts: d.cueCardPrompts,
    questions: questionSnapshots(d.questions),
  });
}
