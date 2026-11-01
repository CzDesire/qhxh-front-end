import { Button, Card, Grid, NumberInput, Selector, Stack, Text, TextInput } from '@qhxh/ui';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { ExamQuestionFieldInputs } from './ExamQuestionFields';
import {
  emptyQuestion,
  hasOptions,
  nextOptionKey,
  nextSortOrder,
  optionsForType,
  type DraftQuestion,
  type QTypeSpec,
} from './questionDraft';

export interface QuestionListEditorProps {
  /** 卡片标题，默认「题目」 */
  title?: string;
  questions: DraftQuestion[];
  onChange: (next: DraftQuestion[]) => void;
  /** 可选题型（顺序即下拉顺序） */
  qTypes: QTypeSpec[];
  /** 新增题目的默认题型，默认取 qTypes[0] */
  defaultQType?: string;
  emptyHint?: string;
  /** 是否展示答案输入（essay/speaking 等主观题可关闭） */
  showAnswer?: boolean;
  examMode?: 'none' | 'objective' | 'speaking';
  /** 口语 live 已不再使用考官音频；默认 true，只有口语编辑器传 false。 */
  showExaminerAudio?: boolean;
}

/**
 * 阅读 / 写作 / 口语共用的题目列表编辑器。
 * 交互复刻 ListeningPartEditor 的题目卡片：增删、上下移、题型、选项、答案、解析。
 */
export function QuestionListEditor({
  title = '题目',
  questions,
  onChange,
  qTypes,
  defaultQType,
  emptyHint,
  showAnswer = true,
  examMode = 'none',
  showExaminerAudio = true,
}: QuestionListEditorProps) {
  const addQuestion = () => {
    const qType = defaultQType || qTypes[0]?.value || 'fill';
    const sortOrder = nextSortOrder(questions);
    onChange([...questions, emptyQuestion(sortOrder, qType)]);
  };

  const updateQuestion = (localId: string, partial: Partial<DraftQuestion>) => {
    onChange(questions.map((q) => (q.localId === localId ? { ...q, ...partial } : q)));
  };

  const removeQuestion = (localId: string) => {
    onChange(questions.filter((q) => q.localId !== localId));
  };

  const moveQuestion = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    onChange(next);
  };

  return (
    <Stack gap={4}>
      <Stack direction="horizontal" justify="between" vAlign="center">
        <Text type="large">
          {title}（{questions.length}）
        </Text>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          label="添加题目"
          icon={<Plus size={14} />}
          onClick={addQuestion}
        />
      </Stack>

      {questions.length === 0 ? (
        <Text type="supporting" color="secondary">
          {emptyHint || '还没有题目，点击「添加题目」录入。'}
        </Text>
      ) : (
        <Stack gap={4}>
          {questions.map((q, idx) => (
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
                      isDisabled={idx === questions.length - 1}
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
                    onChange={(value) => updateQuestion(q.localId, { sortOrder: value || 0 })}
                  />
                  <Selector
                    label="题型"
                    options={qTypes.map((t) => ({ value: t.value, label: t.label }))}
                    value={q.qType}
                    onChange={(value) => {
                      const qType = String(value || q.qType);
                      updateQuestion(q.localId, {
                        qType,
                        options: optionsForType(qType, q.options),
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
                {hasOptions(q.qType) ? (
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
                          options: [...q.options, { key: nextOptionKey(q.options), label: '' }],
                        })
                      }
                    />
                  </Stack>
                ) : null}
                {showAnswer ? (
                  <TextInput
                    label="答案（多个用 / 分隔）"
                    value={q.answerText}
                    onChange={(value) => updateQuestion(q.localId, { answerText: value })}
                    placeholder={q.qType === 'fill' ? 'Walkley / Walkly' : 'C'}
                  />
                ) : null}
                <TextInput
                  label="解析（可选）"
                  value={q.explanation}
                  onChange={(value) => updateQuestion(q.localId, { explanation: value })}
                />
                {examMode === 'none' ? null : (
                  <ExamQuestionFieldInputs
                    mode={examMode}
                    value={q}
                    showExaminerAudio={showExaminerAudio}
                    onChange={(partial) => updateQuestion(q.localId, partial)}
                  />
                )}
              </Stack>
            </Card>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
