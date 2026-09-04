import { describe, expect, it } from 'vitest';
import { listBookableStarts, periodLabel } from './slotOptions';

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
