import { describe, expect, it } from 'vitest';
import type {
  ExamClock,
  ExamSpeakingPart,
  ExamSpeakingQuestion,
  ExamSpeakingState,
} from '@qhxh/ielts-exam';
import {
  EARLY_STOP_MIN_MS,
  PART2_LONG_TURN_ID,
  PART2_PREP_MS,
  PART2_SPEAK_MS,
  PART_ADVANCE_MIN_MS,
  SPEAKING_PAIRING_WINDOW_MS,
  UNDO_WINDOW_MS,
  canArmUndo,
  elapsedSinceEntered,
  filterPairingCandidates,
  findSpeakingQuestion,
  firstSpeakingStep,
  isSpeakingRecordingSection,
  isSpeakingTimedSection,
  isSpeakingCaptureSection,
  pickSpeakingMimeType,
  speakingAudioFileName,
  speakingCapMs,
  speakingPart2Present,
  speakingQuestionForSection,
  speakingRemainMs,
  speakingSetupReady,
  speakingStartChoice,
  SPEAKING_UNLINKED,
  type SpeakingPairingCandidate,
} from './speaking';

const DAY_MS = 24 * 60 * 60 * 1000;

function clock(overrides: Partial<ExamClock> = {}): ExamClock {
  return {
    serverNow: 1_000_000,
    status: 'in_progress',
    section: 'part1',
    sectionDeadline: 1_060_000,
    transitionDeadline: null,
    nextSection: null,
    startedAt: 1_000_000,
    playbackAckAt: 1_000_000,
    uploadDeadline: null,
    audioDurationMs: null,
    audioPositionMs: null,
    playbackPhase: 'none',
    sealed: false,
    sessionEpoch: 7,
    submitReason: null,
    ...overrides,
  };
}

function question(
  questionId: string,
  qNo: number,
  overrides: Partial<ExamSpeakingQuestion> = {},
): ExamSpeakingQuestion {
  return {
    questionId,
    qNo,
    qType: 'speaking',
    stem: '',
    maxSeconds: 40,
    audio: { url: `https://example.test/${questionId}.m4a`, expiresInSec: 14400 },
    ...overrides,
  };
}

function part(
  partNo: 1 | 2 | 3,
  questions: ExamSpeakingQuestion[] = [],
  extras: Partial<ExamSpeakingPart> = {},
): ExamSpeakingPart {
  return {
    partKey: `speaking-part-${partNo}`,
    skill: 'speaking',
    part: partNo,
    title: `Part ${partNo}`,
    groups:
      questions.length > 0
        ? [
            {
              groupKey: `group-${partNo}`,
              from: questions[0]?.qNo ?? null,
              to: questions[questions.length - 1]?.qNo ?? null,
              qType: 'speaking',
              instruction: null,
              options: [],
              questions,
            },
          ]
        : [],
    ...extras,
  };
}

function paper(
  parts: ExamSpeakingPart[],
  speaking: Partial<ExamSpeakingState> = {},
  overrides: Partial<Omit<ExamSpeakingPaperShape, 'parts' | 'speaking'>> = {},
): ExamSpeakingPaperShape {
  return {
    attemptId: 'attempt-1',
    kind: 'speaking',
    staff: false,
    sessionEpoch: 7,
    clock: clock(),
    speaking: {
      section: null,
      sectionEnteredAt: null,
      currentQuestionId: null,
      prepSeconds: 60,
      speakMaxSeconds: 120,
      ...speaking,
    },
    parts,
    ...overrides,
  };
}

interface ExamSpeakingPaperShape {
  attemptId: string;
  kind: 'speaking';
  staff: boolean;
  sessionEpoch: number;
  clock: ExamClock;
  speaking: ExamSpeakingState;
  parts: ExamSpeakingPart[];
}

describe('speaking constants', () => {
  it('matches the server-side windows', () => {
    expect(PART2_PREP_MS).toBe(60_000);
    expect(PART2_SPEAK_MS).toBe(120_000);
    expect(PART_ADVANCE_MIN_MS).toBe(5_000);
    expect(UNDO_WINDOW_MS).toBe(3_000);
    expect(EARLY_STOP_MIN_MS).toBe(60_000);
    expect(SPEAKING_PAIRING_WINDOW_MS).toBe(7 * DAY_MS);
    expect(PART2_LONG_TURN_ID).toBe('0');
  });
});

describe('filterPairingCandidates', () => {
  const now = 1_760_000_000_000;
  const base: SpeakingPairingCandidate = {
    attemptId: 'base',
    setId: '42',
    kind: 'lrw',
    status: 'submitted',
    submittedAt: now - 1_000,
    voidReason: null,
  };

  it('keeps recent, submitted, non-voided LRW attempts of the same set', () => {
    const rows: SpeakingPairingCandidate[] = [
      { ...base, attemptId: 'submitted' },
      { ...base, attemptId: 'scoring', status: 'scoring' },
      { ...base, attemptId: 'scored', status: 'scored' },
      { ...base, attemptId: 'failed', status: 'score_failed' },
      { ...base, attemptId: 'seven-days', submittedAt: now - 7 * DAY_MS },
      { ...base, attemptId: 'slight-future', submittedAt: now + 5 * 60_000 },
    ];
    expect(filterPairingCandidates(rows, '42', now).map((row) => row.attemptId)).toEqual([
      'submitted',
      'scoring',
      'scored',
      'failed',
      'seven-days',
      'slight-future',
    ]);
  });

  it('drops in-progress, voided, wrong-kind, wrong-set, undated, and old rows', () => {
    const rows: SpeakingPairingCandidate[] = [
      { ...base, attemptId: 'in-progress', status: 'in_progress' },
      { ...base, attemptId: 'pending', status: 'pending_playback' },
      { ...base, attemptId: 'voided', status: 'voided' },
      { ...base, attemptId: 'void-reason', voidReason: '违规' },
      { ...base, attemptId: 'speaking', kind: 'speaking' },
      { ...base, attemptId: 'other-set', setId: '43' },
      { ...base, attemptId: 'undated', submittedAt: null },
      { ...base, attemptId: 'too-old', submittedAt: now - 7 * DAY_MS - 1 },
      { ...base, attemptId: 'future', submittedAt: now + 5 * 60_000 + 1 },
    ];
    expect(filterPairingCandidates(rows, '42', now)).toEqual([]);
  });
});

describe('firstSpeakingStep', () => {
  it('starts with the first Part 1 question', () => {
    const step = firstSpeakingStep(
      paper([part(1, [question('101', 1), question('102', 2)]), part(2)]),
    );
    expect(step.kind).toBe('question');
    if (step.kind === 'question') expect(step.question.questionId).toBe('101');
  });

  it('ignores a stray long-turn row in Part 1', () => {
    const step = firstSpeakingStep(paper([part(1, [question('0', 0), question('101', 1)])]));
    expect(step.kind).toBe('question');
    if (step.kind === 'question') expect(step.question.questionId).toBe('101');
  });

  it('enters Part 2 prep when there is no Part 1 question', () => {
    const step = firstSpeakingStep(
      paper([part(2, [], { cueCard: { topic: 'A journey', prompts: ['where', 'why'] } })]),
    );
    expect(step).toEqual({ kind: 'prep' });
  });

  it('falls through to Part 3, then direct start', () => {
    const part3 = firstSpeakingStep(paper([part(3, [question('301', 1)])]));
    expect(part3.kind).toBe('question');
    if (part3.kind === 'question') expect(part3.question.questionId).toBe('301');
    expect(firstSpeakingStep(paper([]))).toEqual({ kind: 'direct' });
  });
});

describe('speakingPart2Present', () => {
  it('detects a cue card or a long-turn question', () => {
    expect(
      speakingPart2Present(paper([part(2, [], { cueCard: { topic: 'T', prompts: [] } })])),
    ).toBe(true);
    expect(speakingPart2Present(paper([part(2, [question('0', 0)])]))).toBe(true);
    expect(speakingPart2Present(paper([part(2)]))).toBe(false);
    expect(speakingPart2Present(paper([part(1, [question('1', 1)])]))).toBe(false);
  });
});

describe('speakingQuestionForSection', () => {
  const p = paper([
    part(1, [question('101', 1), question('102', 2)]),
    part(2, [question('201', 3), question('0', 0)]),
    part(3, [question('301', 1)]),
  ]);

  it('uses the long turn row in part2_speak', () => {
    expect(speakingQuestionForSection(p, 'part2_speak', null)?.questionId).toBe('0');
  });

  it('falls back to the first Part 2 question for part2_speak', () => {
    const noLongTurn = paper([part(2, [question('201', 3), question('202', 4)])]);
    expect(speakingQuestionForSection(noLongTurn, 'part2_speak', null)?.questionId).toBe('201');
  });

  it('follows currentQuestionId in recording sections', () => {
    expect(speakingQuestionForSection(p, 'part1', '102')?.questionId).toBe('102');
    expect(speakingQuestionForSection(p, 'part2_followup', '201')?.questionId).toBe('201');
    expect(speakingQuestionForSection(p, 'part3', '301')?.questionId).toBe('301');
    expect(speakingQuestionForSection(p, 'part1', 'missing')).toBeNull();
  });

  it('returns null while preparing and outside speaking sections', () => {
    expect(speakingQuestionForSection(p, 'part2_prep', null)).toBeNull();
    expect(speakingQuestionForSection(p, 'upload_wait', null)).toBeNull();
  });
});

describe('findSpeakingQuestion', () => {
  it('searches every part', () => {
    const p = paper([part(1, [question('101', 1)]), part(3, [question('301', 1)])]);
    expect(findSpeakingQuestion(p, '301')?.qNo).toBe(1);
    expect(findSpeakingQuestion(p, 'missing')).toBeNull();
    expect(findSpeakingQuestion(null, '301')).toBeNull();
    expect(findSpeakingQuestion(p, null)).toBeNull();
  });
});

describe('speakingCapMs', () => {
  const p = paper([], { prepSeconds: 60, speakMaxSeconds: 120 });

  it('uses the server-owned Part 2 durations', () => {
    expect(speakingCapMs(p, 'part2_prep', null)).toBe(60_000);
    expect(speakingCapMs(p, 'part2_speak', null)).toBe(120_000);
  });

  it('uses min(question.maxSeconds, fallback) for Part 1/3', () => {
    expect(speakingCapMs(p, 'part1', question('1', 1, { maxSeconds: 45 }))).toBe(45_000);
    expect(speakingCapMs(p, 'part3', question('2', 1, { maxSeconds: 0 }))).toBe(120_000);
    expect(speakingCapMs(p, 'part2_followup', question('3', 1))).toBe(40_000);
  });

  it('has no cap outside timed speaking sections', () => {
    expect(speakingCapMs(p, 'upload_wait', null)).toBeUndefined();
  });
});

describe('speakingRemainMs', () => {
  it('projects the server offset and applies the stage cap', () => {
    const sample = clock({ serverNow: 100_000, sectionDeadline: 160_000 });
    expect(speakingRemainMs(sample, 100_000, 100_000)).toBe(60_000);
    expect(speakingRemainMs(sample, 100_000, 130_000)).toBe(30_000);
    expect(speakingRemainMs(sample, 100_000, 130_000, 20_000)).toBe(20_000);
    expect(speakingRemainMs(sample, 100_000, 200_000)).toBe(0);
  });

  it('uses uploadDeadline in upload_wait', () => {
    const sample = clock({
      serverNow: 100_000,
      section: 'upload_wait',
      sectionDeadline: 999_999,
      uploadDeadline: 160_000,
    });
    expect(speakingRemainMs(sample, 100_000, 100_000)).toBe(60_000);
  });

  it('returns null for non-numeric or missing times', () => {
    const sample = clock({ serverNow: 100_000, sectionDeadline: 160_000 });
    expect(speakingRemainMs(sample, null, 100_000)).toBeNull();
    expect(
      speakingRemainMs(clock({ sectionDeadline: '160000' as unknown as number }), 100_000, 100_000),
    ).toBeNull();
    expect(
      speakingRemainMs(clock({ serverNow: '100000' as unknown as number }), 100_000, 100_000),
    ).toBeNull();
    expect(speakingRemainMs(null, 100_000, 100_000)).toBeNull();
  });
});

describe('elapsedSinceEntered', () => {
  it('uses sectionEnteredAt and the server offset', () => {
    const sample = clock({ serverNow: 100_000 });
    expect(elapsedSinceEntered(sample, 100_000, 103_000, 100_000)).toBe(3_000);
    const advanced = clock({ serverNow: 110_000 });
    expect(elapsedSinceEntered(advanced, 130_000, 131_000, 100_000)).toBe(11_000);
  });

  it('clamps a browser clock that trails the server to zero', () => {
    const sample = clock({ serverNow: 100_000 });
    expect(elapsedSinceEntered(sample, 100_000, 99_000, 100_000)).toBe(0);
  });

  it('returns null when the server sent no sectionEnteredAt', () => {
    expect(elapsedSinceEntered(clock(), 100_000, 103_000, null)).toBeNull();
    expect(elapsedSinceEntered(clock(), null, 103_000, 100_000)).toBeNull();
    expect(elapsedSinceEntered(null, 100_000, 103_000, 100_000)).toBeNull();
  });
});

describe('canArmUndo', () => {
  const p = paper([
    part(1, [question('101', 1), question('102', 2)]),
    part(2, [question('201', 3), question('0', 0)]),
    part(3, [question('301', 1), question('302', 2)]),
  ]);

  it('allows Part 2 speak and follow-up unconditionally', () => {
    expect(canArmUndo(p, 'part2_speak', null)).toBe(true);
    expect(canArmUndo(p, 'part2_followup', null)).toBe(true);
  });

  it('requires a previous question in Part 1/3', () => {
    expect(canArmUndo(p, 'part1', '101')).toBe(false);
    expect(canArmUndo(p, 'part1', '102')).toBe(true);
    expect(canArmUndo(p, 'part1', null)).toBe(false);
    expect(canArmUndo(p, 'part3', '301')).toBe(false);
    expect(canArmUndo(p, 'part3', '302')).toBe(true);
    expect(canArmUndo(p, 'part3', 'missing')).toBe(false);
  });

  it('does not arm undo in prep or upload sections', () => {
    expect(canArmUndo(p, 'part2_prep', null)).toBe(false);
    expect(canArmUndo(p, 'upload_wait', null)).toBe(false);
    expect(canArmUndo(null, 'part1', '102')).toBe(false);
  });
});

describe('section helpers', () => {
  it('separates recording sections from timed non-recording sections', () => {
    expect(isSpeakingRecordingSection('part1')).toBe(true);
    expect(isSpeakingRecordingSection('part2_followup')).toBe(true);
    expect(isSpeakingRecordingSection('part3')).toBe(true);
    expect(isSpeakingRecordingSection('part2_prep')).toBe(false);
    expect(isSpeakingRecordingSection('part2_speak')).toBe(false);
    expect(isSpeakingRecordingSection('upload_wait')).toBe(false);

    expect(isSpeakingTimedSection('part2_prep')).toBe(true);
    expect(isSpeakingTimedSection('part2_speak')).toBe(true);
    expect(isSpeakingTimedSection('part1')).toBe(true);
    expect(isSpeakingTimedSection('upload_wait')).toBe(false);
  });

  it('captures part2_speak even though part_advance is not allowed there', () => {
    expect(isSpeakingCaptureSection('part2_speak')).toBe(true);
    expect(isSpeakingCaptureSection('part1')).toBe(true);
    expect(isSpeakingCaptureSection('part2_followup')).toBe(true);
    expect(isSpeakingCaptureSection('part3')).toBe(true);
    expect(isSpeakingCaptureSection('part2_prep')).toBe(false);
    expect(isSpeakingCaptureSection('upload_wait')).toBe(false);
  });
});

describe('pickSpeakingMimeType', () => {
  it('prefers webm/opus, then webm, then mp4', () => {
    const all = () => true;
    expect(pickSpeakingMimeType(all)).toBe('audio/webm;codecs=opus');
    expect(pickSpeakingMimeType((type) => type === 'audio/webm' || type === 'audio/mp4')).toBe(
      'audio/webm',
    );
    expect(pickSpeakingMimeType((type) => type === 'audio/mp4')).toBe('audio/mp4');
    expect(pickSpeakingMimeType(() => false)).toBeNull();
  });

  it('returns null when isTypeSupported is missing or throws', () => {
    expect(pickSpeakingMimeType(null)).toBeNull();
    expect(pickSpeakingMimeType(undefined)).toBeNull();
    expect(
      pickSpeakingMimeType(() => {
        throw new Error('nope');
      }),
    ).toBeNull();
  });
});

describe('speakingAudioFileName', () => {
  it('builds a safe filename from the question id and MIME type', () => {
    expect(speakingAudioFileName('0', 'audio/webm;codecs=opus')).toBe('speaking-0.webm');
    expect(speakingAudioFileName('q 1/2', 'audio/mp4')).toBe('speaking-q12.m4a');
    expect(speakingAudioFileName('', 'audio/ogg;codecs=opus')).toBe('speaking-q.ogg');
    expect(speakingAudioFileName('9', 'audio/mpeg')).toBe('speaking-9.mp3');
    expect(speakingAudioFileName('9', '')).toBe('speaking-9.webm');
  });
});

describe('speakingSetupReady', () => {
  const ready = {
    consentAccepted: true,
    pairingChoice: '__unlinked__',
    testConfirmed: true,
    supported: true,
    candidatesLoaded: true,
    starting: false,
  };

  it('requires consent, pairing, test, support, and loaded candidates', () => {
    expect(speakingSetupReady(ready)).toBe(true);
    expect(speakingSetupReady({ ...ready, consentAccepted: false })).toBe(false);
    expect(speakingSetupReady({ ...ready, pairingChoice: '   ' })).toBe(false);
    expect(speakingSetupReady({ ...ready, testConfirmed: false })).toBe(false);
    expect(speakingSetupReady({ ...ready, supported: false })).toBe(false);
    expect(speakingSetupReady({ ...ready, candidatesLoaded: false })).toBe(false);
    expect(speakingSetupReady({ ...ready, starting: true })).toBe(false);
  });
});

describe('speakingStartChoice', () => {
  it('sends confirmUnlinked for the no-LRW path and a link otherwise', () => {
    expect(speakingStartChoice(SPEAKING_UNLINKED)).toEqual({
      linkedLrwAttemptId: null,
      confirmUnlinked: true,
    });
    expect(speakingStartChoice(' lrw-1 ')).toEqual({ linkedLrwAttemptId: 'lrw-1' });
    expect(speakingStartChoice('   ')).toBeNull();
  });
});
