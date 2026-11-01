import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { isFilled, partsForSkill } from './answerEdit';
import { ExamFooter } from './ExamFooter';
import { scrollToQuestion } from './QuestionNav';
import { ChevronDownIcon } from './icons';
import type { ExamAnswerMap, ExamFont, ExamHighlight, ExamPart, ExamReadingPart } from './types';
import { ExamNotes, HighlightBlock, QuestionGroups, type QuestionHandlers } from './widgets';

export interface ReadingStageProps extends QuestionHandlers {
  parts: ExamPart[];
  font: ExamFont;
  answers: ExamAnswerMap;
  highlights: ExamHighlight[];
  notes: string;
  flags: Record<string, boolean>;
  focusQuestionId: string | null;
  canCheck: boolean;
  onNotes: (notes: string) => void;
  onHighlights: (highlights: ExamHighlight[]) => void;
  onOpenCheck: () => void;
  onFocus: (questionId: string) => void;
}

function isReading(part: ExamPart): part is ExamReadingPart {
  return part.skill === 'reading';
}

function partQuestions(part: ExamPart) {
  return part.groups.flatMap((group) => group.questions.filter((question) => !question.example));
}

function partStats(part: ExamPart, answers: ExamAnswerMap) {
  const questions = partQuestions(part);
  return {
    total: questions.length,
    answered: questions.filter((question) => isFilled(answers[question.questionId])).length,
    first: questions[0]?.qNo,
    last: questions[questions.length - 1]?.qNo,
  };
}

export function ReadingStage({
  parts,
  font,
  answers,
  highlights,
  notes,
  flags,
  focusQuestionId,
  canCheck,
  onAnswer,
  onFlag,
  onNotes,
  onHighlights,
  onOpenCheck,
  onFocus,
}: ReadingStageProps) {
  const reading = useMemo(() => partsForSkill(parts, 'reading').filter(isReading), [parts]);
  const [partKey, setPartKey] = useState<string | null>(reading[0]?.partKey ?? null);
  const lastFocusRef = useRef<string | null>(null);
  const passageScrollRef = useRef<HTMLDivElement | null>(null);
  const questionScrollRef = useRef<HTMLDivElement | null>(null);
  const currentIndex = Math.max(
    0,
    reading.findIndex((part) => part.partKey === partKey),
  );
  const current = reading[currentIndex] ?? reading[0] ?? null;

  const switchPart = (nextKey: string) => {
    if (nextKey === partKey) return;
    setPartKey(nextKey);
    if (passageScrollRef.current) passageScrollRef.current.scrollTop = 0;
    if (questionScrollRef.current) questionScrollRef.current.scrollTop = 0;
    const next = reading.find((part) => part.partKey === nextKey);
    const first = next ? partQuestions(next)[0] : null;
    if (first) onFocus(first.questionId);
  };

  useEffect(() => {
    if (!focusQuestionId || lastFocusRef.current === focusQuestionId) return;
    lastFocusRef.current = focusQuestionId;
    const owner = reading.find((part) =>
      part.groups.some((group) =>
        group.questions.some((question) => question.questionId === focusQuestionId),
      ),
    );
    if (owner && owner.partKey !== partKey) {
      setPartKey(owner.partKey);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => scrollToQuestion(focusQuestionId));
      });
      return;
    }
    scrollToQuestion(focusQuestionId);
  }, [focusQuestionId, partKey, reading]);

  const overall = useMemo(() => {
    let answered = 0;
    let total = 0;
    for (const part of reading) {
      const stats = partStats(part, answers);
      answered += stats.answered;
      total += stats.total;
    }
    return { answered, total, percent: total > 0 ? (answered / total) * 100 : 0 };
  }, [answers, reading]);

  if (!current) {
    return <div className="ex-stage ex-stage--empty">暂无阅读题</div>;
  }

  const currentStats = partStats(current, answers);
  const passageTitle = current.passages.find((passage) => passage.title)?.title ?? current.title;

  const onTabKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const step = event.key === 'ArrowRight' ? 1 : -1;
    const next = reading[(currentIndex + step + reading.length) % reading.length];
    if (!next) return;
    switchPart(next.partKey);
    window.requestAnimationFrame(() => {
      document.getElementById(`reading-tab-${next.partKey}`)?.focus();
    });
  };

  return (
    <div className="ex-stage">
      <div className="ex-stage-head">
        <div className="ex-stage-head-left">
          <span className="ex-stage-skill">阅读</span>
          <span className="ex-stage-rule" aria-hidden="true" />
          <label className="ex-part-select">
            <span className="ex-visually-hidden">当前文章</span>
            <select
              value={current.partKey}
              aria-label="当前文章"
              onChange={(event) => switchPart(event.target.value)}
            >
              {reading.map((part, index) => (
                <option key={part.partKey} value={part.partKey}>
                  {part.title || `Reading Passage ${index + 1}`}
                </option>
              ))}
            </select>
            <ChevronDownIcon size={15} />
          </label>
          <div className="ex-stage-progress">
            <span className="ex-stage-progress-text">
              已答 <strong>{overall.answered}</strong> / {overall.total}
            </span>
            <span className="ex-progress-track" aria-hidden="true">
              <span style={{ width: `${overall.percent}%` }} />
            </span>
          </div>
        </div>

        <div className="ex-part-tabs" role="tablist" aria-label="阅读文章">
          {reading.map((part, index) => {
            const stats = partStats(part, answers);
            const active = part.partKey === current.partKey;
            return (
              <button
                key={part.partKey}
                type="button"
                role="tab"
                id={`reading-tab-${part.partKey}`}
                aria-controls="reading-part-panel"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                className={`ex-part-tab${active ? ' is-active' : ''}`}
                onClick={() => switchPart(part.partKey)}
                onKeyDown={onTabKeyDown}
              >
                <span className="ex-part-tab-title">{`Passage ${index + 1}`}</span>
                <span className="ex-part-tab-range">
                  {stats.first != null && stats.last != null ? `Q${stats.first}–${stats.last}` : ''}
                </span>
              </button>
            );
          })}
        </div>

        <div className="ex-legend" aria-label="答题状态图例">
          <span className="ex-legend-item">
            <i className="ex-legend-dot is-answered" aria-hidden="true" />
            已答
          </span>
          <span className="ex-legend-item">
            <i className="ex-legend-dot is-flagged" aria-hidden="true" />
            已标记
          </span>
          <span className="ex-legend-item">
            <i className="ex-legend-dot is-unanswered" aria-hidden="true" />
            未答
          </span>
        </div>
      </div>

      <div
        className="ex-split"
        id="reading-part-panel"
        role="tabpanel"
        aria-labelledby={`reading-tab-${current.partKey}`}
      >
        <section className="ex-pane ex-pane--passage" aria-label="阅读原文">
          <div className="ex-pane-head">
            <span className="ex-pane-index">{`Passage ${currentIndex + 1}`}</span>
            <span className="ex-pane-rule" aria-hidden="true" />
            <h2 className="ex-pane-title">{passageTitle || 'Reading Passage'}</h2>
            <span className="ex-pane-hint">选中文字可高亮</span>
          </div>
          <div className="ex-pane-scroll" ref={passageScrollRef}>
            <ExamNotes notes={notes} onNotes={onNotes} />
            {current.passages.map((passage) => (
              <div key={passage.passageKey} className="ex-passage-block">
                {passage.title && passage.title !== passageTitle ? (
                  <h3 className="ex-passage-title">{passage.title}</h3>
                ) : null}
                <HighlightBlock
                  passageKey={passage.passageKey}
                  html={passage.bodyHtml}
                  highlights={highlights}
                  font={font}
                  onHighlights={onHighlights}
                  paragraphLabels
                />
              </div>
            ))}
          </div>
        </section>

        <section className="ex-pane ex-pane--questions" aria-label="题目">
          <div className="ex-pane-scroll" ref={questionScrollRef}>
            <QuestionGroups
              groups={current.groups}
              answers={answers}
              flags={flags}
              font={font}
              currentId={focusQuestionId}
              onAnswer={onAnswer}
              onFlag={onFlag}
            />
          </div>
        </section>
      </div>

      <ExamFooter
        mode="parts"
        parts={reading}
        tasks={[]}
        answers={answers}
        flags={flags}
        currentId={focusQuestionId}
        onSelect={(questionId) => {
          const owner = reading.find((part) =>
            part.groups.some((group) =>
              group.questions.some((question) => question.questionId === questionId),
            ),
          );
          if (owner && owner.partKey !== current.partKey) {
            if (passageScrollRef.current) passageScrollRef.current.scrollTop = 0;
            if (questionScrollRef.current) questionScrollRef.current.scrollTop = 0;
          }
          if (owner) setPartKey(owner.partKey);
          onFocus(questionId);
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => scrollToQuestion(questionId));
          });
        }}
        canCheck={canCheck}
        onOpenCheck={onOpenCheck}
        total={overall.total}
        answered={overall.answered}
        checkLabel="检查答案"
      />
      <span className="ex-visually-hidden" aria-live="polite">
        {`本篇已答 ${currentStats.answered} / ${currentStats.total}`}
      </span>
    </div>
  );
}
