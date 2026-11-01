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
import type { IeltsListeningQuestionAdmin, IeltsReadingPassageAdmin } from '@qhxh/types';
import { useIeltsSkillSection } from '../../features/content/hooks/useIeltsSkillSection';
import { QuestionGroupEditor } from './QuestionGroupEditor';
import { ExamDurationNote } from './examLabels';
import {
  EXAM_OBJECTIVE_TYPES,
  bodyTextToHtml,
  flattenGroups,
  groupsFromQuestions,
  groupsToPayload,
  groupSnapshots,
  normalizeQuestion,
  num,
  questionToPayload,
  reindexGroups,
  resolveBodyText,
  str,
  type DraftQuestionGroup,
} from './questionDraft';

const PASSAGES = [1, 2, 3] as const;

interface DraftPassage {
  title: string;
  bodyText: string;
}

interface Draft {
  title: string;
  bodyText: string;
  durationMinutes: number;
  groups: DraftQuestionGroup[];
  passages: DraftPassage[];
}

const EMPTY_DRAFT: Draft = {
  title: '',
  bodyText: '',
  durationMinutes: 20,
  groups: [],
  passages: [],
};

export function ReadingPassageEditor({
  setId,
  initialSection,
}: {
  setId: number;
  initialSection?: number;
}) {
  const [passage, setPassage] = useState(initialSection ?? 1);
  const { query, save } = useIeltsSkillSection<IeltsReadingPassageAdmin>(setId, 'reading', passage);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [snapshot, setSnapshot] = useState('');
  const [jsonText, setJsonText] = useState('');
  const [showJson, setShowJson] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setPassage(initialSection ?? 1);
  }, [initialSection]);

  useEffect(() => {
    if (!query.data) return;
    const next = draftFromApi(query.data, passage);
    setDraft(next);
    setSnapshot(serializeDraft(next));
    setError(null);
  }, [query.data, passage]);

  const dirty = serializeDraft(draft) !== snapshot;
  const exists = Boolean(query.data?.exists);
  const questionCount = draft.groups.reduce((n, g) => n + g.questions.length, 0);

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
      setMessage(
        `Passage ${passage} 已保存（${next.groups.length} 组 / ${flattenGroups(next.groups).length} 题）`,
      );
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
    return exists
      ? `已入库 · ${draft.groups.length} 组 / ${questionCount} 题`
      : `尚未入库 · ${draft.groups.length} 组 / ${questionCount} 题草稿`;
  }, [query.isLoading, exists, draft.groups.length, questionCount]);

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
              <ExamDurationNote detail="阅读考场时长固定 60 分钟。听力 = 套题正式音频 + 2 分钟，写作 60 分钟。" />
              <NumberInput
                label="本篇起始题号"
                value={groupStart(draft.groups)}
                onChange={(value) => {
                  const start = value && value > 0 ? Math.trunc(value) : 1;
                  patch({ groups: reindexGroups(draft.groups, start) });
                }}
              />
              <TextArea
                label="文章正文"
                value={draft.bodyText}
                onChange={(value) => patch({ bodyText: value })}
                rows={14}
                placeholder={
                  'A\nThe ping of a text message has never sounded so sweet.\n\nB\nKenya’s biggest mobile operator…'
                }
              />
              <Text type="supporting" color="secondary">
                直接写正文即可，空一行分段。段首可写 A / B / C 作为段落号。
              </Text>
            </Stack>
          </Card>

          <Card padding={6}>
            <QuestionGroupEditor
              groups={draft.groups}
              onChange={(groups) => patch({ groups })}
              qTypes={EXAM_OBJECTIVE_TYPES}
              defaultQType="fill"
              startAt={groupStart(draft.groups)}
              emptyHint="还没有题组。按卷面添加一组（如 Q1–Q5），或用下方 JSON 导入。"
            />
          </Card>

          <Card padding={6}>
            <Stack gap={3}>
              <Stack direction="horizontal" justify="between" vAlign="center">
                <Text type="large">额外篇目 passages</Text>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  label="添加一篇"
                  icon={<Plus size={14} />}
                  onClick={() =>
                    patch({ passages: [...draft.passages, { title: '', bodyText: '' }] })
                  }
                />
              </Stack>
              <Text type="supporting">
                学术类用上方正文，额外篇目留空。培训类 Section 1 和 2
                要把每一篇都写进这个列表。列表非空时，考场只数列表里的篇目。
              </Text>
              {draft.passages.map((passageItem, idx) => (
                <Stack key={`passage-extra-${idx}`} gap={2}>
                  <Stack direction="horizontal" justify="between" vAlign="center">
                    <Text type="label">篇目 {idx + 1}</Text>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      isIconOnly
                      label="删除篇目"
                      icon={<Trash2 size={14} />}
                      onClick={() =>
                        patch({ passages: draft.passages.filter((_, i) => i !== idx) })
                      }
                    />
                  </Stack>
                  <TextInput
                    label="篇目标题"
                    value={passageItem.title}
                    onChange={(value) => {
                      const passages = [...draft.passages];
                      passages[idx] = { ...passageItem, title: value };
                      patch({ passages });
                    }}
                  />
                  <TextArea
                    label="篇目正文"
                    value={passageItem.bodyText}
                    onChange={(value) => {
                      const passages = [...draft.passages];
                      passages[idx] = { ...passageItem, bodyText: value };
                      patch({ passages });
                    }}
                    rows={6}
                  />
                </Stack>
              ))}
            </Stack>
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
                    placeholder='{"title":"...","bodyText":"...","questionGroups":[{"title":"Questions 1-4","instruction":"...","qType":"matching","from":1,"to":4}],"questions":[...]}'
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
  const questions = (data.questions || []).map((q, i) => normalizeQuestion(q, i));
  const rawGroups = data.questionGroups ?? cj.questionGroups;
  const stored = data as IeltsReadingPassageAdmin & { passages?: unknown };
  return {
    title: str(data.title ?? cj.title) || `Reading Passage ${passage}`,
    bodyText: resolveBodyText(data.bodyText ?? cj.bodyText, data.bodyHtml ?? cj.bodyHtml),
    durationMinutes: num(data.durationMinutes ?? cj.durationMinutes, 20),
    groups: groupsFromQuestions(questions, rawGroups),
    passages: readPassages(stored.passages ?? cj.passages),
  };
}

function draftFromJson(parsed: unknown, passage: number, current: Draft): Draft {
  if (Array.isArray(parsed)) {
    const questions = parsed.map((q, i) => normalizeQuestion(q as IeltsListeningQuestionAdmin, i));
    return { ...current, groups: groupsFromQuestions(questions, null) };
  }
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as IeltsReadingPassageAdmin & {
      bodyText?: string;
      questionGroups?: unknown;
    };
    return draftFromApi({ ...obj, passage, setId: obj.setId || 0 }, passage);
  }
  throw new Error('JSON 需为题目数组或 Passage 对象');
}

function toPayload(draft: Draft): Record<string, unknown> {
  const groups = draft.groups;
  const questions = flattenGroups(groups);
  return {
    title: draft.title.trim() || undefined,
    bodyText: draft.bodyText,
    bodyHtml: bodyTextToHtml(draft.bodyText),
    durationMinutes: draft.durationMinutes,
    questionGroups: groupsToPayload(groups),
    passages: draft.passages
      .filter((item) => item.title.trim() || item.bodyText.trim())
      .map((item) => ({
        title: item.title.trim(),
        bodyText: item.bodyText,
        bodyHtml: bodyTextToHtml(item.bodyText),
      })),
    questions: questions.map((q, i) => questionToPayload(q, i)),
  };
}

function serializeDraft(d: Draft): string {
  return JSON.stringify({
    title: d.title,
    bodyText: d.bodyText,
    durationMinutes: d.durationMinutes,
    groups: groupSnapshots(d.groups),
    passages: d.passages,
  });
}

function groupStart(groups: DraftQuestionGroup[]): number {
  const orders = groups.flatMap((group) => group.questions.map((q) => q.sortOrder || 0));
  const positive = orders.filter((n) => n > 0);
  return positive.length ? Math.min(...positive) : 1;
}

function readPassages(raw: unknown): DraftPassage[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    if (item && typeof item === 'object') {
      const row = item as Record<string, unknown>;
      return {
        title: str(row.title),
        bodyText: resolveBodyText(row.bodyText, row.bodyHtml),
      };
    }
    return { title: '', bodyText: str(item) };
  });
}
