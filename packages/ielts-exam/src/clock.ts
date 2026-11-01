import type { ExamClock } from './types';

/** Backend `IeltsExamFlow.REVIEW_PAD_MS` — 2 minutes after the listening audio. */
export const LISTENING_REVIEW_PAD_MS = 120_000;

/** Backend `IeltsExamFlow.SECTION_MS` — reading and writing are 60 minutes. */
export const SECTION_MS = 3_600_000;

/** Backend `IeltsExamFlow.TRANSITION_MS` — the handoff card. */
export const TRANSITION_MS = 15_000;

/**
 * Remaining time from the server offset.
 * `fetchedAt` is `Date.now()` when the clock payload was received.
 * String timestamps throw. A non-number deadline returns 0.
 */
export function remainMs(clock: ExamClock, fetchedAt: number): number {
  if (typeof clock.serverNow !== 'number' || typeof fetchedAt !== 'number') {
    throw new Error('clock timestamps must be epoch ms');
  }
  const deadline =
    clock.section === 'transition'
      ? clock.transitionDeadline
      : clock.section === 'upload_wait'
        ? clock.uploadDeadline
        : clock.sectionDeadline;
  if (typeof deadline !== 'number') return 0;
  const offsetMs = clock.serverNow - fetchedAt;
  return deadline - (Date.now() + offsetMs);
}

/** No countdown until the server has written a numeric `startedAt`. */
export function countdownVisible(clock: ExamClock | null): boolean {
  return clock != null && typeof clock.startedAt === 'number' && clock.sealed !== true;
}

/** `mm:ss`. Minutes may exceed 59. Not a score. */
export function formatRemain(ms: number): string {
  const total = Number.isFinite(ms) ? Math.max(0, Math.floor(ms / 1000)) : 0;
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Nominal duration of the current section.
 *
 * Listening is fully derivable from the server clock. Reading/writing only
 * expose `sectionDeadline`, so their 60-minute length mirrors
 * `IeltsExamFlow.SECTION_MS`; keep the two values in sync.
 */
export function sectionTotalMs(clock: ExamClock | null): number | null {
  if (!clock) return null;
  const section = clock.section;
  if (section === 'transition') return TRANSITION_MS;
  if (section === 'listening' || section === 'listening_review') {
    if (typeof clock.sectionDeadline === 'number' && typeof clock.startedAt === 'number') {
      const total = clock.sectionDeadline - clock.startedAt;
      if (Number.isFinite(total) && total > 0) return total;
    }
    if (typeof clock.audioDurationMs === 'number' && clock.audioDurationMs > 0) {
      return clock.audioDurationMs + LISTENING_REVIEW_PAD_MS;
    }
    return null;
  }
  if (section === 'reading' || section === 'writing') return SECTION_MS;
  return null;
}

export interface SectionProgress {
  totalMs: number;
  remainMs: number;
  elapsedMs: number;
  percent: number;
}

/**
 * Elapsed fraction of the current section. Returns null when the clock is not
 * running or the total duration is unknown. Never divides by zero.
 */
export function sectionProgress(
  clock: ExamClock | null,
  fetchedAt: number | null,
): SectionProgress | null {
  if (!clock || fetchedAt == null || !countdownVisible(clock)) return null;
  const totalMs = sectionTotalMs(clock);
  if (totalMs == null || totalMs <= 0) return null;
  let remain: number;
  try {
    remain = remainMs(clock, fetchedAt);
  } catch {
    return null;
  }
  if (!Number.isFinite(remain)) return null;
  const clampedRemain = Math.min(totalMs, Math.max(0, remain));
  const elapsedMs = totalMs - clampedRemain;
  const percent = Math.min(100, Math.max(0, (elapsedMs / totalMs) * 100));
  return { totalMs, remainMs: clampedRemain, elapsedMs, percent };
}

/**
 * When the timer should start using the urgent color.
 * Listening turns urgent for the 2-minute review tail; reading/writing keep
 * the existing 10-minute warning; the transition is urgent in its last 5s.
 */
export function urgentThresholdMs(clock: ExamClock | null): number | null {
  if (!clock) return null;
  switch (clock.section) {
    case 'listening':
    case 'listening_review':
      return LISTENING_REVIEW_PAD_MS;
    case 'reading':
    case 'writing':
      return 600_000;
    case 'transition':
      return 5_000;
    default:
      return null;
  }
}
