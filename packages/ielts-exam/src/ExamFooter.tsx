import { isFilled } from './answerEdit';
import './exam.css';
import { QuestionNav } from './QuestionNav';
import type { ExamAnswerMap, ExamPart, ExamWritingTask } from './types';

export interface ExamFooterProps {
  mode: 'parts' | 'writing';
  parts: ExamPart[];
  tasks: ExamWritingTask[];
  answers: ExamAnswerMap;
  flags: Record<string, boolean>;
  currentId: string | null;
  onSelect: (questionId: string) => void;
  canCheck: boolean;
  onOpenCheck: () => void;
  checkLabel?: string;
  /** Overrides the computed denominator when the stage scopes its own part. */
  total?: number;
  answered?: number;
}

function countAnswers(
  mode: 'parts' | 'writing',
  parts: ExamPart[],
  tasks: ExamWritingTask[],
  answers: ExamAnswerMap,
): { answered: number; total: number } {
  if (mode === 'writing') {
    const total = tasks.length;
    const answered = tasks.filter((task) => {
      const value = answers[task.questionId];
      return typeof value === 'string' && value.trim().length > 0;
    }).length;
    return { answered, total };
  }
  let answered = 0;
  let total = 0;
  for (const part of parts) {
    for (const group of part.groups) {
      for (const question of group.questions) {
        if (question.example) continue;
        total += 1;
        if (isFilled(answers[question.questionId])) answered += 1;
      }
    }
  }
  return { answered, total };
}

export function ExamFooter({
  mode,
  parts,
  tasks,
  answers,
  flags,
  currentId,
  onSelect,
  canCheck,
  onOpenCheck,
  checkLabel = '检查答案',
  total,
  answered,
}: ExamFooterProps) {
  const counts = countAnswers(mode, parts, tasks, answers);
  const answeredCount = answered ?? counts.answered;
  const totalCount = total ?? counts.total;

  return (
    <footer className="ex-footer">
      <div className="ex-footer-summary" aria-live="polite">
        <span className="ex-footer-summary-label">已答</span>
        <strong>{answeredCount}</strong>
        <span className="ex-footer-summary-total">/ {totalCount}</span>
      </div>
      <div className="ex-footer-nav">
        <QuestionNav
          mode={mode}
          parts={parts}
          tasks={tasks}
          answers={answers}
          flags={flags}
          currentId={currentId}
          onSelect={onSelect}
        />
      </div>
      {canCheck ? (
        <button type="button" className="ex-check-btn" onClick={onOpenCheck}>
          {checkLabel}
        </button>
      ) : null}
    </footer>
  );
}
