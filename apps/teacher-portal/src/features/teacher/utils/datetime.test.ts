import { describe, expect, it } from 'vitest';
import {
  applySlotRect,
  applyWorkdayPreset,
  copySlots,
  effectiveWindowsForDate,
  formatSlotSummary,
  hourRangeSlots,
  normalizeTod,
  slotIndexesToWindows,
  slotSetsEqual,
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

  it('paints a rectangle across days like Zoom/When2meet drag-select', () => {
    const keys = ['mon', 'tue', 'wed'];
    const added = applySlotRect(
      { mon: new Set(), tue: new Set(), wed: new Set() },
      {
        colKeys: keys,
        startCol: 0,
        startRow: 18,
        endCol: 2,
        endRow: 19,
        mode: 'add',
      },
    );
    expect([...added.mon].sort((a, b) => a - b)).toEqual([18, 19]);
    expect([...added.wed].sort((a, b) => a - b)).toEqual([18, 19]);
    expect(formatSlotSummary(added.mon)).toBe('09:00–10:00');

    const removed = applySlotRect(added, {
      colKeys: keys,
      startCol: 1,
      startRow: 18,
      endCol: 1,
      endRow: 18,
      mode: 'remove',
    });
    expect([...removed.tue]).toEqual([19]);
    expect(slotSetsEqual(removed.mon, added.mon)).toBe(true);
  });

  it('copies one day onto weekdays and fills a 9-21 workday preset', () => {
    const keys = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7'];
    const source = { d1: hourRangeSlots(9, 12), d2: new Set<number>(), d3: new Set<number>() };
    const copied = copySlots(source, 'd1', ['d2', 'd3']);
    expect(slotSetsEqual(copied.d2, hourRangeSlots(9, 12))).toBe(true);
    expect(formatSlotSummary(copied.d3)).toBe('09:00–12:00');

    const preset = applyWorkdayPreset(keys);
    expect(formatSlotSummary(preset.d1)).toBe('09:00–21:00');
    expect(formatSlotSummary(preset.d5)).toBe('09:00–21:00');
    expect(preset.d6.size).toBe(0);
    expect(preset.d7.size).toBe(0);
  });
});
