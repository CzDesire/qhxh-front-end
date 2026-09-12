import { describe, expect, it } from 'vitest';
import {
  bookedByDate,
  clampLessonSpan,
  dateWindowsToSlotIndexes,
  layoutLanes,
  listBookableStarts,
  periodLabel,
  selectionFromClick,
  selectionFromRows,
  windowContains,
  windowOverlaps,
} from './slotOptions';

function at(h: number, m = 0) {
  return new Date(2026, 7, 20, h, m, 0, 0);
}

describe('listBookableStarts', () => {
  it('splits a 09:00–21:00 window into 60-minute starts, not one full-range option', () => {
    const starts = listBookableStarts([{ start: at(9), end: at(21) }], 60);
    expect(periodLabel(starts[0], 60)).toBe('09:00–10:00');
    expect(periodLabel(starts[starts.length - 1], 60)).toBe('20:00–21:00');
    expect(starts).toHaveLength(23);
    expect(
      starts.some((s) => s.getHours() === 9 && s.getMinutes() === 0 && starts.length === 1),
    ).toBe(false);
  });

  it('includes a start only when the whole duration fits', () => {
    expect(listBookableStarts([{ start: at(9), end: at(10) }], 60)).toEqual([at(9)]);
    expect(listBookableStarts([{ start: at(9), end: at(10) }], 90)).toEqual([]);
  });

  it('keeps disjoint free windows separate', () => {
    const starts = listBookableStarts(
      [
        { start: at(9), end: at(12) },
        { start: at(14), end: at(16) },
      ],
      60,
    );
    expect(starts.map((s) => periodLabel(s, 60))).toEqual([
      '09:00–10:00',
      '09:30–10:30',
      '10:00–11:00',
      '10:30–11:30',
      '11:00–12:00',
      '14:00–15:00',
      '14:30–15:30',
      '15:00–16:00',
    ]);
  });

  it('snaps an unaligned window start up to the 30-minute grid', () => {
    const starts = listBookableStarts([{ start: at(9, 15), end: at(12) }], 60);
    expect(starts.map((s) => periodLabel(s, 60))).toEqual([
      '09:30–10:30',
      '10:00–11:00',
      '10:30–11:30',
      '11:00–12:00',
    ]);
  });
});

describe('booking grid helpers', () => {
  const day = new Date(2026, 7, 20);

  it('maps a free window onto 30-minute slot indexes', () => {
    const slots = dateWindowsToSlotIndexes([{ start: at(9), end: at(12) }], day);
    expect([...slots].sort((a, b) => a - b)).toEqual(Array.from({ length: 6 }, (_, i) => 18 + i));
  });

  it('detects a selection fully inside available windows vs force-needed', () => {
    const windows = [{ start: at(9), end: at(12) }];
    expect(windowContains(windows, at(9), at(10))).toBe(true);
    expect(windowContains(windows, at(11), at(13))).toBe(false);
    expect(windowOverlaps(windows, at(11, 30), at(13))).toBe(true);
  });

  it('builds a drag selection clamped to 4 hours', () => {
    const span = selectionFromRows(day, 18, 40);
    expect(span.start.getHours()).toBe(9);
    expect(span.end.getHours()).toBe(13);
    const clamped = clampLessonSpan(18, 40);
    expect(clamped.endRow - clamped.startRow + 1).toBe(8);
  });

  it('clicking a slot uses the chosen duration and rejects crossing midnight', () => {
    const ok = selectionFromClick(day, 20, 45);
    expect(ok).not.toBeNull();
    expect(ok!.end.getHours()).toBe(10);
    expect(ok!.end.getMinutes()).toBe(45);
    expect(selectionFromClick(day, 47, 60)).toBeNull();
  });

  it('packs overlapping calendar events into lanes', () => {
    const laid = layoutLanes([
      { id: 1, startMs: 1, endMs: 4 },
      { id: 2, startMs: 2, endMs: 5 },
      { id: 3, startMs: 4, endMs: 6 },
    ]);
    expect(laid.find((x) => x.id === 1)?.lane).toBe(0);
    expect(laid.find((x) => x.id === 2)?.lane).toBe(1);
    expect(laid.find((x) => x.id === 3)?.lane).toBe(0);
    expect(laid[0].laneCount).toBe(2);
  });

  it('splits booked lessons onto the day grid and skips cancelled ones', () => {
    const mapped = bookedByDate(
      [
        {
          startTime: '2026-08-20 14:00:00',
          endTime: '2026-08-20 15:00:00',
          studentName: '小明',
          status: 'scheduled',
        },
        {
          startTime: '2026-08-20 16:00:00',
          endTime: '2026-08-20 17:00:00',
          status: 'cancelled',
        },
      ],
      [day],
    );
    expect(mapped.cells['2026-08-20'].map((c) => c.index)).toEqual([28, 29]);
    expect(mapped.spans['2026-08-20']).toHaveLength(1);
  });
});
