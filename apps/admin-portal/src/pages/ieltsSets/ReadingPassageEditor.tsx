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
import { Save } from 'lucide-react';
import type { IeltsListeningQuestionAdmin, IeltsReadingPassageAdmin } from '@qhxh/types';
import { useIeltsSkillSection } from '../../features/content/hooks/useIeltsSkillSection';
import { QuestionListEditor } from './QuestionListEditor';
import {
  normalizeQuestion,
  num,
  questionSnapshots,
  questionToPayload,
  str,
  type DraftQuestion,
  type QTypeSpec,
} from './questionDraft';

const PASSAGES = [1, 2, 3] as const;

const Q_TYPES: QTypeSpec[] = [
  { value: 'fill', label: '填空 fill' },
  { value: 'choice', label: '单选 choice' },
  { value: 'matching', label: '匹配 matching' },
  { value: 'multi', label: '多选 multi' },
];

interface Draft {
  title: string;
  bodyHtml: string;
  durationMinutes: number;
  questions: DraftQuestion[];
}

const EMPTY_DRAFT: Draft = {
  title: '',
  bodyHtml: '',
  durationMinutes: 20,
  questions: [],
};

export function ReadingPassageEditor({ setId }: { setId: number }) {
  const [passage, setPassage] = useState(1);
  const { query, save } = useIeltsSkillSection<IeltsReadingPassageAdmin>(setId, 'reading', passage);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [snapshot, setSnapshot] = useState('');
  const [jsonText, setJsonText] = useState('');
  const [showJson, setShowJson] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!query.data) return;
    const next = draftFromApi(query.data, passage);
    setDraft(next);
    setSnapshot(serializeDraft(next));
    setError(null);
  }, [query.data, passage]);

  const dirty = serializeDraft(draft) !== snapshot;
  const exists = Boolean(query.data?.exists);
  const questionCount = draft.questions.length;

  const changePassage = (next: number) => {
    if (next === passage) return;
    if (
      dirty &&
      !window.confirm(`Passage ${passage} 有未保存修改，切换将丢失。确定切换到 Passage ${next}？`)
    ) {
      return;
    }
    setPassage(next);
    setMessage(null);
    setError(null);
  };

  const patch = (partial: Partial<Draft>) => setDraft((prev) => ({ ...prev, ...partial }));

  const handleSave = async () => {
    setError(null);
    setMessage(null);
    try {
      const data = await save.mutateAsync(toPayload(draft));
      const next = draftFromApi(data, passage);
      setDraft(next);
      setSnapshot(serializeDraft(next));
      setMessage(`Passage ${passage} 已保存（${next.questions.length} 题）`);
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败');
    }
  };

  const importJson = () => {
    setError(null);
    setMessage(null);
    try {
      const parsed = JSON.parse(jsonText);
      const next = draftFromJson(parsed, passage, draft);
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

  const loaded = Boolean(query.data && Number(query.data.passage) === passage);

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
          {PASSAGES.map((p) => (
            <Button
              key={p}
              type="button"
              size="sm"
              variant={p === passage ? 'primary' : 'secondary'}
              label={`Passage ${p}`}
              onClick={() => changePassage(p)}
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
            label={saving ? '保存中…' : '保存本 Passage'}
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
          title={query.error instanceof Error ? query.error.message : '加载阅读失败'}
        />
      ) : null}
      {error ? <Banner status="error" title={error} /> : null}
      {message ? <Banner status="success" title={message} /> : null}

      {!loaded ? (
        <Card padding={6}>
          <Thinking variant="page" label="加载阅读内容…" />
        </Card>
      ) : null}

      {loaded ? (
        <>
          <Card padding={6}>
            <Stack gap={4}>
              <Text type="large">Passage {passage} 文章</Text>
              <TextInput
                label="标题"
                value={draft.title}
                onChange={(value) => patch({ title: value })}
                placeholder={`Reading Passage ${passage}`}
              />
              <NumberInput
                label="建议用时（分钟）"
                value={draft.durationMinutes}
                onChange={(value) => patch({ durationMinutes: value || 0 })}
              />
              <TextArea
                label="文章正文 HTML（bodyHtml）"
                value={draft.bodyHtml}
                onChange={(value) => patch({ bodyHtml: value })}
                rows={12}
                placeholder="<p>文章段落…</p>"
              />
            </Stack>
          </Card>

          <Card padding={6}>
            <QuestionListEditor
              questions={draft.questions}
              onChange={(questions) => patch({ questions })}
              qTypes={Q_TYPES}
              defaultQType="fill"
              emptyHint="还没有题目。可手动添加，或用下方 JSON 导入。"
            />
          </Card>

          <Card padding={6}>
            <Stack gap={3}>
              <Stack direction="horizontal" justify="between" vAlign="center">
                <Text type="large">JSON 导入本 Passage</Text>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  label={showJson ? '收起' : '展开'}
                  onClick={() => setShowJson((v) => !v)}
                />
              </Stack>
              <Text type="supporting" color="secondary">
                粘贴后只填入表单，必须再点「保存本 Passage」才会入库。
              </Text>
              {showJson ? (
                <Stack gap={3}>
                  <TextArea
                    label="Passage JSON"
                    value={jsonText}
                    onChange={setJsonText}
                    rows={10}
                    placeholder='{"title":"...","bodyHtml":"...","questions":[...]}'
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

function draftFromApi(data: IeltsReadingPassageAdmin, passage: number): Draft {
  const cj = data.contentJson || {};
  return {
    title: str(data.title ?? cj.title) || `Reading Passage ${passage}`,
    bodyHtml: str(data.bodyHtml ?? cj.bodyHtml),
    durationMinutes: num(data.durationMinutes ?? cj.durationMinutes, 20),
    questions: (data.questions || []).map((q, i) => normalizeQuestion(q, i)),
  };
}

function draftFromJson(parsed: unknown, passage: number, current: Draft): Draft {
  if (Array.isArray(parsed)) {
    return {
      ...current,
      questions: parsed.map((q, i) => normalizeQuestion(q as IeltsListeningQuestionAdmin, i)),
    };
  }
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as IeltsReadingPassageAdmin;
    return draftFromApi({ ...obj, passage, setId: obj.setId || 0 }, passage);
  }
  throw new Error('JSON 需为题目数组或 Passage 对象');
}

function toPayload(draft: Draft): Record<string, unknown> {
  return {
    title: draft.title.trim() || undefined,
    bodyHtml: draft.bodyHtml,
    durationMinutes: draft.durationMinutes,
    questions: draft.questions.map((q, i) => questionToPayload(q, i)),
  };
}

function serializeDraft(d: Draft): string {
  return JSON.stringify({
    title: d.title,
    bodyHtml: d.bodyHtml,
    durationMinutes: d.durationMinutes,
    questions: questionSnapshots(d.questions),
  });
}
