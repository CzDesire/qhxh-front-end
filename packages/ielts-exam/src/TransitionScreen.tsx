import { useEffect, useRef, useState } from 'react';
import { TRANSITION_MS, formatRemain, remainMs } from './clock';
import './exam.css';
import type { ExamClock, ExamNextSection } from './types';

function nextLabel(next: ExamNextSection | null): string {
  if (next === 'reading') return '阅读';
  if (next === 'writing') return '写作';
  return '下一科';
}

function previousLabel(next: ExamNextSection | null): string {
  if (next === 'writing') return '阅读';
  return '听力';
}

export interface TransitionScreenProps {
  clock: ExamClock;
  fetchedAt: number;
  onContinue?: () => void;
  onElapsed?: () => void;
}

/** 15s handoff. The number comes only from transitionDeadline via remainMs. */
export function TransitionScreen({
  clock,
  fetchedAt,
  onContinue,
  onElapsed,
}: TransitionScreenProps) {
  const [tick, setTick] = useState(0);
  const elapsedRef = useRef(false);
  const onElapsedRef = useRef(onElapsed);
  onElapsedRef.current = onElapsed;

  useEffect(() => {
    const id = window.setInterval(() => setTick((value) => value + 1), 250);
    return () => window.clearInterval(id);
  }, []);

  let remain = 0;
  try {
    remain = remainMs(clock, fetchedAt);
  } catch {
    remain = 0;
  }
  const clamped = Math.min(TRANSITION_MS, Math.max(0, remain));
  const fraction = TRANSITION_MS > 0 ? clamped / TRANSITION_MS : 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const ringOffset = circumference * (1 - fraction);
  const urgent = remain <= 5_000;
  const next = nextLabel(clock.nextSection);
  const previous = previousLabel(clock.nextSection);
  const hasNext = clock.nextSection != null;

  useEffect(() => {
    if (typeof clock.transitionDeadline !== 'number') return;
    if (remain > 0 || elapsedRef.current) return;
    elapsedRef.current = true;
    onElapsedRef.current?.();
  }, [clock.transitionDeadline, remain, tick]);

  return (
    <div className="ex-transition">
      <section className="ex-transition-card" aria-labelledby="exam-transition-title">
        <p className="ex-transition-kicker">SECTION COMPLETE</p>
        <h1 id="exam-transition-title" className="ex-transition-title">
          请准备进入{next}
        </h1>
        <p className="ex-transition-sub">
          {hasNext
            ? `${previous}已结束，${next}共 60 分钟。点击继续后开始计时。`
            : '下一科将在倒计时结束后自动开始。'}
        </p>

        <div className={`ex-transition-ring${urgent ? ' is-urgent' : ''}`}>
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle className="ex-transition-ring-track" cx="60" cy="60" r={radius} />
            <circle
              className="ex-transition-ring-fill"
              cx="60"
              cy="60"
              r={radius}
              strokeDasharray={circumference}
              strokeDashoffset={ringOffset}
              transform="rotate(-90 60 60)"
            />
          </svg>
          <div
            className="ex-transition-ring-center"
            role="timer"
            aria-live="off"
            aria-label={`剩余 ${formatRemain(clamped)}`}
          >
            <strong>{formatRemain(clamped)}</strong>
            <span>后自动进入</span>
          </div>
        </div>

        <div className="ex-transition-meta">
          <span>{`${next} 60 分钟`}</span>
          <i aria-hidden="true" />
          <span>自动开始计时</span>
        </div>

        <button type="button" className="ex-transition-btn" onClick={onContinue}>
          立即进入{next}
        </button>
        <p className="ex-transition-note">倒计时结束将自动进入，未点击也不会丢失答案。</p>
      </section>
    </div>
  );
}
