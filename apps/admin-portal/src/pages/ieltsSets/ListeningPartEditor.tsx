import { useEffect, useMemo, useState } from 'react';
import {
  Banner,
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
import { ChevronDown, ChevronUp, Plus, Save, Trash2 } from 'lucide-react';
import type {
  IeltsListeningAdminOption,
  IeltsListeningPartAdmin,
  IeltsListeningQuestionAdmin,
} from '@qhxh/types';
import { FileUploadField } from '../../features/content/components/FileUploadField';
import { ImageUploadField } from '../../features/content/components/ImageUploadField';
import { useIeltsListeningPart } from '../../features/content/hooks/useIeltsListeningPart';
import { signOssUrl, toStableOssUrl } from '../../features/content/api/ossUpload';
import { ExamQuestionFieldInputs } from './ExamQuestionFields';
import { ExamDurationNote } from './examLabels';
import {
  EXAM_OBJECTIVE_TYPES,
  blankExamFields,
  examFieldsPayload,
  flag,
  hasOptions,
  intText,
  newLocalId,
  optionalInt,
  optionsForType,
  readExamFields,
} from './questionDraft';

const PARTS = [1, 2, 3, 4] as const;
const LAYOUTS = ['questions', 'form', 'notes', 'matching'] as const;
const AUDIO_ACCEPT = 'audio/*,.mp3,.wav,.m4a,.aac,.ogg';

const LAYOUT_LABEL: Record<string, string> = {
  questions: '题目列表 questions',
  form: '表格填空 form',
  notes: '笔记填空 notes',
  matching: '匹配 matching',
};

type DraftOption = IeltsListeningAdminOption;

interface DraftQuestion {
  localId: string;
  qType: string;
  stem: string;
  options: DraftOption[];
  answerText: string;
  score: number;
  sortOrder: number;
  explanation: string;
  example: boolean;
  locator: string;
  maxSelectText: string;
  mapMode: string;
  examinerAudioKey: string;
  maxSecondsText: string;
}

interface ListeningGroupDraft {
  localId: string;
  title: string;
  instruction: string;
  qType: string;
  fromText: string;
  toText: string;
  maxWordsText: string;
  wordLimitLabel: string;
  optionUseOnce: boolean;
  help: string;
  options: DraftOption[];
}

interface Draft {
  title: string;
  audioUrl: string;
  audioPlayUrl: string;
  audioUrlFallback: string;
  audioFallbackPlayUrl: string;
  durationSeconds: number;
  transferMinutes: number;
  audioOffset: number;
  layout: string;
  instruction: string;
  bodyHtml: string;
  optionBank: DraftOption[];
  images: string[];
  imagePlayUrls: string[];
  questions: DraftQuestion[];
  groups: ListeningGroupDraft[];
}

const EMPTY_DRAFT: Draft = {
  title: '',
  audioUrl: '',
  audioPlayUrl: '',
  audioUrlFallback: '',
  audioFallbackPlayUrl: '',
  durationSeconds: 1800,
  transferMinutes: 10,
  audioOffset: 0,
  layout: 'questions',
  instruction: '',
  bodyHtml: '',
  optionBank: [],
  images: [],
  imagePlayUrls: [],
  questions: [],
  groups: [],
};

export function ListeningPartEditor({
  setId,
  initialSection,
}: {
  setId: number;
  initialSection?: number;
}) {
  const [part, setPart] = useState(initialSection ?? 1);
  const { query, save, applyAudio } = useIeltsListeningPart(setId, part);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [snapshot, setSnapshot] = useState('');
  const [jsonText, setJsonText] = useState('');
  const [showJson, setShowJson] = useState(false);
  const [showFallback, setShowFallback] = useState(false);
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
    setShowFallback(Boolean(next.audioUrlFallback));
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

  const handleAudio = async (url: string, kind: 'main' | 'fallback') => {
    const stable = url ? toStableOssUrl(url) : '';
    let play = '';
    if (stable) {
      try {
        play = await signOssUrl(stable);
      } catch {
        play = url;
      }
    }
    if (kind === 'main') {
      patch({ audioUrl: stable, audioPlayUrl: play });
    } else {
      patch({ audioUrlFallback: stable, audioFallbackPlayUrl: play });
    }
  };

  const handleSave = async () => {
    setError(null);
    setMessage(null);
    try {
      const data = await save.mutateAsync(toPayload(draft));
      const next = draftFromApi(data, part);
      setDraft(next);
      setSnapshot(serializeDraft(next));
      setMessage(`Part ${part} 已保存（${next.questions.length} 题）`);
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败');
    }
  };

  const handleApplyAudio = async () => {
    if (!draft.audioUrl) {
      setError('请先上传或填写本 Part 音频');
      return;
    }
    if (
      !window.confirm(
        '将把当前音频地址写入 Part 1–4（不改题目）。尚未保存的其它字段不会提交。确定？',
      )
    ) {
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await applyAudio.mutateAsync({
        audioUrl: draft.audioUrl,
        audioUrlFallback: draft.audioUrlFallback,
      });
      setMessage('音频已写入全部 Part');
    } catch (e) {
      setError(e instanceof Error ? e.message : '写入全部 Part 失败');
    }
  };

  const generateFills = () => {
    const nums = blanksFromHtml(draft.bodyHtml);
    if (!nums.length) {
      setError('卷面 HTML 中没有 {{n}} 空，无法生成填空题');
      return;
    }
    const have = new Set(draft.questions.map((q) => q.sortOrder));
    const added: DraftQuestion[] = [];
    for (const n of nums) {
      if (have.has(n)) continue;
      added.push(emptyQuestion(n, 'fill'));
    }
    if (!added.length) {
      setMessage('所有 {{n}} 已有对应题目');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      questions: [...prev.questions, ...added].sort((a, b) => a.sortOrder - b.sortOrder),
    }));
    setMessage(`已根据卷面补了 ${added.length} 道填空题，请填写答案后保存`);
    setError(null);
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

  const addQuestion = (qType = 'fill') => {
    const sortOrder = nextSortOrder(draft.questions, part);
    const q = emptyQuestion(sortOrder, qType);
    setDraft((prev) => ({ ...prev, questions: [...prev.questions, q] }));
  };

  const updateQuestion = (localId: string, partial: Partial<DraftQuestion>) => {
    setDraft((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => (q.localId === localId ? { ...q, ...partial } : q)),
    }));
  };

  const removeQuestion = (localId: string) => {
    setDraft((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.localId !== localId),
    }));
  };

  const moveQuestion = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= draft.questions.length) return;
    setDraft((prev) => {
      const next = [...prev.questions];
      const tmp = next[index];
      next[index] = next[target];
      next[target] = tmp;
      return { ...prev, questions: next };
    });
  };

  const saving = save.isPending || applyAudio.isPending;
  const headerNote = useMemo(() => {
    if (query.isLoading) return '加载中…';
    return exists ? `已入库 · ${questionCount} 题` : `尚未入库 · ${questionCount} 题草稿`;
  }, [query.isLoading, exists, questionCount]);

  const loaded = Boolean(query.data && Number(query.data.part) === part);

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
            isLoading={saving && save.isPending}
            onClick={() => void handleSave()}
          />
        </Stack>
      </Stack>

      {query.isError ? (
        <Banner
          status="error"
          title={query.error instanceof Error ? query.error.message : '加载听力失败'}
        />
      ) : null}
      {error ? <Banner status="error" title={error} /> : null}
      {message ? <Banner status="success" title={message} /> : null}

      {!loaded ? (
        <Card padding={6}>
          <Thinking variant="page" label="加载听力内容…" />
        </Card>
      ) : null}

      {loaded ? (
        <>
          <Card padding={6}>
            <Stack gap={4}>
              <Text type="large">Part {part} 音频与卷面</Text>
              <TextInput
                label="标题"
                value={draft.title}
                onChange={(value) => patch({ title: value })}
                placeholder={`Listening Part ${part}`}
              />
              <FileUploadField
                label="听力音频"
                value={draft.audioUrl}
                onChange={(url) => void handleAudio(url, 'main')}
                accept={AUDIO_ACCEPT}
                hint="mp3 / wav / m4a，上传到 OSS 后点「保存本 Part」才写入套题"
              />
              {draft.audioPlayUrl ? (
                // eslint-disable-next-line jsx-a11y/media-has-caption -- 听力题干预览，无字幕轨
                <audio
                  controls
                  src={draft.audioPlayUrl}
                  preload="metadata"
                  style={{ width: '100%' }}
                >
                  浏览器不支持音频预览
                </audio>
              ) : null}
              <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  label={applyAudio.isPending ? '写入中…' : '音频应用到全部 Part'}
                  isDisabled={saving || !draft.audioUrl}
                  isLoading={applyAudio.isPending}
                  onClick={() => void handleApplyAudio()}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  label={showFallback ? '收起备用音频' : '备用音频（可选）'}
                  onClick={() => setShowFallback((v) => !v)}
                />
              </Stack>
              {showFallback ? (
                <Stack gap={3}>
                  <FileUploadField
                    label="备用音频 audioUrlFallback"
                    value={draft.audioUrlFallback}
                    onChange={(url) => void handleAudio(url, 'fallback')}
                    accept={AUDIO_ACCEPT}
                    hint="主音频无法播放时用户端回退"
                  />
                  {draft.audioFallbackPlayUrl ? (
                    // eslint-disable-next-line jsx-a11y/media-has-caption -- 备用音频预览，无字幕轨
                    <audio
                      controls
                      src={draft.audioFallbackPlayUrl}
                      preload="none"
                      style={{ width: '100%' }}
                    />
                  ) : null}
                </Stack>
              ) : null}

              <Grid columns={3} gap={4}>
                <NumberInput
                  label="时长（秒）"
                  value={draft.durationSeconds}
                  onChange={(value) => patch({ durationSeconds: value || 0 })}
                />
                <NumberInput
                  label="誊写时间（分钟）"
                  value={draft.transferMinutes}
                  onChange={(value) => patch({ transferMinutes: value || 0 })}
                />
                <NumberInput
                  label="音频起点 offset（秒）"
                  value={draft.audioOffset}
                  onChange={(value) => patch({ audioOffset: value || 0 })}
                />
              </Grid>
              <ExamDurationNote detail="考场不使用本 Part 的时长或誊写分钟。听力考场时长 = 套题正式音频 + 2 分钟。阅读 60 分钟，写作 60 分钟。" />
              <Selector
                label="卷面布局 layout"
                options={LAYOUTS.map((v) => ({ value: v, label: LAYOUT_LABEL[v] }))}
                value={draft.layout}
                onChange={(value) => patch({ layout: String(value || 'questions') })}
              />
              <Text type="supporting" color="secondary">
                form / notes 用下方 HTML，空用 {'{{n}}'} 表示。
              </Text>
              <TextArea
                label="作答说明 instruction"
                value={draft.instruction}
                onChange={(value) => patch({ instruction: value })}
                rows={3}
                placeholder="Complete the form below. Write NO MORE THAN THREE WORDS..."
              />
              <TextArea
                label="卷面 HTML（bodyHtml）"
                value={draft.bodyHtml}
                onChange={(value) => patch({ bodyHtml: value })}
                rows={8}
                placeholder={'表格或笔记 HTML，空位写成 {{1}} {{2}}'}
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                label="从 {{n}} 生成填空题"
                onClick={generateFills}
              />
            </Stack>
          </Card>

          <Card padding={6}>
            <Stack gap={4}>
              <Stack direction="horizontal" justify="between" vAlign="center">
                <Text type="large">匹配选项池 optionBank</Text>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  label="添加选项"
                  icon={<Plus size={14} />}
                  onClick={() =>
                    patch({
                      optionBank: [
                        ...draft.optionBank,
                        { key: nextOptionKey(draft.optionBank), label: '' },
                      ],
                    })
                  }
                />
              </Stack>
              <Text type="supporting" color="secondary">
                匹配题共用这一组选项。选择题的选项写在每道题里。
              </Text>
              {draft.optionBank.length === 0 ? (
                <Text type="supporting" color="secondary">
                  无选项池
                </Text>
              ) : (
                <Stack gap={3}>
                  {draft.optionBank.map((opt, idx) => (
                    <Stack key={`${opt.key}-${idx}`} direction="horizontal" gap={3} vAlign="end">
                      <TextInput
                        label="Key"
                        value={opt.key}
                        onChange={(value) => {
                          const next = [...draft.optionBank];
                          next[idx] = { ...opt, key: value };
                          patch({ optionBank: next });
                        }}
                        style={{ width: 88 }}
                      />
                      <TextInput
                        label="文案"
                        value={opt.label}
                        onChange={(value) => {
                          const next = [...draft.optionBank];
                          next[idx] = { ...opt, label: value };
                          patch({ optionBank: next });
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        isIconOnly
                        label="删除选项"
                        icon={<Trash2 size={14} />}
                        onClick={() =>
                          patch({ optionBank: draft.optionBank.filter((_, i) => i !== idx) })
                        }
                      />
                    </Stack>
                  ))}
                </Stack>
              )}
            </Stack>
          </Card>

          <Card padding={6}>
            <Stack gap={4}>
              <Stack direction="horizontal" justify="between" vAlign="center">
                <Text type="large">配图（地图等）</Text>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  label="添加配图"
                  icon={<Plus size={14} />}
                  onClick={() =>
                    patch({
                      images: [...draft.images, ''],
                      imagePlayUrls: [...draft.imagePlayUrls, ''],
                    })
                  }
                />
              </Stack>
              {draft.images.length === 0 ? (
                <Text type="supporting" color="secondary">
                  无配图
                </Text>
              ) : (
                <Grid columns={2} gap={4}>
                  {draft.images.map((url, idx) => (
                    <ImageUploadField
                      key={`img-${idx}`}
                      label={`配图 ${idx + 1}`}
                      value={draft.imagePlayUrls[idx] || url}
                      variant="cover"
                      onChange={(next) => void handleImageChange(idx, next, setDraft)}
                    />
                  ))}
                </Grid>
              )}
            </Stack>
          </Card>

          <Card padding={6}>
            <Stack gap={4}>
              <Stack direction="horizontal" justify="between" vAlign="center">
                <Text type="large">题目（{questionCount}）</Text>
                <Stack direction="horizontal" gap={2}>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    label="加填空"
                    icon={<Plus size={14} />}
                    onClick={() => addQuestion('fill')}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    label="加选择"
                    icon={<Plus size={14} />}
                    onClick={() => addQuestion('choice')}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    label="加匹配"
                    icon={<Plus size={14} />}
                    onClick={() => addQuestion('matching')}
                  />
                </Stack>
              </Stack>

              {draft.questions.length === 0 ? (
                <Text type="supporting" color="secondary">
                  还没有题目。可手动添加，或从卷面 {'{{n}}'} 生成填空。
                </Text>
              ) : (
                <Stack gap={4}>
                  {draft.questions.map((q, idx) => (
                    <Card key={q.localId} padding={4}>
                      <Stack gap={3}>
                        <Stack direction="horizontal" justify="between" vAlign="center">
                          <Text type="label">
                            第 {idx + 1} 题 · 题号 {q.sortOrder}
                          </Text>
                          <Stack direction="horizontal" gap={1}>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              isIconOnly
                              label="上移"
                              icon={<ChevronUp size={14} />}
                              isDisabled={idx === 0}
                              onClick={() => moveQuestion(idx, -1)}
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              isIconOnly
                              label="下移"
                              icon={<ChevronDown size={14} />}
                              isDisabled={idx === draft.questions.length - 1}
                              onClick={() => moveQuestion(idx, 1)}
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              isIconOnly
                              label="删除"
                              icon={<Trash2 size={14} />}
                              onClick={() => removeQuestion(q.localId)}
                            />
                          </Stack>
                        </Stack>
                        <Grid columns={3} gap={3}>
                          <NumberInput
                            label="题号 sortOrder"
                            value={q.sortOrder}
                            onChange={(value) =>
                              updateQuestion(q.localId, { sortOrder: value || 0 })
                            }
                          />
                          <Selector
                            label="题型"
                            options={EXAM_OBJECTIVE_TYPES.map((item) => ({
                              value: item.value,
                              label: item.label,
                            }))}
                            value={q.qType}
                            onChange={(value) => {
                              const qType = String(value || 'fill');
                              updateQuestion(q.localId, {
                                qType,
                                options:
                                  qType === 'matching'
                                    ? q.options
                                    : optionsForType(qType, q.options),
                              });
                            }}
                          />
                          <NumberInput
                            label="分值"
                            value={q.score}
                            onChange={(value) => updateQuestion(q.localId, { score: value || 1 })}
                          />
                        </Grid>
                        <TextInput
                          label="题干"
                          value={q.stem}
                          onChange={(value) => updateQuestion(q.localId, { stem: value })}
                        />
                        {hasOptions(q.qType) && q.qType !== 'matching' ? (
                          <Stack gap={2}>
                            <Text type="label">选项</Text>
                            {q.options.map((opt, oi) => (
                              <Stack
                                key={`${q.localId}-opt-${oi}`}
                                direction="horizontal"
                                gap={2}
                                vAlign="end"
                              >
                                <TextInput
                                  label="Key"
                                  value={opt.key}
                                  onChange={(value) => {
                                    const options = [...q.options];
                                    options[oi] = { ...opt, key: value };
                                    updateQuestion(q.localId, { options });
                                  }}
                                  style={{ width: 72 }}
                                />
                                <TextInput
                                  label="文案"
                                  value={opt.label}
                                  onChange={(value) => {
                                    const options = [...q.options];
                                    options[oi] = { ...opt, label: value };
                                    updateQuestion(q.localId, { options });
                                  }}
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  isIconOnly
                                  label="删除选项"
                                  icon={<Trash2 size={14} />}
                                  onClick={() =>
                                    updateQuestion(q.localId, {
                                      options: q.options.filter((_, i) => i !== oi),
                                    })
                                  }
                                />
                              </Stack>
                            ))}
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              label="添加选项"
                              icon={<Plus size={14} />}
                              onClick={() =>
                                updateQuestion(q.localId, {
                                  options: [
                                    ...q.options,
                                    { key: nextOptionKey(q.options), label: '' },
                                  ],
                                })
                              }
                            />
                          </Stack>
                        ) : null}
                        <TextInput
                          label="答案（多个用 / 分隔）"
                          value={q.answerText}
                          onChange={(value) => updateQuestion(q.localId, { answerText: value })}
                          placeholder={q.qType === 'fill' ? 'Walkley / Walkly' : 'C'}
                        />
                        <TextInput
                          label="解析（可选）"
                          value={q.explanation}
                          onChange={(value) => updateQuestion(q.localId, { explanation: value })}
                        />
                        <ExamQuestionFieldInputs
                          mode="objective"
                          value={q}
                          onChange={(partial) => updateQuestion(q.localId, partial)}
                        />
                      </Stack>
                    </Card>
                  ))}
                </Stack>
              )}
            </Stack>
          </Card>

          <Card padding={6}>
            <ListeningGroupEditor groups={draft.groups} onChange={(groups) => patch({ groups })} />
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
                    placeholder='{"title":"...","audioUrl":"...","questions":[...]}'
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

async function handleImageChange(
  idx: number,
  next: string,
  setDraft: (fn: (prev: Draft) => Draft) => void,
) {
  if (!next) {
    setDraft((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
      imagePlayUrls: prev.imagePlayUrls.filter((_, i) => i !== idx),
    }));
    return;
  }
  const stable = toStableOssUrl(next);
  let play = next;
  try {
    play = await signOssUrl(stable);
  } catch {
    play = next;
  }
  setDraft((prev) => {
    const images = [...prev.images];
    const plays = [...prev.imagePlayUrls];
    images[idx] = stable;
    plays[idx] = play;
    return { ...prev, images, imagePlayUrls: plays };
  });
}

function draftFromApi(data: IeltsListeningPartAdmin, part: number): Draft {
  const cj = data.contentJson || {};
  const images = asStringArray(data.images ?? cj.images);
  const imagePlayUrls = asStringArray(data.imagePlayUrls);
  const fallback = str(data.audioUrlFallback ?? cj.audioUrlFallback);
  return {
    title: str(data.title) || `Listening Part ${part}`,
    audioUrl: str(data.audioUrl),
    audioPlayUrl: str(data.audioPlayUrl),
    audioUrlFallback: fallback,
    audioFallbackPlayUrl: str(data.audioFallbackPlayUrl),
    durationSeconds: num(data.durationSeconds ?? cj.durationSeconds, 1800),
    transferMinutes: num(data.transferMinutes ?? cj.transferMinutes, 10),
    audioOffset: num(data.audioOffset ?? cj.audioOffset, 0),
    layout: str(data.layout ?? cj.layout) || 'questions',
    instruction: str(data.instruction ?? cj.instruction),
    bodyHtml: str(data.bodyHtml ?? cj.bodyHtml),
    optionBank: asOptions(data.optionBank ?? cj.optionBank),
    images,
    imagePlayUrls: imagePlayUrls.length === images.length ? imagePlayUrls : images,
    questions: (data.questions || []).map((q, i) => normalizeQuestion(q, i)),
    groups: listeningGroupsFrom(
      (data as IeltsListeningPartAdmin & { questionGroups?: unknown }).questionGroups ??
        cj.questionGroups,
      asOptions(data.optionBank ?? cj.optionBank),
    ),
  };
}

function draftFromJson(parsed: unknown, part: number, current: Draft): Draft {
  if (Array.isArray(parsed)) {
    return {
      ...current,
      questions: parsed.map((q, i) => normalizeQuestion(q as IeltsListeningQuestionAdmin, i)),
    };
  }
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as IeltsListeningPartAdmin & { contentJson?: Record<string, unknown> };
    const base = draftFromApi({ ...obj, part, setId: obj.setId || 0 }, part);
    return {
      ...current,
      ...base,
      audioUrl: base.audioUrl || current.audioUrl,
      audioPlayUrl: base.audioPlayUrl || current.audioPlayUrl,
    };
  }
  throw new Error('JSON 需为题目数组或 Part 对象');
}

function toPayload(draft: Draft): Record<string, unknown> {
  return {
    title: draft.title.trim() || undefined,
    audioUrl: draft.audioUrl || '',
    audioUrlFallback: draft.audioUrlFallback || '',
    durationSeconds: draft.durationSeconds,
    transferMinutes: draft.transferMinutes,
    audioOffset: draft.audioOffset,
    layout: draft.layout || 'questions',
    instruction: draft.instruction,
    bodyHtml: draft.bodyHtml,
    optionBank: draft.optionBank.filter((o) => o.key.trim() || o.label.trim()),
    images: draft.images.filter(Boolean),
    questionGroups: groupsPayload(draft.groups),
    questions: draft.questions.map((q, i) => ({
      qType: q.qType || 'fill',
      stem: q.stem.trim() || `Question ${q.sortOrder || i + 1}`,
      options:
        q.qType === 'matching'
          ? []
          : hasOptions(q.qType)
            ? q.options.filter((o) => o.key.trim() || o.label.trim())
            : [],
      answer: toAnswerArray(q.answerText),
      score: q.score || 1,
      sortOrder: q.sortOrder || i + 1,
      explanation: q.explanation.trim() || null,
      ...examFieldsPayload(q),
    })),
  };
}

function normalizeQuestion(raw: IeltsListeningQuestionAdmin, index: number): DraftQuestion {
  const qType = normalizeQType(raw.qType || raw.type);
  const options = asOptions(raw.options ?? raw.optionsJson);
  return {
    localId:
      raw.id != null
        ? `q-${raw.id}`
        : `tmp-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    qType,
    stem: str(raw.stem ?? raw.text) || `Question ${raw.sortOrder ?? index + 1}`,
    options: options.length
      ? options
      : qType === 'choice' || qType === 'multi'
        ? defaultChoiceOptions()
        : [],
    answerText: answerToText(raw.answer ?? raw.answerJson),
    score: num(raw.score, 1),
    sortOrder: num(raw.sortOrder, index + 1),
    explanation: str(raw.explanation),
    ...readExamFields(raw),
  };
}

function emptyQuestion(sortOrder: number, qType: string): DraftQuestion {
  return {
    localId: `tmp-${Date.now()}-${sortOrder}-${Math.random().toString(36).slice(2, 7)}`,
    qType,
    stem: '',
    options: qType === 'choice' || qType === 'multi' ? defaultChoiceOptions() : [],
    answerText: '',
    score: 1,
    sortOrder,
    explanation: '',
    ...blankExamFields(),
  };
}

function defaultChoiceOptions(): DraftOption[] {
  return [
    { key: 'A', label: '' },
    { key: 'B', label: '' },
    { key: 'C', label: '' },
  ];
}

function nextSortOrder(questions: DraftQuestion[], part: number) {
  if (!questions.length) return (part - 1) * 10 + 1;
  return Math.max(...questions.map((q) => q.sortOrder || 0)) + 1;
}

function nextOptionKey(options: DraftOption[]) {
  const used = new Set(options.map((o) => o.key));
  for (let i = 0; i < 26; i += 1) {
    const key = String.fromCharCode(65 + i);
    if (!used.has(key)) return key;
  }
  return String(options.length + 1);
}

function blanksFromHtml(html: string): number[] {
  if (!html) return [];
  const nums = [...html.matchAll(/\{\{(\d+)\}\}/g)].map((m) => Number(m[1]));
  return [...new Set(nums.filter((n) => Number.isFinite(n)))].sort((a, b) => a - b);
}

function serializeDraft(d: Draft): string {
  return JSON.stringify({
    title: d.title,
    audioUrl: d.audioUrl,
    audioUrlFallback: d.audioUrlFallback,
    durationSeconds: d.durationSeconds,
    transferMinutes: d.transferMinutes,
    audioOffset: d.audioOffset,
    layout: d.layout,
    instruction: d.instruction,
    bodyHtml: d.bodyHtml,
    optionBank: d.optionBank,
    images: d.images,
    questions: d.questions.map((q) => ({
      qType: q.qType,
      stem: q.stem,
      options: q.options,
      answerText: q.answerText,
      score: q.score,
      sortOrder: q.sortOrder,
      explanation: q.explanation,
      example: q.example,
      locator: q.locator,
      maxSelectText: q.maxSelectText,
      mapMode: q.mapMode,
      examinerAudioKey: q.examinerAudioKey,
      maxSecondsText: q.maxSecondsText,
    })),
    groups: d.groups,
  });
}

function normalizeQType(raw?: string) {
  const t = String(raw || 'fill').toLowerCase();
  if (t === 'single' || t === 'single_choice' || t === 'choice') return 'choice';
  if (t === 'multiple' || t === 'multiple_choice' || t === 'multi') return 'multi';
  if (t === 'match' || t === 'matching') return 'matching';
  if (t === 'fill_blank' || t === 'blank' || t === 'fill') return 'fill';
  return t || 'fill';
}

function asOptions(raw: unknown): DraftOption[] {
  if (!raw) return [];
  let list: unknown = raw;
  if (typeof raw === 'string') {
    const t = raw.trim();
    if (!t) return [];
    try {
      list = JSON.parse(t);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list.map((item, i) => {
    if (item && typeof item === 'object') {
      const o = item as Record<string, unknown>;
      return {
        key: str(o.key) || String.fromCharCode(65 + i),
        label: str(o.label ?? o.text),
      };
    }
    return { key: String.fromCharCode(65 + i), label: String(item ?? '') };
  });
}

function asStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((x) => String(x ?? '').trim()).filter(Boolean);
}

function answerToText(raw: unknown): string {
  if (raw == null) return '';
  if (Array.isArray(raw))
    return raw
      .map((x) => String(x ?? '').trim())
      .filter(Boolean)
      .join(' / ');
  if (typeof raw === 'string') {
    const t = raw.trim();
    if (!t) return '';
    if (t.startsWith('[')) {
      try {
        const parsed = JSON.parse(t);
        if (Array.isArray(parsed)) {
          return parsed
            .map((x) => String(x ?? '').trim())
            .filter(Boolean)
            .join(' / ');
        }
      } catch {
        return t;
      }
    }
    return t.replace(/^"+|"+$/g, '');
  }
  return String(raw);
}

function toAnswerArray(text: string): string[] {
  return text
    .split(/[/|，,;；\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function str(v: unknown): string {
  if (v == null) return '';
  const s = String(v);
  return s === 'null' || s === 'undefined' ? '' : s;
}

function num(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function emptyListeningGroup(): ListeningGroupDraft {
  return {
    localId: newLocalId('g'),
    title: '',
    instruction: '',
    qType: 'fill',
    fromText: '',
    toText: '',
    maxWordsText: '',
    wordLimitLabel: '',
    optionUseOnce: false,
    help: '',
    options: [],
  };
}

function listeningGroupsFrom(raw: unknown, optionBank: DraftOption[]): ListeningGroupDraft[] {
  const list = Array.isArray(raw) ? raw : [];
  return list
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((row) => {
      const qType = str(row.qType) || 'fill';
      const stored = asOptions(row.options);
      const options = stored.length
        ? stored
        : qType === 'matching'
          ? optionBank.map((option) => ({ ...option }))
          : optionsForType(qType, []);
      return {
        localId: newLocalId('g'),
        title: str(row.title),
        instruction: str(row.instruction),
        qType,
        fromText: intText(row.from),
        toText: intText(row.to),
        maxWordsText: intText(row.maxWords),
        wordLimitLabel: str(row.wordLimitLabel),
        optionUseOnce: flag(row.optionUseOnce),
        help: str(row.help),
        options,
      };
    });
}

function groupsPayload(groups: ListeningGroupDraft[]) {
  return groups.map((group, index) => {
    const from = optionalInt(group.fromText);
    const to = optionalInt(group.toText);
    if (from == null || to == null) {
      throw new Error(`题组 ${index + 1} 需要填写 from 和 to`);
    }
    const maxWords = optionalInt(group.maxWordsText);
    return {
      title: group.title.trim() || undefined,
      instruction: group.instruction.trim() || undefined,
      qType: group.qType || 'fill',
      from,
      to,
      options:
        group.qType === 'matching' || hasOptions(group.qType)
          ? group.options.filter((option) => option.key.trim() || option.label.trim())
          : [],
      ...(maxWords == null ? {} : { maxWords }),
      ...(group.wordLimitLabel.trim() ? { wordLimitLabel: group.wordLimitLabel.trim() } : {}),
      optionUseOnce: group.optionUseOnce,
      ...(group.help.trim() ? { help: group.help.trim() } : {}),
    };
  });
}

function ListeningGroupEditor({
  groups,
  onChange,
}: {
  groups: ListeningGroupDraft[];
  onChange: (next: ListeningGroupDraft[]) => void;
}) {
  const update = (localId: string, partial: Partial<ListeningGroupDraft>) => {
    onChange(groups.map((group) => (group.localId === localId ? { ...group, ...partial } : group)));
  };

  return (
    <Stack gap={4}>
      <Stack direction="horizontal" justify="between" vAlign="center">
        <Text type="large">题组（{groups.length}）</Text>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          label="添加题组"
          icon={<Plus size={14} />}
          onClick={() => onChange([...groups, emptyListeningGroup()])}
        />
      </Stack>
      <Text type="supporting">
        考场按题组 from–to 分配题号，不使用题目 sortOrder。填空组需要 maxWords 和
        wordLimitLabel。匹配题选项写在题组里。
      </Text>
      {groups.length === 0 ? (
        <Text type="supporting">还没有题组。每道计分题都要落在一个题组里。</Text>
      ) : (
        groups.map((group, index) => (
          <Card key={group.localId} padding={4}>
            <Stack gap={3}>
              <Stack direction="horizontal" justify="between" vAlign="center">
                <Text type="label">题组 {index + 1}</Text>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  isIconOnly
                  label="删除题组"
                  icon={<Trash2 size={14} />}
                  onClick={() => onChange(groups.filter((item) => item.localId !== group.localId))}
                />
              </Stack>
              <Grid columns={3} gap={3}>
                <TextInput
                  label="from"
                  value={group.fromText}
                  onChange={(value) => update(group.localId, { fromText: value })}
                />
                <TextInput
                  label="to"
                  value={group.toText}
                  onChange={(value) => update(group.localId, { toText: value })}
                />
                <Selector
                  label="题型"
                  options={EXAM_OBJECTIVE_TYPES.map((item) => ({
                    value: item.value,
                    label: item.label,
                  }))}
                  value={group.qType}
                  onChange={(value) => {
                    const qType = String(value || 'fill');
                    update(group.localId, {
                      qType,
                      options:
                        qType === 'matching' ? group.options : optionsForType(qType, group.options),
                    });
                  }}
                />
              </Grid>
              <TextInput
                label="题组标题"
                value={group.title}
                onChange={(value) => update(group.localId, { title: value })}
              />
              <TextArea
                label="作答说明"
                value={group.instruction}
                onChange={(value) => update(group.localId, { instruction: value })}
                rows={2}
              />
              <Grid columns={2} gap={3}>
                <TextInput
                  label="字数上限 maxWords"
                  value={group.maxWordsText}
                  onChange={(value) => update(group.localId, { maxWordsText: value })}
                />
                <TextInput
                  label="字数提示 wordLimitLabel"
                  value={group.wordLimitLabel}
                  onChange={(value) => update(group.localId, { wordLimitLabel: value })}
                  placeholder="NO MORE THAN TWO WORDS"
                />
              </Grid>
              <TextInput
                label="帮助 help"
                value={group.help}
                onChange={(value) => update(group.localId, { help: value })}
              />
              <CheckboxInput
                label="选项只用一次 optionUseOnce"
                value={group.optionUseOnce}
                onChange={(value) => update(group.localId, { optionUseOnce: value })}
              />
              {hasOptions(group.qType) ? (
                <Stack gap={2}>
                  <Text type="label">本组选项</Text>
                  {group.options.map((opt, oi) => (
                    <Stack
                      key={`${group.localId}-opt-${oi}`}
                      direction="horizontal"
                      gap={2}
                      vAlign="end"
                    >
                      <TextInput
                        label="Key"
                        value={opt.key}
                        onChange={(value) => {
                          const options = [...group.options];
                          options[oi] = { ...opt, key: value };
                          update(group.localId, { options });
                        }}
                        style={{ width: 72 }}
                      />
                      <TextInput
                        label="文案"
                        value={opt.label}
                        onChange={(value) => {
                          const options = [...group.options];
                          options[oi] = { ...opt, label: value };
                          update(group.localId, { options });
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        isIconOnly
                        label="删除选项"
                        icon={<Trash2 size={14} />}
                        onClick={() =>
                          update(group.localId, {
                            options: group.options.filter((_, i) => i !== oi),
                          })
                        }
                      />
                    </Stack>
                  ))}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    label="添加选项"
                    icon={<Plus size={14} />}
                    onClick={() =>
                      update(group.localId, {
                        options: [
                          ...group.options,
                          { key: nextOptionKey(group.options), label: '' },
                        ],
                      })
                    }
                  />
                </Stack>
              ) : null}
            </Stack>
          </Card>
        ))
      )}
    </Stack>
  );
}
