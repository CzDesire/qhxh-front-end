import type { KeyboardEvent } from 'react';
import { isFilled } from './answerEdit';
import './exam.css';
import { ArrowLeftIcon, ArrowRightIcon } from './icons';
import type { ExamAnswerMap, ExamPart } from './types';

function questionsOf(part: ExamPart) {
  return part.groups.flatMap((group) => group.questions.filter((question) => !question.example));
}

function statsOf(part: ExamPart, answers: ExamAnswerMap) {
  const questions = questionsOf(part);
  return {
    total: questions.length,
    answered: questions.filter((question) => isFilled(answers[question.questionId])).length,
    first: questions[0]?.qNo,
    last: questions[questions.length - 1]?.qNo,
  };
}

export interface ListeningFooterProps {
  parts: ExamPart[];
  activePartKey: string | null;
  answers: ExamAnswerMap;
  flags: Record<string, boolean>;
  currentId: string | null;
  canCheck: boolean;
  onSelectPart: (partKey: string) => void;
  onSelectQuestion: (questionId: string) => void;
  onOpenCheck: () => void;
  onTabKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
}

/** Two-row listening navigator: part tabs on top, active-part numbers below. */
export function ListeningFooter({
  parts,
  activePartKey,
  answers,
  flags,
  currentId,
  canCheck,
  onSelectPart,
  onSelectQuestion,
  onOpenCheck,
  onTabKeyDown,
}: ListeningFooterProps) {
  let answered = 0;
  let total = 0;
  for (const part of parts) {
    for (const question of questionsOf(part)) {
      total += 1;
      if (isFilled(answers[question.questionId])) answered += 1;
    }
  }

  const foundIndex = parts.findIndex((part) => part.partKey === activePartKey);
  const activeIndex = foundIndex >= 0 ? foundIndex : 0;
  const activePart = parts[activeIndex] ?? null;
  const previous = foundIndex > 0 ? parts[foundIndex - 1] : null;
  const next = foundIndex >= 0 ? (parts[foundIndex + 1] ?? null) : null;
  const activeQuestions = activePart ? questionsOf(activePart) : [];

  return (
    <footer className="ex-lf" aria-label="听力导航">
      <div className="ex-lf-top">
        <div className="ex-lf-summary" aria-live="polite">
          <span className="ex-lf-summary-label">已答</span>
          <strong>{answered}</strong>
          <span className="ex-lf-summary-total">/ {total}</span>
          <span className="ex-lf-legend" aria-label="答题状态图例">
            <span>
              <i className="ex-lf-dot is-answered" aria-hidden="true" />
              已答
            </span>
            <span>
              <i className="ex-lf-dot is-flagged" aria-hidden="true" />
              标记
            </span>
            <span>
              <i className="ex-lf-dot is-unanswered" aria-hidden="true" />
              未答
            </span>
          </span>
        </div>

        <div className="ex-lf-tabs" role="tablist" aria-label="听力部分">
          {parts.map((part, index) => {
            const stats = statsOf(part, answers);
            const active = part.partKey === activePartKey;
            return (
              <button
                key={part.partKey}
                id={`listen-tab-${part.partKey}`}
                type="button"
                role="tab"
                aria-controls="listening-part-panel"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                className={`ex-lf-tab${active ? ' is-active' : ''}`}
                onClick={() => onSelectPart(part.partKey)}
                onKeyDown={onTabKeyDown}
              >
                <span className="ex-lf-tab-title">Part {index + 1}</span>
                <span className="ex-lf-tab-meta">
                  {stats.first != null && stats.last != null
                    ? `Q${stats.first}–${stats.last}`
                    : '—'}
                  <i aria-hidden="true" />
                  {stats.answered}/{stats.total}
                </span>
              </button>
            );
          })}
        </div>

        <div className="ex-lf-actions">
          {canCheck ? (
            <button type="button" className="ex-lf-check" onClick={onOpenCheck}>
              检查答案
            </button>
          ) : null}
        </div>
      </div>

      <div className="ex-lf-bottom">
        <button
          type="button"
          className="ex-lf-arrow"
          aria-label="上一部分"
          disabled={!previous}
          onClick={() => previous && onSelectPart(previous.partKey)}
        >
          <ArrowLeftIcon size={17} />
        </button>
        <div className="ex-lf-chips" aria-label="当前部分题号">
          {activeQuestions.map((question) => {
            const filled = isFilled(answers[question.questionId]);
            const flagged = flags[question.questionId] === true;
            const current = currentId === question.questionId;
            return (
              <button
                key={question.questionId}
                type="button"
                className={`ex-lf-chip${filled ? ' is-answered' : ' is-unanswered'}${
                  flagged ? ' is-flagged' : ''
                }${current ? ' is-current' : ''}`}
                aria-current={current ? 'true' : undefined}
                aria-label={`第 ${question.qNo} 题，${filled ? '已答' : '未答'}${
                  flagged ? '，已标记' : ''
                }`}
                onClick={() => onSelectQuestion(question.questionId)}
              >
                {question.qNo}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className="ex-lf-arrow"
          aria-label="下一部分"
          disabled={!next}
          onClick={() => next && onSelectPart(next.partKey)}
        >
          <ArrowRightIcon size={17} />
        </button>
      </div>
    </footer>
  );
}
