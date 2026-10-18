import { Button, Stack, Text } from '@astryxdesign/core';
import { isFilled } from './answerEdit';
import './exam.css';
import type { ExamAnswerMap, ExamPart, ExamWritingTask } from './types';

export function questionDomId(questionId: string): string {
  return `exam-q-${questionId}`;
}

export function scrollToQuestion(questionId: string): void {
  if (typeof document === 'undefined') return;
  document.getElementById(questionDomId(questionId))?.scrollIntoView({
    block: 'center',
    inline: 'nearest',
  });
}

type NavMark = 'unanswered' | 'answered' | 'flagged';

const MARK_LABEL: Record<NavMark, string> = {
  unanswered: '未答',
  answered: '已答',
  flagged: '已标记',
};

function markOf(
  questionId: string,
  answers: ExamAnswerMap,
  flags: Record<string, boolean>,
): NavMark {
  if (flags[questionId] === true) return 'flagged';
  if (isFilled(answers[questionId])) return 'answered';
  return 'unanswered';
}

export interface QuestionNavProps {
  mode: 'parts' | 'writing';
  parts: ExamPart[];
  tasks: ExamWritingTask[];
  answers: ExamAnswerMap;
  flags: Record<string, boolean>;
  currentId: string | null;
  onSelect: (questionId: string) => void;
}

function NavCell({
  questionId,
  label,
  mark,
  current,
  onSelect,
}: {
  questionId: string;
  label: string;
  mark: NavMark;
  current: boolean;
  onSelect: (questionId: string) => void;
}) {
  return (
    <Button
      label={label}
      size="sm"
      variant={current ? 'primary' : 'secondary'}
      aria-current={current ? 'true' : undefined}
      aria-label={`${label} ${MARK_LABEL[mark]}${current ? ' 当前' : ''}`}
      data-state={mark}
      data-current={current ? 'true' : 'false'}
      className="exam-nav-cell"
      style={{
        background:
          mark === 'answered'
            ? 'var(--color-success-muted)'
            : mark === 'flagged'
              ? 'var(--color-warning-muted)'
              : 'var(--color-background-muted)',
        boxShadow: current
          ? '0 0 0 2px var(--color-background-surface), 0 0 0 4px var(--color-accent)'
          : undefined,
      }}
      onClick={() => {
        onSelect(questionId);
        scrollToQuestion(questionId);
      }}
    />
  );
}

export function QuestionNav({
  mode,
  parts,
  tasks,
  answers,
  flags,
  currentId,
  onSelect,
}: QuestionNavProps) {
  if (mode === 'writing') {
    return (
      <Stack direction="horizontal" gap={2} wrap="wrap" aria-label="写作题目">
        {tasks.map((task) => {
          const mark = markOf(task.questionId, answers, flags);
          const current = currentId === task.questionId;
          return (
            <NavCell
              key={task.questionId}
              questionId={task.questionId}
              label={`Task ${task.taskNo}`}
              mark={mark}
              current={current}
              onSelect={onSelect}
            />
          );
        })}
      </Stack>
    );
  }

  return (
    <Stack gap={3} aria-label="题号">
      {parts.map((part) => {
        const questions = part.groups.flatMap((group) =>
          group.questions.filter((question) => !question.example),
        );
        if (questions.length === 0) return null;
        return (
          <Stack key={part.partKey} gap={2}>
            <Text type="label">{part.title}</Text>
            <Stack direction="horizontal" gap={2} wrap="wrap">
              {questions.map((question) => (
                <NavCell
                  key={question.questionId}
                  questionId={question.questionId}
                  label={String(question.qNo)}
                  mark={markOf(question.questionId, answers, flags)}
                  current={currentId === question.questionId}
                  onSelect={onSelect}
                />
              ))}
            </Stack>
          </Stack>
        );
      })}
    </Stack>
  );
}
