import type { ExamClock } from './types';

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
