import { describe, expect, it } from 'vitest';
import { formatRelativeTime, parseDateTime } from './format';

describe('parseDateTime', () => {
  it('parses Plus datetime strings', () => {
    const d = parseDateTime('2026-09-01 08:30:00');
    expect(Number.isNaN(d.getTime())).toBe(false);
  });
});

describe('formatRelativeTime', () => {
  it('returns 刚刚 for sub-minute diffs', () => {
    const now = new Date('2026-09-01T08:30:00');
    expect(formatRelativeTime(now, now)).toBe('刚刚');
  });

  it('returns minutes then days', () => {
    const now = new Date('2026-09-01T08:30:00');
    expect(formatRelativeTime(new Date('2026-09-01T08:10:00'), now)).toBe('20 分钟前');
    expect(formatRelativeTime(new Date('2026-08-30T08:30:00'), now)).toBe('2 天前');
  });
});
