import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LISTENING_REVIEW_PAD_MS,
  SECTION_MS,
  TRANSITION_MS,
  countdownVisible,
  remainMs,
  sectionProgress,
  sectionTotalMs,
  urgentThresholdMs,
} from './clock';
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

describe('sectionTotalMs', () => {
  it('derives the listening total from startedAt and the section deadline', () => {
    const sample = clock({
      section: 'listening',
      startedAt: 100000,
      sectionDeadline: 100000 + 1_920_000,
      audioDurationMs: 1_800_000,
    });
    expect(sectionTotalMs(sample)).toBe(1_920_000);
  });

  it('falls back to audioDurationMs plus the review pad', () => {
    const sample = clock({
      section: 'listening_review',
      startedAt: null,
      sectionDeadline: null,
      audioDurationMs: 1_800_000,
    });
    expect(sectionTotalMs(sample)).toBe(1_800_000 + LISTENING_REVIEW_PAD_MS);
  });

  it('uses the fixed 60-minute length for reading and writing', () => {
    expect(sectionTotalMs(clock({ section: 'reading' }))).toBe(SECTION_MS);
    expect(sectionTotalMs(clock({ section: 'writing' }))).toBe(SECTION_MS);
  });

  it('uses the transition deadline length before the stale section deadline', () => {
    const sample = clock({
      section: 'transition',
      transitionDeadline: 130000,
      sectionDeadline: 999999,
    });
    expect(sectionTotalMs(sample)).toBe(TRANSITION_MS);
  });

  it('returns null when no total is knowable', () => {
    expect(sectionTotalMs(null)).toBeNull();
    expect(sectionTotalMs(clock({ section: null }))).toBeNull();
    expect(sectionTotalMs(clock({ section: 'upload_wait' }))).toBeNull();
    expect(
      sectionTotalMs(
        clock({
          section: 'listening',
          startedAt: null,
          sectionDeadline: null,
          audioDurationMs: null,
        }),
      ),
    ).toBeNull();
  });
});

describe('sectionProgress', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns elapsed time and a clamped percentage', () => {
    vi.spyOn(Date, 'now').mockReturnValue(100000);
    const sample = clock({
      section: 'listening',
      startedAt: 100000,
      sectionDeadline: 820000,
      serverNow: 100000,
    });
    const progress = sectionProgress(sample, 100000);
    expect(progress).not.toBeNull();
    expect(progress?.totalMs).toBe(720000);
    expect(progress?.remainMs).toBe(720000);
    expect(progress?.elapsedMs).toBe(0);
    expect(progress?.percent).toBe(0);

    vi.spyOn(Date, 'now').mockReturnValue(460000);
    const halfway = sectionProgress(sample, 100000);
    expect(halfway?.remainMs).toBe(360000);
    expect(halfway?.percent).toBe(50);
  });

  it('clamps negative remaining time to 100 percent', () => {
    vi.spyOn(Date, 'now').mockReturnValue(900000);
    const sample = clock({ section: 'reading', sectionDeadline: 160000, serverNow: 100000 });
    expect(sectionProgress(sample, 100000)?.percent).toBe(100);
  });

  it('clamps remaining above the total to 0 percent', () => {
    vi.spyOn(Date, 'now').mockReturnValue(100000);
    const sample = clock({
      section: 'reading',
      sectionDeadline: 100000 + SECTION_MS + 60_000,
      serverNow: 100000,
    });
    expect(sectionProgress(sample, 100000)?.percent).toBe(0);
  });

  it('returns null for a sealed, hidden, or invalid clock', () => {
    vi.spyOn(Date, 'now').mockReturnValue(100000);
    expect(sectionProgress(null, 100000)).toBeNull();
    expect(sectionProgress(clock({ sealed: true }), 100000)).toBeNull();
    expect(sectionProgress(clock({ startedAt: null }), 100000)).toBeNull();
    expect(sectionProgress(clock(), null)).toBeNull();
    expect(sectionProgress(clock({ serverNow: '100000' as unknown as number }), 100000)).toBeNull();
  });
});

describe('urgentThresholdMs', () => {
  it('uses the review tail, ten minutes, and five seconds per section', () => {
    expect(urgentThresholdMs(clock({ section: 'listening' }))).toBe(120_000);
    expect(urgentThresholdMs(clock({ section: 'listening_review' }))).toBe(120_000);
    expect(urgentThresholdMs(clock({ section: 'reading' }))).toBe(600_000);
    expect(urgentThresholdMs(clock({ section: 'writing' }))).toBe(600_000);
    expect(urgentThresholdMs(clock({ section: 'transition' }))).toBe(5_000);
    expect(urgentThresholdMs(clock({ section: null }))).toBeNull();
  });
});
