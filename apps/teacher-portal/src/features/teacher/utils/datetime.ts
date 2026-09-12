/** Parse backend `yyyy-MM-dd HH:mm:ss` or ISO into a local Date. */
export function parseLocalDateTime(value?: string | null): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (match) {
    return new Date(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
      Number(match[4]),
      Number(match[5]),
      Number(match[6] || 0),
    );
  }
  const d = new Date(trimmed);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatTod(d: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatYmd(d: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatLocalDateTime(d: Date): string {
  return `${formatYmd(d)} ${formatTod(d)}:00`.replace(/:00:00$/, ':00:00');
}

export function weekdayOf(d: Date): number {
  return d.getDay() === 0 ? 7 : d.getDay();
}

export function startOfWeek(base: Date): Date {
  const start = new Date(base);
  start.setHours(0, 0, 0, 0);
  const day = start.getDay() || 7;
  start.setDate(start.getDate() - day + 1);
  return start;
}

export function weekDates(base: Date): Date[] {
  const start = startOfWeek(base);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

export function normalizeTod(tod?: string | null): string {
  if (!tod) return '';
  const match = String(tod)
    .trim()
    .match(/^(\d{1,2}):(\d{2})/);
  if (!match) return String(tod);
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

export function todToMinutes(tod: string): number {
  const normalized = normalizeTod(tod);
  if (normalized === '24:00' || normalized === '23:59') {
    return normalized === '24:00' ? 24 * 60 : 23 * 60 + 59;
  }
  const [h, m] = normalized.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTod(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export function mergeRulesOnDay(
  rules: { weekday: number; startTod: string; endTod: string }[],
): { weekday: number; startTod: string; endTod: string }[] {
  const byDay = new Map<number, { start: number; end: number }[]>();
  for (const rule of rules) {
    const list = byDay.get(rule.weekday) || [];
    list.push({ start: todToMinutes(rule.startTod), end: todToMinutes(rule.endTod) });
    byDay.set(rule.weekday, list);
  }
  const out: { weekday: number; startTod: string; endTod: string }[] = [];
  for (const [weekday, segs] of byDay) {
    segs.sort((a, b) => a.start - b.start);
    const merged: { start: number; end: number }[] = [];
    for (const seg of segs) {
      const last = merged[merged.length - 1];
      if (last && seg.start <= last.end) {
        last.end = Math.max(last.end, seg.end);
      } else {
        merged.push({ ...seg });
      }
    }
    for (const seg of merged) {
      out.push({ weekday, startTod: minutesToTod(seg.start), endTod: minutesToTod(seg.end) });
    }
  }
  return out.sort(
    (a, b) => a.weekday - b.weekday || todToMinutes(a.startTod) - todToMinutes(b.startTod),
  );
}

export const SLOT_MINUTES = 30;
export const SLOTS_PER_DAY = (24 * 60) / SLOT_MINUTES;

export function slotToRange(index: number): { startTod: string; endTod: string } {
  const start = index * SLOT_MINUTES;
  const end = start + SLOT_MINUTES;
  return {
    startTod: minutesToTod(start),
    endTod: end >= 24 * 60 ? '23:59' : minutesToTod(end),
  };
}

export function displayEndTod(endTod: string): string {
  const n = normalizeTod(endTod);
  return n === '23:59' ? '24:00' : n;
}

export function windowsToSlotIndexes(windows: { startTod: string; endTod: string }[]): Set<number> {
  const slots = new Set<number>();
  for (const window of windows) {
    const start = todToMinutes(window.startTod);
    let end = todToMinutes(window.endTod);
    if (normalizeTod(window.endTod) === '23:59') end = 24 * 60;
    for (let minute = start; minute < end; minute += SLOT_MINUTES) {
      const index = Math.floor(minute / SLOT_MINUTES);
      if (index >= 0 && index < SLOTS_PER_DAY) slots.add(index);
    }
  }
  return slots;
}

export function slotIndexesToWindows(
  weekday: number,
  slots: Iterable<number>,
): { weekday: number; startTod: string; endTod: string }[] {
  const ordered = [...new Set(slots)]
    .filter((i) => i >= 0 && i < SLOTS_PER_DAY)
    .sort((a, b) => a - b);
  const ranges: { weekday: number; startTod: string; endTod: string }[] = [];
  let runStart: number | null = null;
  let prev = -2;
  const flush = (endIndex: number) => {
    if (runStart == null) return;
    const start = runStart * SLOT_MINUTES;
    const end = (endIndex + 1) * SLOT_MINUTES;
    ranges.push({
      weekday,
      startTod: minutesToTod(start),
      endTod: end >= 24 * 60 ? '23:59' : minutesToTod(end),
    });
  };
  for (const index of ordered) {
    if (runStart == null) {
      runStart = index;
    } else if (index !== prev + 1) {
      flush(prev);
      runStart = index;
    }
    prev = index;
  }
  if (runStart != null) flush(prev);
  return ranges;
}

export function toggleSlotIndexes(slots: Set<number>, index: number): Set<number> {
  const next = new Set(slots);
  if (next.has(index)) next.delete(index);
  else next.add(index);
  return next;
}

export function monthCells(anchor: Date): Date[] {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const start = startOfWeek(first);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

export function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function effectiveWindowsForDate(
  date: Date,
  rules: { weekday: number; startTod: string; endTod: string }[],
  exceptions: { date: string; kind: string; startTod?: string | null; endTod?: string | null }[],
): { startTod: string; endTod: string }[] {
  const weekday = weekdayOf(date);
  const ymd = formatYmd(date);
  const slots = windowsToSlotIndexes(
    rules
      .filter((r) => Number(r.weekday) === weekday)
      .map((r) => ({
        startTod: normalizeTod(r.startTod),
        endTod: normalizeTod(r.endTod),
      })),
  );
  const dayEx = exceptions.filter((ex) => ex.date === ymd);
  for (const ex of dayEx) {
    if (ex.kind !== 'block') continue;
    const range =
      ex.startTod && ex.endTod
        ? [{ startTod: normalizeTod(ex.startTod), endTod: normalizeTod(ex.endTod) }]
        : [{ startTod: '00:00', endTod: '23:59' }];
    windowsToSlotIndexes(range).forEach((i) => slots.delete(i));
  }
  for (const ex of dayEx) {
    if (ex.kind !== 'extra') continue;
    const range =
      ex.startTod && ex.endTod
        ? [{ startTod: normalizeTod(ex.startTod), endTod: normalizeTod(ex.endTod) }]
        : [{ startTod: '00:00', endTod: '23:59' }];
    windowsToSlotIndexes(range).forEach((i) => slots.add(i));
  }
  return slotIndexesToWindows(weekday, slots);
}

export function hasDayOverride(
  date: string,
  exceptions: { date: string; reason?: string; kind: string }[],
): boolean {
  return exceptions.some(
    (ex) => ex.date === date && (ex.reason === 'day-override' || ex.kind === 'block'),
  );
}

export type SlotMap = Record<string, Set<number>>;

export function hourRangeSlots(startHour: number, endHour: number): Set<number> {
  const start = Math.max(0, Math.floor((startHour * 60) / SLOT_MINUTES));
  const end = Math.min(SLOTS_PER_DAY, Math.ceil((endHour * 60) / SLOT_MINUTES));
  const set = new Set<number>();
  for (let i = start; i < end; i++) set.add(i);
  return set;
}

export function slotSetsEqual(a?: Iterable<number> | null, b?: Iterable<number> | null): boolean {
  const aa = a instanceof Set ? a : new Set(a || []);
  const bb = b instanceof Set ? b : new Set(b || []);
  if (aa.size !== bb.size) return false;
  for (const v of aa) if (!bb.has(v)) return false;
  return true;
}

export function cloneSlotMap(value: SlotMap): SlotMap {
  const next: SlotMap = {};
  for (const [key, slots] of Object.entries(value)) {
    next[key] = new Set(slots);
  }
  return next;
}

export function copySlots(value: SlotMap, fromKey: string, toKeys: string[]): SlotMap {
  const source = new Set(value[fromKey] || []);
  const next = cloneSlotMap(value);
  for (const key of toKeys) next[key] = new Set(source);
  return next;
}

export function applyWorkdayPreset(keys: string[], startHour = 9, endHour = 21): SlotMap {
  const work = hourRangeSlots(startHour, endHour);
  const next: SlotMap = {};
  keys.forEach((key, index) => {
    next[key] = index < 5 ? new Set(work) : new Set();
  });
  return next;
}

export interface SlotRect {
  colKeys: string[];
  startCol: number;
  startRow: number;
  endCol: number;
  endRow: number;
  mode: 'add' | 'remove';
}

export function applySlotRect(value: SlotMap, rect: SlotRect): SlotMap {
  const c0 = Math.min(rect.startCol, rect.endCol);
  const c1 = Math.max(rect.startCol, rect.endCol);
  const r0 = Math.min(rect.startRow, rect.endRow);
  const r1 = Math.max(rect.startRow, rect.endRow);
  const next = cloneSlotMap(value);
  for (let c = c0; c <= c1; c++) {
    const key = rect.colKeys[c];
    if (!key) continue;
    const set = new Set(next[key] || []);
    for (let r = r0; r <= r1; r++) {
      if (r < 0 || r >= SLOTS_PER_DAY) continue;
      if (rect.mode === 'add') set.add(r);
      else set.delete(r);
    }
    next[key] = set;
  }
  return next;
}

export function formatSlotSummary(slots?: Iterable<number> | null): string {
  const windows = slotIndexesToWindows(1, slots || []);
  if (windows.length === 0) return '全天不可约';
  return windows.map((w) => `${w.startTod}–${displayEndTod(w.endTod)}`).join('、');
}

export function addDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}
