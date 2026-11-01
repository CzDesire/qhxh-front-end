import { useEffect, useMemo, useState } from 'react';
import { Banner, Button, Card, NumberInput, Stack, Text, TextArea, Thinking } from '@qhxh/ui';
import { Save } from 'lucide-react';
import type { IeltsListeningQuestionAdmin, IeltsWritingTaskAdmin } from '@qhxh/types';
import { useIeltsSkillSection } from '../../features/content/hooks/useIeltsSkillSection';
import { ImageUploadField } from '../../features/content/components/ImageUploadField';
import { signOssUrl, toStableOssUrl } from '../../features/content/api/ossUpload';
import { QuestionListEditor } from './QuestionListEditor';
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

const TASKS = [1, 2] as const;

const Q_TYPES: QTypeSpec[] = [{ value: 'essay', label: '写作 essay' }];

interface Draft {
  description: string;
  /** 可入库的稳定 OSS 引用 */
  chartImageUrl: string;
  /** 预览用签名地址 */
  chartPlayUrl: string;
  wordCountMin: number;
  durationMinutes: number;
  bulletText: string;
  questions: DraftQuestion[];
}

function emptyDraft(task: number): Draft {
  return {
    description: '',
    chartImageUrl: '',
    chartPlayUrl: '',
    wordCountMin: task === 1 ? 150 : 250,
    durationMinutes: task === 1 ? 20 : 40,
    bulletText: '',
    questions: [],
  };
}

export function WritingTaskEditor({
  setId,
  initialSection,
}: {
  setId: number;
  initialSection?: number;
}) {
  const [task, setTask] = useState(initialSection ?? 1);
  const { query, save } = useIeltsSkillSection<IeltsWritingTaskAdmin>(setId, 'writing', task);
  const [draft, setDraft] = useState<Draft>(emptyDraft(initialSection ?? 1));
  const [snapshot, setSnapshot] = useState('');
  const [jsonText, setJsonText] = useState('');
  const [showJson, setShowJson] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setTask(initialSection ?? 1);
  }, [initialSection]);

  useEffect(() => {
    if (!query.data) return;
    const next = draftFromApi(query.data, task);
    setDraft(next);
    setSnapshot(serializeDraft(next));
    setError(null);
  }, [query.data, task]);

  const dirty = serializeDraft(draft) !== snapshot;
  const exists = Boolean(query.data?.exists);
  const questionCount = draft.questions.length;

  const changeTask = (next: number) => {
    if (next === task) return;
    if (
      dirty &&
      !window.confirm(`Task ${task} 有未保存修改，切换将丢失。确定切换到 Task ${next}？`)
    ) {
      return;
    }
    setTask(next);
    setMessage(null);
    setError(null);
  };

  const patch = (partial: Partial<Draft>) => setDraft((prev) => ({ ...prev, ...partial }));

  const handleChartImage = async (url: string) => {
    if (!url) {
      patch({ chartImageUrl: '', chartPlayUrl: '' });
      return;
    }
    const stable = toStableOssUrl(url);
    let play = url;
    try {
      play = await signOssUrl(stable);
    } catch {
      play = url;
    }
    patch({ chartImageUrl: stable, chartPlayUrl: play });
  };

  const handleSave = async () => {
    setError(null);
    setMessage(null);
    try {
      const data = await save.mutateAsync(toPayload(draft));
      const next = draftFromApi(data, task);
      setDraft(next);
      setSnapshot(serializeDraft(next));
      setMessage(`Task ${task} 已保存（${next.questions.length} 题）`);
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败');
    }
  };

  const importJson = () => {
    setError(null);
    setMessage(null);
    try {
      const parsed = JSON.parse(jsonText);
      const next = draftFromJson(parsed, task, draft);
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

  const loaded = Boolean(query.data && Number(query.data.task) === task);

  return (
    <Stack gap={4}>
      <Stack
        direction="horizontal"
        gap={2}
        style={{ flexWrap: 'wrap' }}
        vAlign="center"
        justify="between"
      >
        <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
          {TASKS.map((t) => (
            <Button
              key={t}
              type="button"
              size="sm"
              variant={t === task ? 'primary' : 'secondary'}
              label={`Task ${t}`}
              onClick={() => changeTask(t)}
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
            label={saving ? '保存中…' : '保存本 Task'}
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
          title={query.error instanceof Error ? query.error.message : '加载写作失败'}
        />
      ) : null}
      {error ? <Banner status="error" title={error} /> : null}
      {message ? <Banner status="success" title={message} /> : null}

      {!loaded ? (
        <Card padding={6}>
          <Thinking variant="page" label="加载写作内容…" />
        </Card>
      ) : null}

      {loaded ? (
        <>
          <Card padding={6}>
            <Stack gap={4}>
              <Text type="large">Task {task} 题目要求</Text>
              <TextArea
                label="题目描述 description"
                value={draft.description}
                onChange={(value) => patch({ description: value })}
                rows={5}
                placeholder={
                  task === 1
                    ? 'The chart below shows ... Summarise the information by selecting and reporting the main features.'
                    : 'Some people think ... Discuss both views and give your own opinion.'
                }
              />
              {task === 1 ? (
                <ImageUploadField
                  label="图表图片 chartImageUrl"
                  value={draft.chartPlayUrl || draft.chartImageUrl}
                  onChange={(url) => void handleChartImage(url)}
                  variant="cover"
                  hint="Task 1 图表（可选），上传到 OSS 后点「保存本 Task」才写入套题"
                />
              ) : null}
              <NumberInput
                label="最低字数 wordCountMin"
                value={draft.wordCountMin}
                onChange={(value) => patch({ wordCountMin: value || 0 })}
              />
              <ExamDurationNote detail="写作考场时长固定 60 分钟。阅读 60 分钟，听力 = 套题正式音频 + 2 分钟。" />
              {task === 1 ? (
                <TextArea
                  label="培训类要点 bulletPoints（一行一条）"
                  value={draft.bulletText}
                  onChange={(value) => patch({ bulletText: value })}
                  rows={4}
                  placeholder={'introduce yourself\nsay why you are writing'}
                />
              ) : null}
            </Stack>
          </Card>

          <Card padding={6}>
            <QuestionListEditor
              title="写作题"
              questions={draft.questions}
              onChange={(questions) => patch({ questions })}
              qTypes={Q_TYPES}
              defaultQType="essay"
              emptyHint="通常每个 Task 一道 essay 题；题干可只写在上方 description。"
              showAnswer={false}
            />
          </Card>

          <Card padding={6}>
            <Stack gap={3}>
              <Stack direction="horizontal" justify="between" vAlign="center">
                <Text type="large">JSON 导入本 Task</Text>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  label={showJson ? '收起' : '展开'}
                  onClick={() => setShowJson((v) => !v)}
                />
              </Stack>
              <Text type="supporting" color="secondary">
                粘贴后只填入表单，必须再点「保存本 Task」才会入库。
              </Text>
              {showJson ? (
                <Stack gap={3}>
                  <TextArea
                    label="Task JSON"
                    value={jsonText}
                    onChange={setJsonText}
                    rows={10}
                    placeholder='{"description":"...","wordCountMin":150,"questions":[...]}'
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

function draftFromApi(data: IeltsWritingTaskAdmin, task: number): Draft {
  const cj = data.contentJson || {};
  const base = emptyDraft(task);
  const stored = data as IeltsWritingTaskAdmin & { bulletPoints?: unknown };
  return {
    description: str(data.description ?? cj.description),
    chartImageUrl: str(data.chartImageUrl ?? cj.chartImageUrl),
    chartPlayUrl: str(data.chartImagePlayUrl ?? cj.chartImagePlayUrl),
    wordCountMin: num(data.wordCountMin ?? cj.wordCountMin, base.wordCountMin),
    durationMinutes: num(data.durationMinutes ?? cj.durationMinutes, base.durationMinutes),
    bulletText: bulletTextOf(stored.bulletPoints ?? cj.bulletPoints),
    questions: (data.questions || []).map((q, i) => normalizeQuestion(q, i, 'essay')),
  };
}

function draftFromJson(parsed: unknown, task: number, current: Draft): Draft {
  if (Array.isArray(parsed)) {
    return {
      ...current,
      questions: parsed.map((q, i) =>
        normalizeQuestion(q as IeltsListeningQuestionAdmin, i, 'essay'),
      ),
    };
  }
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as IeltsWritingTaskAdmin;
    return draftFromApi({ ...obj, task, setId: obj.setId || 0 }, task);
  }
  throw new Error('JSON 需为题目数组或 Task 对象');
}

function toPayload(draft: Draft): Record<string, unknown> {
  return {
    description: draft.description,
    chartImageUrl: draft.chartImageUrl || '',
    wordCountMin: draft.wordCountMin,
    durationMinutes: draft.durationMinutes,
    bulletPoints: draft.bulletText
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean),
    questions: draft.questions.map((q, i) => questionToPayload(q, i)),
  };
}

function serializeDraft(d: Draft): string {
  return JSON.stringify({
    description: d.description,
    chartImageUrl: d.chartImageUrl,
    wordCountMin: d.wordCountMin,
    durationMinutes: d.durationMinutes,
    bulletText: d.bulletText,
    questions: questionSnapshots(d.questions),
  });
}

function bulletTextOf(raw: unknown): string {
  if (!Array.isArray(raw)) return '';
  return raw
    .map((item) => str(item))
    .filter(Boolean)
    .join('\n');
}
