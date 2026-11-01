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

function navPartLabel(title: string): string {
  return title.replace(/^Reading\s+Passage\b/i, 'Passage');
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
    <button
      type="button"
      className={`ex-jump-dot${current ? ' is-current' : ''}${label.length > 2 ? ' is-wide' : ''}`}
      data-state={mark}
      data-current={current ? 'true' : 'false'}
      aria-current={current ? 'true' : undefined}
      aria-label={`${label} ${MARK_LABEL[mark]}${current ? ' 当前' : ''}`}
      onClick={() => {
        onSelect(questionId);
        scrollToQuestion(questionId);
      }}
    >
      {label}
    </button>
  );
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
      <div className="ex-jump-list" aria-label="写作题目">
        <div className="ex-jump-group">
          <span className="ex-jump-label">写作</span>
          <div className="ex-jump-dots">
            {tasks.map((task) => {
              const mark = markOf(task.questionId, answers, flags);
              return (
                <NavCell
                  key={task.questionId}
                  questionId={task.questionId}
                  label={`Task ${task.taskNo}`}
                  mark={mark}
                  current={currentId === task.questionId}
                  onSelect={onSelect}
                />
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ex-jump-list" aria-label="题号">
      {parts.map((part) => {
        const questions = part.groups.flatMap((group) =>
          group.questions.filter((question) => !question.example),
        );
        if (questions.length === 0) return null;
        const first = questions[0]?.qNo;
        const last = questions[questions.length - 1]?.qNo;
        return (
          <div key={part.partKey} className="ex-jump-group">
            <span className="ex-jump-label">
              {navPartLabel(part.title)}
              {first != null && last != null ? (
                <span className="ex-jump-range">
                  （{first}–{last}）
                </span>
              ) : null}
            </span>
            <div className="ex-jump-dots">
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
            </div>
          </div>
        );
      })}
    </div>
  );
}
