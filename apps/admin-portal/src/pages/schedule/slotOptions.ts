/** Booking snaps to the same 30-minute grid teachers use when publishing availability. */
export const SLOT_STEP_MINUTES = 30;

export function addMinutes(d: Date, minutes: number): Date {
  return new Date(d.getTime() + minutes * 60_000);
}

export function pad2(n: number) {
  return n.toString().padStart(2, '0');
}

export function formatHm(d: Date) {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatYmd(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Start times inside free windows that fit `durationMinutes`, aligned to `stepMinutes`.
 * Example: window 09:00–21:00 + 60 min → 09:00, 09:30, …, 20:00 (not the whole 09:00–21:00 block).
 */
export function listBookableStarts(
  windows: { start: Date; end: Date }[],
  durationMinutes: number,
  stepMinutes = SLOT_STEP_MINUTES,
): Date[] {
  if (durationMinutes <= 0 || stepMinutes <= 0) return [];
  const durationMs = durationMinutes * 60_000;
  const stepMs = stepMinutes * 60_000;
  const starts: Date[] = [];
  const seen = new Set<number>();

  for (const window of windows) {
    const dayStart = new Date(window.start);
    dayStart.setHours(0, 0, 0, 0);
    const origin = dayStart.getTime();
    let t = window.start.getTime();
    const rem = (((t - origin) % stepMs) + stepMs) % stepMs;
    if (rem !== 0) t += stepMs - rem;
    const last = window.end.getTime() - durationMs;
    for (; t <= last; t += stepMs) {
      if (!seen.has(t)) {
        seen.add(t);
        starts.push(new Date(t));
      }
    }
  }

  starts.sort((a, b) => a.getTime() - b.getTime());
  return starts;
}

export function periodLabel(start: Date, durationMinutes: number) {
  return `${formatHm(start)}–${formatHm(addMinutes(start, durationMinutes))}`;
}
