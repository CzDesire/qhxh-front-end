import { useEffect, useRef, useState } from 'react';
import {
  countdownVisible,
  formatRemain,
  remainMs,
  sectionProgress,
  urgentThresholdMs,
} from './clock';
import './exam.css';
import { hasWarn10, markWarn10 } from './outbox';
import { CheckCircleIcon, ClockIcon, ExitIcon, VolumeIcon } from './icons';
import type { ExamClock, ExamFont, ExamSaveState } from './types';

const TEN_MINUTES_MS = 600_000;

export interface ExamTopBarProps {
  attemptId: string;
  clock: ExamClock | null;
  fetchedAt: number | null;
  saveState: ExamSaveState;
  font: ExamFont;
  onFontChange: (font: ExamFont) => void;
  volume: number;
  onVolumeChange: (volume: number) => void;
  showVolume: boolean;
  narrowViewport: boolean;
  /** Optional exam name, e.g. 剑桥雅思 18 Test 1. */
  title?: string;
  onExit?: () => void;
}

function sectionLabel(clock: ExamClock | null): string {
  if (!clock) return '考试';
  switch (clock.section) {
    case 'listening':
    case 'listening_review':
      return '听力';
    case 'reading':
      return '阅读';
    case 'writing':
      return '写作';
    case 'transition':
      return '过渡';
    default:
      return '考试';
  }
}

function saveLabel(saveState: ExamSaveState): string {
  if (saveState === 'sealed') return '已交卷';
  if (saveState === 'pending') return '保存中…';
  return '已保存';
}

function phaseLabel(clock: ExamClock | null): string | null {
  if (!clock || !countdownVisible(clock)) return null;
  if (clock.playbackPhase === 'review' || clock.section === 'listening_review') return '检查时间';
  if (clock.section === 'listening') return '正在播放';
  return null;
}

function readRemain(clock: ExamClock | null, fetchedAt: number | null): number | null {
  if (!clock || fetchedAt == null || !countdownVisible(clock)) return null;
  try {
    return remainMs(clock, fetchedAt);
  } catch {
    return null;
  }
}

function readPercent(clock: ExamClock | null, fetchedAt: number | null): number | null {
  const progress = sectionProgress(clock, fetchedAt);
  if (!progress) return null;
  return Math.round(progress.percent * 10) / 10;
}

export function ExamTopBar({
  attemptId,
  clock,
  fetchedAt,
  saveState,
  font,
  onFontChange,
  volume,
  onVolumeChange,
  showVolume,
  narrowViewport,
  title = '雅思机考',
  onExit,
}: ExamTopBarProps) {
  const [tick, setTick] = useState(0);
  const [tenMinute, setTenMinute] = useState(false);
  const [armed, setArmed] = useState(false);
  const warnedRef = useRef(false);
  const prevRemainRef = useRef<number | null>(null);
  const section = clock?.section ?? null;

  useEffect(() => {
    const id = window.setInterval(() => setTick((value) => value + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    warnedRef.current = false;
    prevRemainRef.current = null;
    setTenMinute(false);
    setArmed(false);
    if (section !== 'reading' && section !== 'writing') return;
    void hasWarn10(attemptId, section)
      .then((already) => {
        if (cancelled) return;
        warnedRef.current = already;
        setArmed(true);
      })
      .catch(() => {
        if (cancelled) return;
        setArmed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [attemptId, section]);

  useEffect(() => {
    if (!armed || (section !== 'reading' && section !== 'writing')) return;
    const remain = readRemain(clock, fetchedAt);
    if (remain == null) return;
    const prev = prevRemainRef.current;
    prevRemainRef.current = remain;
    if (warnedRef.current || prev == null) return;
    if (prev >= TEN_MINUTES_MS && remain < TEN_MINUTES_MS) {
      warnedRef.current = true;
      setTenMinute(true);
      void markWarn10(attemptId, section);
    }
  }, [armed, attemptId, clock, fetchedAt, section, tick]);

  const remain = readRemain(clock, fetchedAt);
  const urgent =
    remain != null && remain < TEN_MINUTES_MS && (section === 'reading' || section === 'writing');
  const progressPercent = readPercent(clock, fetchedAt);
  const threshold = urgentThresholdMs(clock);
  const barUrgent = remain != null && threshold != null && remain < threshold;
  const phase = phaseLabel(clock);
  const label = sectionLabel(clock);
  const volumePercent = Math.round(Math.min(1, Math.max(0, volume)) * 100);
  const timeText = remain != null ? formatRemain(remain) : '—:—';
  const saveStateClass =
    saveState === 'pending'
      ? 'ex-save-pill ex-save-pill--pending'
      : saveState === 'sealed'
        ? 'ex-save-pill ex-save-pill--sealed'
        : 'ex-save-pill';

  return (
    <header className="ex-topbar">
      <div className="ex-topbar-left">
        <span className="ex-brand" aria-label="启汇曦和">
          <img
            className="ex-brand-mark"
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt=""
            width={22}
            height={22}
            draggable={false}
          />
          <span className="ex-brand-word">QHXH</span>
        </span>
        <span className="ex-topbar-divider" aria-hidden="true" />
        <span className="ex-topbar-title">{title}</span>
        <span className="ex-topbar-tag">{label}</span>
      </div>

      <div className="ex-topbar-clock">
        <div className="ex-clock-label">
          <ClockIcon size={12} />
          <span>{label}</span>
          <span className="ex-clock-remain">剩余</span>
          {phase ? <span className="ex-clock-phase">{phase}</span> : null}
        </div>
        <div
          className={`ex-clock-time${urgent ? ' is-urgent' : ''}`}
          role="timer"
          aria-live="off"
          aria-label={`${label}剩余 ${remain != null ? formatRemain(remain) : '未知'}`}
        >
          {timeText}
        </div>
        <div className="ex-clock-progress-row">
          <div
            className="ex-clock-progress"
            role={progressPercent == null ? undefined : 'progressbar'}
            aria-label={progressPercent == null ? undefined : `${label}用时进度`}
            aria-valuemin={progressPercent == null ? undefined : 0}
            aria-valuemax={progressPercent == null ? undefined : 100}
            aria-valuenow={progressPercent ?? undefined}
            aria-valuetext={progressPercent == null ? undefined : `已用 ${progressPercent}%`}
          >
            <span
              className={`ex-clock-progress-fill${barUrgent ? ' is-urgent' : ''}`}
              style={{ width: `${progressPercent ?? 0}%` }}
            />
          </div>
          {progressPercent != null ? (
            <span className={`ex-clock-percent${barUrgent ? ' is-urgent' : ''}`}>
              {progressPercent}%
            </span>
          ) : null}
        </div>
        {tenMinute ? (
          <span className="ex-clock-warning" role="status">
            还剩 10 分钟
          </span>
        ) : null}
      </div>

      <div className="ex-topbar-right">
        <span className={saveStateClass} role="status">
          <CheckCircleIcon size={15} />
          {saveLabel(saveState)}
        </span>

        <div className="ex-font-group" role="group" aria-label="字号">
          <button
            type="button"
            className={`ex-font-btn${font === 'md' ? ' is-active' : ''}`}
            aria-pressed={font === 'md'}
            aria-label="标准字号"
            onClick={() => onFontChange('md')}
          >
            <span className="ex-font-a">A</span>
            <span>标准</span>
          </button>
          <button
            type="button"
            className={`ex-font-btn${font === 'lg' ? ' is-active' : ''}`}
            aria-pressed={font === 'lg'}
            aria-label="大字号"
            onClick={() => onFontChange('lg')}
          >
            <span className="ex-font-a ex-font-a-lg">A+</span>
            <span>大</span>
          </button>
        </div>

        {showVolume ? (
          <div className="ex-volume">
            <VolumeIcon size={17} />
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={volumePercent}
              aria-label="音量"
              onChange={(event) => onVolumeChange(Number(event.target.value) / 100)}
            />
          </div>
        ) : null}

        {narrowViewport ? <span className="ex-narrow-note">请使用电脑</span> : null}

        <button type="button" className="ex-exit" onClick={onExit}>
          <ExitIcon size={17} />
          <span>退出考场</span>
        </button>
      </div>
    </header>
  );
}
