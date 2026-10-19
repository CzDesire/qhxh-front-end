import { afterEach, describe, expect, it, vi } from 'vitest';
import { countdownVisible, remainMs } from './clock';
import type { ExamClock } from './types';

function clock(overrides: Partial<ExamClock> = {}): ExamClock {
  return {
    serverNow: 100000,
    status: 'in_progress',
    section: 'reading',
    sectionDeadline: 160000,
    transitionDeadline: null,
    nextSection: null,
    startedAt: 100000,
    playbackAckAt: 100000,
    uploadDeadline: null,
    audioDurationMs: null,
    audioPositionMs: null,
    playbackPhase: 'none',
    sealed: false,
    sessionEpoch: 1,
    submitReason: null,
    ...overrides,
  };
}

describe('remainMs', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('throws when serverNow is a string', () => {
    expect(() =>
      remainMs(clock({ serverNow: '1760752800000' as unknown as number }), 1760752800000),
    ).toThrow('clock timestamps must be epoch ms');
  });

  it('throws when fetchedAt is a string', () => {
    expect(() => remainMs(clock(), '100000' as unknown as number)).toThrow(
      'clock timestamps must be epoch ms',
    );
  });

  it('pulls remaining time back to the server clock after a local jump', () => {
    vi.spyOn(Date, 'now').mockReturnValue(100000);
    const first = clock({ serverNow: 100000, sectionDeadline: 160000 });
    expect(remainMs(first, 100000)).toBe(60000);

    vi.spyOn(Date, 'now').mockReturnValue(130000);
    expect(remainMs(first, 100000)).toBe(30000);

    const pulled = clock({ serverNow: 110000, sectionDeadline: 160000 });
    expect(remainMs(pulled, 130000)).toBe(50000);
  });

  it('uses transitionDeadline only while section is transition', () => {
    vi.spyOn(Date, 'now').mockReturnValue(100000);
    const sample = clock({
      section: 'transition',
      sectionDeadline: 999999,
      transitionDeadline: 130000,
      nextSection: 'reading',
    });
    expect(remainMs(sample, 100000)).toBe(30000);
  });

  it('uses uploadDeadline during upload_wait instead of sectionDeadline', () => {
    vi.spyOn(Date, 'now').mockReturnValue(100000);
    const sample = clock({
      section: 'upload_wait',
      sectionDeadline: 999999,
      uploadDeadline: 130000,
    });
    expect(remainMs(sample, 100000)).toBe(30000);
  });

  it('returns 0 when pending_playback has no numeric deadlines', () => {
    vi.spyOn(Date, 'now').mockReturnValue(100000);
    const sample = clock({
      status: 'pending_playback',
      section: null,
      sectionDeadline: null,
      transitionDeadline: null,
      startedAt: null,
      playbackAckAt: null,
      playbackPhase: 'none',
    });
    expect(remainMs(sample, 100000)).toBe(0);
  });
});

describe('countdownVisible', () => {
  it('stays hidden until startedAt is a number', () => {
    expect(countdownVisible(null)).toBe(false);
    expect(countdownVisible(clock({ startedAt: null }))).toBe(false);
    expect(countdownVisible(clock({ startedAt: '1760752800000' as unknown as number }))).toBe(
      false,
    );
    expect(countdownVisible(clock({ startedAt: 100000 }))).toBe(true);
    expect(countdownVisible(clock({ startedAt: 100000, sealed: true }))).toBe(false);
  });
});
