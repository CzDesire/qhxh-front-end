import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { isFilled, partsForSkill } from './answerEdit';
import { ListeningFooter } from './ListeningFooter';
import { ListeningPaper } from './ListeningPaper';
import { scrollToQuestion } from './QuestionNav';
import type {
  ExamAnswerMap,
  ExamFont,
  ExamListeningPart,
  ExamPart,
  ExamPlaybackPhase,
} from './types';
import { ExamNotes, QuestionGroups, type QuestionHandlers } from './widgets';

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

function partHeading(part: ExamPart, index: number): string {
  const title = part.title.trim();
  if (!title || /^listening\s+part\b/i.test(title) || /^part\s+\d+$/i.test(title)) {
    return `Part ${index + 1}`;
  }
  return title;
}

function phaseLabel(phase: ExamPlaybackPhase): string {
  if (phase === 'review') return '检查时间';
  if (phase === 'none') return '等待播放';
  return '录音播放中';
}

function phaseHint(phase: ExamPlaybackPhase): string {
  if (phase === 'review') return '录音已结束，请检查本部分答案。';
  if (phase === 'none') return '音频尚未开始播放。';
  return '录音只播放一次，请边听边作答。';
}

export interface ListeningStageProps extends QuestionHandlers {
  parts: ExamPart[];
  playbackPhase: ExamPlaybackPhase;
  font: ExamFont;
  answers: ExamAnswerMap;
  notes: string;
  flags: Record<string, boolean>;
  focusQuestionId: string | null;
  canCheck: boolean;
  onNotes: (notes: string) => void;
  onOpenCheck: () => void;
  onFocus: (questionId: string) => void;
  /** Keeps the selected part across a check-page round trip. */
  initialPartKey?: string | null;
  onPartChange?: (partKey: string) => void;
}

/**
 * One listening part at a time. The paper copy stays in the parent; this
 * surface only owns which part is visible and where to scroll.
 */
export function ListeningStage({
  parts,
  playbackPhase,
  font,
  answers,
  notes,
  flags,
  focusQuestionId,
  canCheck,
  onAnswer,
  onFlag,
  onNotes,
  onOpenCheck,
  onFocus,
  initialPartKey,
  onPartChange,
}: ListeningStageProps) {
  const listening = useMemo(
    () => partsForSkill(parts, 'listening') as ExamListeningPart[],
    [parts],
  );
  const [activePartKey, setActivePartKey] = useState<string | null>(() => {
    if (initialPartKey && listening.some((part) => part.partKey === initialPartKey)) {
      return initialPartKey;
    }
    return listening[0]?.partKey ?? null;
  });
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const skipScrollRef = useRef(false);
  const lastFocusRef = useRef<string | null>(null);

  const currentIndex = Math.max(
    0,
    listening.findIndex((part) => part.partKey === activePartKey),
  );
  const current = listening[currentIndex] ?? listening[0] ?? null;
  const paperQuestions = useMemo(
    () => (current ? current.groups.flatMap((group) => group.questions) : []),
    [current],
  );

  useEffect(() => {
    if (listening.length === 0) return;
    if (!listening.some((part) => part.partKey === activePartKey)) {
      setActivePartKey(listening[0].partKey);
    }
  }, [listening, activePartKey]);

  useEffect(() => {
    if (!focusQuestionId) return;
    const owner = listening.find((part) =>
      part.groups.some((group) =>
        group.questions.some((question) => question.questionId === focusQuestionId),
      ),
    );
    if (!owner) return;
    if (owner.partKey !== activePartKey) {
      setActivePartKey(owner.partKey);
      onPartChange?.(owner.partKey);
      return;
    }
    if (skipScrollRef.current) {
      skipScrollRef.current = false;
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
      return;
    }
    const key = `${activePartKey}:${focusQuestionId}`;
    if (lastFocusRef.current === key) return;
    lastFocusRef.current = key;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => scrollToQuestion(focusQuestionId));
    });
  }, [focusQuestionId, activePartKey, listening, onPartChange]);

  const switchPart = (nextKey: string) => {
    if (nextKey === activePartKey) return;
    const next = listening.find((part) => part.partKey === nextKey);
    if (!next) return;
    const first = partQuestions(next)[0] ?? null;
    skipScrollRef.current = true;
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    setActivePartKey(nextKey);
    onPartChange?.(nextKey);
    if (first) onFocus(first.questionId);
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const step = event.key === 'ArrowRight' ? 1 : -1;
    const next = listening[(currentIndex + step + listening.length) % listening.length];
    if (!next) return;
    switchPart(next.partKey);
    window.requestAnimationFrame(() => {
      document.getElementById(`listen-tab-${next.partKey}`)?.focus();
    });
  };

  const stats = current ? partStats(current, answers) : null;

  return (
    <div className="ex-listen" data-playback-phase={playbackPhase} data-audio-element="false">
      <div className="ex-listen-scroll" ref={scrollRef}>
        <div
          className="ex-listen-sheet"
          id="listening-part-panel"
          role="tabpanel"
          aria-labelledby={current ? `listen-tab-${current.partKey}` : undefined}
        >
          <header className="ex-listen-head">
            <div className="ex-listen-head-main">
              <p className="ex-listen-kicker">LISTENING · PART {current ? currentIndex + 1 : 1}</p>
              <h1 className="ex-listen-title">
                {current ? partHeading(current, currentIndex) : '听力'}
              </h1>
              <div className="ex-listen-meta">
                {stats && stats.first != null && stats.last != null ? (
                  <span>
                    Questions {stats.first}–{stats.last}
                  </span>
                ) : null}
                {stats ? (
                  <span>
                    已答 {stats.answered} / {stats.total}
                  </span>
                ) : null}
              </div>
            </div>
            <span className={`ex-listen-phase is-${playbackPhase}`}>
              <i aria-hidden="true" />
              {phaseLabel(playbackPhase)}
            </span>
          </header>
          <p className="ex-listen-hint">{phaseHint(playbackPhase)}</p>
          <ExamNotes notes={notes} onNotes={onNotes} />
          {current ? (
            current.passageHtml ? (
              <ListeningPaper
                html={current.passageHtml}
                instruction={current.instruction}
                images={current.images}
                questions={paperQuestions}
                answers={answers}
                onAnswer={onAnswer}
                focusQuestionId={focusQuestionId}
              />
            ) : (
              <QuestionGroups
                groups={current.groups}
                answers={answers}
                flags={flags}
                font={font}
                currentId={focusQuestionId}
                onAnswer={onAnswer}
                onFlag={onFlag}
              />
            )
          ) : (
            <div className="ex-listen-empty">暂无听力题</div>
          )}
        </div>
      </div>
      <ListeningFooter
        parts={listening}
        activePartKey={current?.partKey ?? null}
        answers={answers}
        flags={flags}
        currentId={focusQuestionId}
        canCheck={canCheck}
        onSelectPart={switchPart}
        onSelectQuestion={onFocus}
        onOpenCheck={onOpenCheck}
        onTabKeyDown={onTabKeyDown}
      />
      <span className="ex-visually-hidden" aria-live="polite">
        {current
          ? `第 ${currentIndex + 1} 部分，第 ${stats?.first ?? 0} 到 ${stats?.last ?? 0} 题，已答 ${stats?.answered ?? 0} 题`
          : '暂无听力题'}
      </span>
    </div>
  );
}
