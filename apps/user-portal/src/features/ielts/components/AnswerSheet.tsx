import type { QuestionDto } from '@qhxh/types';
import '../exam.css';

interface AnswerSheetProps {
  questions: QuestionDto[];
  answers: Record<string | number, unknown>;
  currentId?: number;
  onSelect: (questionId: number) => void;
  title?: string;
}

export function AnswerSheet({
  questions,
  answers,
  currentId,
  onSelect,
  title = '答题卡',
}: AnswerSheetProps) {
  return (
    <div className="exam-answer-sheet">
      <div className="exam-answer-sheet__title">{title}</div>
      <div className="exam-answer-sheet__grid">
        {questions.map((q, idx) => {
          const value = answers[q.id] ?? answers[String(q.id)];
          const answered = value !== undefined && value !== '';
          const isCurrent = currentId === q.id;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => onSelect(q.id)}
              aria-label={`第 ${idx + 1} 题`}
              className={`exam-answer-sheet__cell${answered ? ' is-answered' : ''}${
                isCurrent ? ' is-current' : ''
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
