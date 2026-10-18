import { Button, Heading, Stack, Text } from '@astryxdesign/core';
import {
  flaggedItems,
  partsForSkill,
  shortWritingItems,
  unansweredItems,
  type CheckItem,
} from './answerEdit';
import { scrollToQuestion } from './QuestionNav';
import type { ExamAnswerMap, ExamPart, ExamWritingTask } from './types';

export interface CheckPageProps {
  section: 'listening' | 'listening_review' | 'reading' | 'writing';
  parts: ExamPart[];
  tasks: ExamWritingTask[];
  answers: ExamAnswerMap;
  flags: Record<string, boolean>;
  onJump: (questionId: string) => void;
  onBack: () => void;
  onConfirm: () => void;
}

function confirmLabel(section: CheckPageProps['section']): string {
  if (section === 'listening' || section === 'listening_review') return '听力交卷';
  if (section === 'reading') return '确认并进入写作';
  return '确认交卷';
}

function RowList({
  title,
  empty,
  items,
  onJump,
}: {
  title: string;
  empty: string;
  items: CheckItem[];
  onJump: (questionId: string) => void;
}) {
  return (
    <Stack gap={2}>
      <Heading level={2}>{title}</Heading>
      {items.length === 0 ? <Text type="body">{empty}</Text> : null}
      {items.map((item) => (
        <Button
          key={`${title}-${item.questionId}`}
          label={item.label}
          variant="secondary"
          onClick={() => {
            onJump(item.questionId);
            scrollToQuestion(item.questionId);
            if (typeof window !== 'undefined') {
              window.requestAnimationFrame(() => scrollToQuestion(item.questionId));
            }
          }}
        />
      ))}
    </Stack>
  );
}

/** Jumping back scrolls to the question. It does not submit. */
export function CheckPage({
  section,
  parts,
  tasks,
  answers,
  flags,
  onJump,
  onBack,
  onConfirm,
}: CheckPageProps) {
  const skill = section === 'reading' ? 'reading' : section === 'writing' ? null : 'listening';
  const scoped = skill ? partsForSkill(parts, skill) : [];
  const unanswered =
    section === 'writing'
      ? tasks
          .filter((task) => {
            const value = answers[task.questionId];
            return typeof value !== 'string' || value.trim().length === 0;
          })
          .map((task) => ({ questionId: task.questionId, label: `Task ${task.taskNo}` }))
      : unansweredItems(scoped, answers);
  const flagged =
    section === 'writing'
      ? tasks
          .filter((task) => flags[task.questionId] === true)
          .map((task) => ({ questionId: task.questionId, label: `Task ${task.taskNo}` }))
      : flaggedItems(scoped, flags);
  const short = section === 'writing' ? shortWritingItems(tasks, answers) : [];

  return (
    <Stack gap={4}>
      <Heading level={1}>检查</Heading>
      <RowList title="未答" empty="没有未答题" items={unanswered} onJump={onJump} />
      <RowList title="已标记" empty="没有已标记题" items={flagged} onJump={onJump} />
      {section === 'writing' ? (
        <RowList title="未达字数" empty="没有未达字数的作文" items={short} onJump={onJump} />
      ) : null}
      <Stack direction="horizontal" gap={2} wrap="wrap">
        <Button label="返回作答" variant="secondary" onClick={onBack} />
        <Button label={confirmLabel(section)} variant="primary" onClick={onConfirm} />
      </Stack>
    </Stack>
  );
}
