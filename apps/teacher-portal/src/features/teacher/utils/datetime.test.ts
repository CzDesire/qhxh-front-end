import { describe, expect, it } from 'vitest';
import {
  effectiveWindowsForDate,
  normalizeTod,
  slotIndexesToWindows,
  windowsToSlotIndexes,
} from './datetime';

describe('availability datetime', () => {
  it('normalizes HH:mm:ss', () => {
    expect(normalizeTod('09:00:00')).toBe('09:00');
  });

  it('roundtrips 24h slots including last half hour', () => {
    const slots = new Set([0, 1, 46, 47]);
    const windows = slotIndexesToWindows(1, slots);
    expect(windows).toEqual([
      { weekday: 1, startTod: '00:00', endTod: '01:00' },
      { weekday: 1, startTod: '23:00', endTod: '23:59' },
    ]);
    const back = windowsToSlotIndexes(windows);
    expect([...back].sort((a, b) => a - b)).toEqual([0, 1, 46, 47]);
  });

  it('applies extra and all-day block', () => {
    const monday = new Date(2026, 7, 17);
    const extra = effectiveWindowsForDate(
      monday,
      [{ weekday: 1, startTod: '09:00', endTod: '12:00' }],
      [{ date: '2026-08-17', kind: 'extra', startTod: '20:00', endTod: '22:00' }],
    );
    expect(extra.map((w) => `${w.startTod}-${w.endTod}`)).toEqual(['09:00-12:00', '20:00-22:00']);

    const blocked = effectiveWindowsForDate(
      monday,
      [{ weekday: 1, startTod: '09:00', endTod: '12:00' }],
      [{ date: '2026-08-17', kind: 'block', startTod: null, endTod: null }],
    );
    expect(blocked).toEqual([]);

    const override = effectiveWindowsForDate(
      monday,
      [{ weekday: 1, startTod: '09:00', endTod: '12:00' }],
      [
        { date: '2026-08-17', kind: 'block', startTod: null, endTod: null },
        { date: '2026-08-17', kind: 'extra', startTod: '14:00', endTod: '16:00' },
      ],
    );
    expect(override.map((w) => `${w.startTod}-${w.endTod}`)).toEqual(['14:00-16:00']);
  });
});
