import {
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
} from '@qhxh/ui';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { ExamQuestionFieldInputs } from './ExamQuestionFields';
import {
  OPTION_PRESETS,
  applyGroupType,
  defaultChoiceOptions,
  emptyGroup,
  emptyQuestion,
  groupRange,
  groupTitle,
  hasOptions,
  nextGroupFrom,
  nextOptionKey,
  reindexGroups,
  resizeGroup,
  type DraftOption,
  type DraftQuestion,
  type DraftQuestionGroup,
  type QTypeSpec,
} from './questionDraft';

export interface QuestionGroupEditorProps {
  groups: DraftQuestionGroup[];
  onChange: (next: DraftQuestionGroup[]) => void;
  qTypes: QTypeSpec[];
  defaultQType?: string;
  emptyHint?: string;
  /** 重排题号时的起点。默认从 1 开始。 */
  startAt?: number;
}

/**
 * 阅读题组录入：一组 = 标题 + 说明 + 若干连续题号（如 Q1–Q5）。
 */
export function QuestionGroupEditor({
  groups,
  onChange,
  qTypes,
  defaultQType,
  emptyHint,
  startAt = 1,
}: QuestionGroupEditorProps) {
  const defaultType = defaultQType || qTypes[0]?.value || 'fill';
  const questionCount = groups.reduce((n, g) => n + g.questions.length, 0);
  const origin = startAt > 0 ? Math.trunc(startAt) : 1;

  const commit = (next: DraftQuestionGroup[]) => onChange(reindexGroups(next, origin));

  const addGroup = () => {
    const from = nextGroupFrom(groups);
    commit([...groups, emptyGroup(from, 5, defaultType)]);
  };

  const updateGroup = (localId: string, partial: Partial<DraftQuestionGroup>) => {
    onChange(groups.map((g) => (g.localId === localId ? { ...g, ...partial } : g)));
  };

  const replaceGroup = (localId: string, next: DraftQuestionGroup) => {
    onChange(groups.map((g) => (g.localId === localId ? next : g)));
  };

  const removeGroup = (localId: string) => {
    commit(groups.filter((g) => g.localId !== localId));
  };

  const moveGroup = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= groups.length) return;
    const next = [...groups];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    commit(next);
  };

  const addQuestion = (group: DraftQuestionGroup) => {
    commit(
      groups.map((g) => {
        if (g.localId !== group.localId) return g;
        const { to } = groupRange(
          g.questions.length ? g.questions : [{ sortOrder: 0 } as DraftQuestion],
        );
        const q = emptyQuestion((to || 0) + 1, g.qType);
        if (hasOptions(g.qType) && !q.options.length) {
          q.options = g.options.length ? g.options : defaultChoiceOptions();
        }
        return { ...g, questions: [...g.questions, q] };
      }),
    );
  };

  const updateQuestion = (
    group: DraftQuestionGroup,
    localId: string,
    partial: Partial<DraftQuestion>,
  ) => {
    replaceGroup(group.localId, {
      ...group,
      questions: group.questions.map((q) => (q.localId === localId ? { ...q, ...partial } : q)),
    });
  };

  const removeQuestion = (group: DraftQuestionGroup, localId: string) => {
    const questions = group.questions.filter((q) => q.localId !== localId);
    commit(
      groups.map((g) =>
        g.localId === group.localId
          ? questions.length
            ? { ...g, questions }
            : { ...g, questions: [emptyQuestion(g.questions[0]?.sortOrder || 1, g.qType)] }
          : g,
      ),
    );
  };

  const moveQuestion = (groupIndex: number, qIndex: number, dir: -1 | 1) => {
    const group = groups[groupIndex];
    const target = qIndex + dir;
    if (target >= 0 && target < group.questions.length) {
      const questions = [...group.questions];
      const tmp = questions[qIndex];
      questions[qIndex] = questions[target];
      questions[target] = tmp;
      commit(groups.map((g, i) => (i === groupIndex ? { ...g, questions } : g)));
      return;
    }
    const neighbour = groupIndex + dir;
    if (neighbour < 0 || neighbour >= groups.length) return;
    const moving = group.questions[qIndex];
    if (!moving) return;
    const next = groups.map((g, i) => {
      if (i === groupIndex)
        return { ...g, questions: g.questions.filter((_, qi) => qi !== qIndex) };
      if (i === neighbour) {
        const questions = [...g.questions];
        if (dir === 1) questions.unshift(moving);
        else questions.push(moving);
        return { ...g, questions };
      }
      return g;
    });
    commit(next.filter((g) => g.questions.length > 0));
  };

  return (
    <Stack gap={4}>
      <Stack direction="horizontal" justify="between" vAlign="center">
        <Text type="large">
          题组（{groups.length} 组 · {questionCount} 题）
        </Text>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          label="添加题组"
          icon={<Plus size={14} />}
          onClick={addGroup}
        />
      </Stack>
      <Text type="supporting" color="secondary">
        按卷面分组录入，例如 Q1–Q5 共用一条标题和作答说明，下面再填各小题。
      </Text>

      {groups.length === 0 ? (
        <Text type="supporting" color="secondary">
          {emptyHint || '还没有题组，点击「添加题组」开始录入。'}
        </Text>
      ) : (
        <Stack gap={4}>
          {groups.map((group, gIdx) => {
            const range = groupRange(
              group.questions.length ? group.questions : [{ sortOrder: 1 } as DraftQuestion],
            );
            return (
              <Card key={group.localId} padding={4}>
                <Stack gap={3}>
                  <Stack direction="horizontal" justify="between" vAlign="center">
                    <Text type="label">
                      题组 {gIdx + 1} · {group.title || groupTitle(range.from, range.to)}
                    </Text>
                    <Stack direction="horizontal" gap={1}>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        isIconOnly
                        label="上移题组"
                        icon={<ChevronUp size={14} />}
                        isDisabled={gIdx === 0}
                        onClick={() => moveGroup(gIdx, -1)}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        isIconOnly
                        label="下移题组"
                        icon={<ChevronDown size={14} />}
                        isDisabled={gIdx === groups.length - 1}
                        onClick={() => moveGroup(gIdx, 1)}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        isIconOnly
                        label="删除题组"
                        icon={<Trash2 size={14} />}
                        onClick={() => removeGroup(group.localId)}
                      />
                    </Stack>
                  </Stack>

                  <Grid columns={3} gap={3}>
                    <TextInput
                      label="题组标题"
                      value={group.title}
                      onChange={(value) => updateGroup(group.localId, { title: value })}
                      placeholder={groupTitle(range.from, range.to)}
                    />
                    <Selector
                      label="本组题型"
                      options={qTypes.map((t) => ({ value: t.value, label: t.label }))}
                      value={group.qType}
                      onChange={(value) =>
                        replaceGroup(
                          group.localId,
                          applyGroupType(group, String(value || group.qType)),
                        )
                      }
                    />
                    <NumberInput
                      label="小题数量"
                      value={group.questions.length}
                      onChange={(value) =>
                        commit(
                          groups.map((g) =>
                            g.localId === group.localId ? resizeGroup(g, value || 1) : g,
                          ),
                        )
                      }
                    />
                  </Grid>

                  <TextArea
                    label="作答说明（本组标题下方的指令）"
                    value={group.instruction}
                    onChange={(value) => updateGroup(group.localId, { instruction: value })}
                    rows={3}
                    placeholder="The text has 5 paragraphs (A–E).&#10;Which paragraph contains each of the following pieces of information?"
                  />
                  <Grid columns={2} gap={3}>
                    <TextInput
                      label="字数上限 maxWords"
                      value={group.maxWordsText}
                      onChange={(value) => updateGroup(group.localId, { maxWordsText: value })}
                      placeholder="填空组必填，例如 2"
                    />
                    <TextInput
                      label="字数提示 wordLimitLabel"
                      value={group.wordLimitLabel}
                      onChange={(value) => updateGroup(group.localId, { wordLimitLabel: value })}
                      placeholder="NO MORE THAN TWO WORDS"
                    />
                  </Grid>
                  <TextInput
                    label="帮助 help"
                    value={group.help}
                    onChange={(value) => updateGroup(group.localId, { help: value })}
                  />
                  <CheckboxInput
                    label="选项只用一次 optionUseOnce"
                    value={group.optionUseOnce}
                    onChange={(value) => updateGroup(group.localId, { optionUseOnce: value })}
                  />

                  {hasOptions(group.qType) ? (
                    <Stack gap={2}>
                      <Stack direction="horizontal" justify="between" vAlign="center">
                        <Text type="label">本组共用选项</Text>
                        <Stack direction="horizontal" gap={1} style={{ flexWrap: 'wrap' }}>
                          {OPTION_PRESETS.map((preset) => (
                            <Button
                              key={preset.id}
                              type="button"
                              size="sm"
                              variant="ghost"
                              label={preset.label}
                              onClick={() =>
                                updateGroup(group.localId, { options: preset.options })
                              }
                            />
                          ))}
                        </Stack>
                      </Stack>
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
                              updateGroup(group.localId, { options });
                            }}
                            style={{ width: 72 }}
                          />
                          <TextInput
                            label="文案"
                            value={opt.label}
                            onChange={(value) => {
                              const options = [...group.options];
                              options[oi] = { ...opt, label: value };
                              updateGroup(group.localId, { options });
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
                              updateGroup(group.localId, {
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
                          updateGroup(group.localId, {
                            options: [
                              ...group.options,
                              {
                                key: nextOptionKey(group.options),
                                label: '',
                              } satisfies DraftOption,
                            ],
                          })
                        }
                      />
                    </Stack>
                  ) : null}

                  <Stack gap={2}>
                    <Text type="label">小题</Text>
                    {group.questions.map((q, qIdx) => (
                      <Card key={q.localId} padding={3}>
                        <Stack gap={2}>
                          <Stack direction="horizontal" justify="between" vAlign="center">
                            <Text type="supporting">Q{q.sortOrder || qIdx + 1}</Text>
                            <Stack direction="horizontal" gap={1}>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                isIconOnly
                                label="上移"
                                icon={<ChevronUp size={14} />}
                                isDisabled={gIdx === 0 && qIdx === 0}
                                onClick={() => moveQuestion(gIdx, qIdx, -1)}
                              />
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                isIconOnly
                                label="下移"
                                icon={<ChevronDown size={14} />}
                                isDisabled={
                                  gIdx === groups.length - 1 && qIdx === group.questions.length - 1
                                }
                                onClick={() => moveQuestion(gIdx, qIdx, 1)}
                              />
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                isIconOnly
                                label="删除小题"
                                icon={<Trash2 size={14} />}
                                onClick={() => removeQuestion(group, q.localId)}
                              />
                            </Stack>
                          </Stack>
                          <TextInput
                            label="题干"
                            value={q.stem}
                            onChange={(value) => updateQuestion(group, q.localId, { stem: value })}
                            placeholder={
                              group.qType === 'fill'
                                ? 'Safaricom is the _____ mobile phone company in Kenya.'
                                : 'A possible security problem'
                            }
                          />
                          <Grid columns={2} gap={3}>
                            <TextInput
                              label="答案（多个用 / 分隔）"
                              value={q.answerText}
                              onChange={(value) =>
                                updateQuestion(group, q.localId, { answerText: value })
                              }
                              placeholder={group.qType === 'fill' ? 'largest / biggest' : 'A'}
                            />
                            <TextInput
                              label="解析（可选）"
                              value={q.explanation}
                              onChange={(value) =>
                                updateQuestion(group, q.localId, { explanation: value })
                              }
                            />
                          </Grid>
                          <ExamQuestionFieldInputs
                            mode="objective"
                            value={q}
                            onChange={(partial) => updateQuestion(group, q.localId, partial)}
                          />
                        </Stack>
                      </Card>
                    ))}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      label="在本组添加小题"
                      icon={<Plus size={14} />}
                      onClick={() => addQuestion(group)}
                    />
                  </Stack>
                </Stack>
              </Card>
            );
          })}
        </Stack>
      )}
    </Stack>
  );
}
