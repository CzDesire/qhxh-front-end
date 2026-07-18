import { describe, expect, it } from 'vitest';
import { getClassInEnterState } from './classin';

function isoOffset(ms: number) {
  return new Date(Date.now() + ms).toISOString();
}

describe('getClassInEnterState', () => {
  it('blocks when more than 15 minutes before start', () => {
    const state = getClassInEnterState({
      startTime: isoOffset(20 * 60_000),
      endTime: isoOffset(80 * 60_000),
      classinUrl: 'https://classin.example.com',
      status: 'scheduled',
    });
    expect(state.enterable).toBe(false);
    if (!state.enterable) expect(state.reason).toContain('15');
  });

  it('allows within 15 minutes window', () => {
    const state = getClassInEnterState({
      startTime: isoOffset(10 * 60_000),
      endTime: isoOffset(70 * 60_000),
      classinUrl: 'https://classin.example.com',
      status: 'scheduled',
    });
    expect(state.enterable).toBe(true);
  });

  it('blocks cancelled / no url', () => {
    expect(
      getClassInEnterState({
        startTime: isoOffset(0),
        endTime: isoOffset(3600_000),
        classinUrl: 'https://x.com',
        status: 'cancelled',
      }).enterable,
    ).toBe(false);

    expect(
      getClassInEnterState({
        startTime: isoOffset(0),
        endTime: isoOffset(3600_000),
        status: 'scheduled',
      }).enterable,
    ).toBe(false);
  });
});
