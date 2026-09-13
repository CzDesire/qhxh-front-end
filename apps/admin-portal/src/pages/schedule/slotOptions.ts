/** Booking snaps to the same 30-minute grid teachers use when publishing availability. */
export const SLOT_STEP_MINUTES = 30;
export const SLOTS_PER_DAY = (24 * 60) / SLOT_STEP_MINUTES;
export const MIN_LESSON_MINUTES = 30;
export const MAX_LESSON_MINUTES = 240;
export const DEFAULT_GRID_START_ROW = 14; // 07:00
export const DEFAULT_GRID_END_ROW = 44; // 22:00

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

export function minutesToTod(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

export function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function startOfWeek(base: Date) {
  const start = new Date(base);
  start.setHours(0, 0, 0, 0);
  const day = start.getDay() || 7;
  start.setDate(start.getDate() - day + 1);
  return start;
}

export function weekDates(base: Date) {
  const start = startOfWeek(base);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

export function addDays(base: Date, days: number) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

export function monthCells(anchor: Date) {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const start = startOfWeek(first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function parseLocal(value?: string | null): Date | null {
  if (!value) return null;
  const m = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (!m) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
}

export function formatLocal(d: Date) {
  return `${formatYmd(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:00`;
}

export function dayStart(day: Date) {
  const d = new Date(day);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function slotIndexFromDate(d: Date) {
  return Math.floor((d.getHours() * 60 + d.getMinutes()) / SLOT_STEP_MINUTES);
}

export function dateFromSlot(day: Date, index: number) {
  const d = dayStart(day);
  d.setMinutes(index * SLOT_STEP_MINUTES);
  return d;
}

export function durationMinutes(start: Date, end: Date) {
  return Math.round((end.getTime() - start.getTime()) / 60_000);
}

export interface TimeSpan {
  start: Date;
  end: Date;
}

export function windowContains(windows: TimeSpan[], start: Date, end: Date) {
  return windows.some(
    (w) => w.start.getTime() <= start.getTime() && end.getTime() <= w.end.getTime(),
  );
}

export function windowOverlaps(windows: TimeSpan[], start: Date, end: Date) {
  return windows.some(
    (w) => start.getTime() < w.end.getTime() && w.start.getTime() < end.getTime(),
  );
}

export function dateWindowsToSlotIndexes(windows: TimeSpan[], day: Date): Set<number> {
  const slots = new Set<number>();
  const from = dayStart(day);
  const to = addDays(from, 1);
  for (const window of windows) {
    if (window.end.getTime() <= from.getTime() || window.start.getTime() >= to.getTime()) continue;
    const start = window.start.getTime() < from.getTime() ? from : window.start;
    const end = window.end.getTime() > to.getTime() ? to : window.end;
    const startIdx = slotIndexFromDate(start);
    const endIdx =
      end.getTime() >= to.getTime()
        ? SLOTS_PER_DAY
        : Math.max(
            startIdx + 1,
            Math.ceil((end.getHours() * 60 + end.getMinutes()) / SLOT_STEP_MINUTES),
          );
    for (let i = startIdx; i < endIdx && i < SLOTS_PER_DAY; i++) slots.add(i);
  }
  return slots;
}

export function clampLessonSpan(startRow: number, endRow: number) {
  const lo = Math.min(startRow, endRow);
  const hi = Math.max(startRow, endRow);
  const maxSlots = MAX_LESSON_MINUTES / SLOT_STEP_MINUTES;
  if (hi - lo + 1 <= maxSlots) return { startRow: lo, endRow: hi };
  if (endRow >= startRow) {
    return { startRow, endRow: Math.min(SLOTS_PER_DAY - 1, startRow + maxSlots - 1) };
  }
  return { startRow: Math.max(0, startRow - maxSlots + 1), endRow: startRow };
}

export function selectionFromRows(day: Date, startRow: number, endRow: number): TimeSpan {
  const clamped = clampLessonSpan(startRow, endRow);
  return {
    start: dateFromSlot(day, clamped.startRow),
    end: dateFromSlot(day, clamped.endRow + 1),
  };
}

export function selectionFromClick(day: Date, startRow: number, duration: number): TimeSpan | null {
  const start = dateFromSlot(day, startRow);
  const end = addMinutes(start, duration);
  const midnight = addDays(dayStart(day), 1);
  if (end.getTime() > midnight.getTime()) return null;
  if (duration < MIN_LESSON_MINUTES || duration > MAX_LESSON_MINUTES) return null;
  return { start, end };
}

export function indexesOverlapping(span: TimeSpan, day: Date): Set<number> {
  return dateWindowsToSlotIndexes([span], day);
}

export interface LaneItem {
  startMs: number;
  endMs: number;
}

export interface BookedCell {
  index: number;
  label?: string;
}

export function bookedByDate(
  booked: {
    startTime?: string | null;
    endTime?: string | null;
    status?: string;
    studentName?: string;
    title?: string;
  }[],
  dates: Date[],
): { cells: Record<string, BookedCell[]>; spans: Record<string, TimeSpan[]> } {
  const cells: Record<string, BookedCell[]> = {};
  const spans: Record<string, TimeSpan[]> = {};
  for (const date of dates) {
    const ymd = formatYmd(date);
    cells[ymd] = [];
    spans[ymd] = [];
  }
  for (const item of booked) {
    if (item.status === 'cancelled') continue;
    const start = parseLocal(item.startTime);
    const end = parseLocal(item.endTime);
    if (!start || !end) continue;
    const ymd = formatYmd(start);
    if (!cells[ymd]) continue;
    const indexes = dateWindowsToSlotIndexes([{ start, end }], start);
    for (const index of indexes) {
      const studentLabel =
        'students' in item && Array.isArray((item as { students?: { name?: string }[] }).students)
          ? (item as { students?: { name?: string }[] }).students
              ?.map((s) => s.name)
              .filter(Boolean)
              .join('、')
          : item.studentName;
      cells[ymd].push({ index, label: studentLabel || item.title || '已有课' });
    }
    spans[ymd].push({ start, end });
  }
  return { cells, spans };
}

export function layoutLanes<T extends LaneItem>(
  items: T[],
): (T & { lane: number; laneCount: number })[] {
  const sorted = [...items].sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);
  const laneEnds: number[] = [];
  const placed: (T & { lane: number })[] = [];
  for (const item of sorted) {
    let lane = laneEnds.findIndex((end) => end <= item.startMs);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(item.endMs);
    } else {
      laneEnds[lane] = item.endMs;
    }
    placed.push({ ...item, lane });
  }
  const laneCount = Math.max(1, laneEnds.length);
  return placed.map((row) => ({ ...row, laneCount }));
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
