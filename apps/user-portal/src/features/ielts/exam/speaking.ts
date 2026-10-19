import type {
  ExamClock,
  ExamSection,
  ExamSpeakingPaper,
  ExamSpeakingPart,
  ExamSpeakingQuestion,
} from '@qhxh/ielts-exam';

/** Part 2 长谈没有独立题行，服务端固定用 questionId=0。 */
export const PART2_LONG_TURN_ID = '0';

export const PART2_PREP_MS = 60_000;
export const PART2_SPEAK_MS = 120_000;
export const PART_ADVANCE_MIN_MS = 5_000;
export const UNDO_WINDOW_MS = 3_000;
export const EARLY_STOP_MIN_MS = 60_000;
export const SPEAKING_PAIRING_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export const SPEAKING_PAIRING_STATUSES = [
  'submitted',
  'scoring',
  'scored',
  'score_failed',
] as const;

export type SpeakingPairingStatus = (typeof SPEAKING_PAIRING_STATUSES)[number];

/** Radio value for a speaking attempt that is not linked to an LRW attempt. */
export const SPEAKING_UNLINKED = '__unlinked__';

export interface SpeakingStartChoice {
  linkedLrwAttemptId: string | null;
  confirmUnlinked?: true;
}

/**
 * Request fields for `POST /exams` from the setup radio.
 * The server requires exactly one of linkedLrwAttemptId / confirmUnlinked.
 */
export function speakingStartChoice(pairingChoice: string): SpeakingStartChoice | null {
  const choice = pairingChoice.trim();
  if (!choice) return null;
  if (choice === SPEAKING_UNLINKED) {
    return { linkedLrwAttemptId: null, confirmUnlinked: true };
  }
  return { linkedLrwAttemptId: choice };
}

/** Setup state shared by the in-room and direct speaking entries. */
export interface SpeakingSetupGate {
  consentAccepted: boolean;
  pairingChoice: string;
  testConfirmed: boolean;
  supported: boolean;
  candidatesLoaded: boolean;
  starting: boolean;
}

/** Consent, pairing, mic test, support, and candidate load are all required. */
export function speakingSetupReady(gate: SpeakingSetupGate): boolean {
  return (
    gate.consentAccepted &&
    gate.pairingChoice.trim().length > 0 &&
    gate.testConfirmed &&
    gate.supported &&
    gate.candidatesLoaded &&
    !gate.starting
  );
}

/** Structural subset of ExamRecord, so this module stays free of the API layer. */
export interface SpeakingPairingCandidate {
  attemptId: string;
  setId: string;
  kind: string;
  status: string;
  submittedAt: number | null;
  voidReason?: string | null;
}

const PAIRING_STATUS_SET = new Set<string>(SPEAKING_PAIRING_STATUSES);

/**
 * 近 7 天已交卷、未作废的笔试场次可以关联。
 * This is a convenience filter; 40904 from the server remains authoritative.
 */
export function filterPairingCandidates<T extends SpeakingPairingCandidate>(
  rows: readonly T[],
  setId: string,
  nowMs: number,
): T[] {
  return rows.filter((row) => {
    if (row.kind !== 'lrw') return false;
    if (row.setId !== setId) return false;
    if (!PAIRING_STATUS_SET.has(row.status)) return false;
    if (row.voidReason) return false;
    if (typeof row.submittedAt !== 'number' || !Number.isFinite(row.submittedAt)) return false;
    // Allow a small future tolerance: the browser clock may trail the server.
    if (row.submittedAt > nowMs + 5 * 60_000) return false;
    return nowMs - row.submittedAt <= SPEAKING_PAIRING_WINDOW_MS;
  });
}

export function isSpeakingRecordingSection(section: ExamSection | null | undefined): boolean {
  return section === 'part1' || section === 'part2_followup' || section === 'part3';
}

/**
 * Sections that capture a recording. The Part 2 long turn is captured too, but
 * it cannot use `part_advance` (it ends through the 60s early-stop event or the
 * server deadline), so it is kept separate from `isSpeakingRecordingSection`.
 */
export function isSpeakingCaptureSection(section: ExamSection | null | undefined): boolean {
  return isSpeakingRecordingSection(section) || section === 'part2_speak';
}

/** Sections where the server owns a `sectionDeadline`. */
export function isSpeakingTimedSection(section: ExamSection | null | undefined): boolean {
  return (
    isSpeakingRecordingSection(section) || section === 'part2_prep' || section === 'part2_speak'
  );
}

export function speakingSectionLabel(section: ExamSection | null | undefined): string {
  switch (section) {
    case 'part1':
      return 'Part 1 · 日常问答';
    case 'part2_prep':
      return 'Part 2 · 准备';
    case 'part2_speak':
      return 'Part 2 · 陈述';
    case 'part2_followup':
      return 'Part 2 · 追问';
    case 'part3':
      return 'Part 3 · 深入讨论';
    case 'upload_wait':
      return '录音上传';
    default:
      return '口语考试';
  }
}

export function findSpeakingPart(
  paper: ExamSpeakingPaper | null | undefined,
  partNo: 1 | 2 | 3,
): ExamSpeakingPart | null {
  return paper?.parts.find((part) => part.part === partNo) ?? null;
}

export function speakingQuestionsOfPart(
  paper: ExamSpeakingPaper | null | undefined,
  partNo: 1 | 2 | 3,
): ExamSpeakingQuestion[] {
  const part = findSpeakingPart(paper, partNo);
  if (!part) return [];
  return part.groups.flatMap((group) => group.questions);
}

export function findSpeakingQuestion(
  paper: ExamSpeakingPaper | null | undefined,
  questionId: string | null | undefined,
): ExamSpeakingQuestion | null {
  if (!paper || questionId == null) return null;
  for (const part of paper.parts) {
    for (const group of part.groups) {
      const found = group.questions.find((question) => question.questionId === questionId);
      if (found) return found;
    }
  }
  return null;
}

/** Part 2 is present when the server projected a cue card or a long turn/follow-up. */
export function speakingPart2Present(paper: ExamSpeakingPaper | null | undefined): boolean {
  const part = findSpeakingPart(paper, 2);
  if (!part) return false;
  if (part.cueCard) return true;
  return part.groups.some((group) => group.questions.length > 0);
}

export function partNoForSection(section: ExamSection | null | undefined): 1 | 2 | 3 | null {
  if (section === 'part1') return 1;
  if (section === 'part2_prep' || section === 'part2_speak' || section === 'part2_followup') {
    return 2;
  }
  if (section === 'part3') return 3;
  return null;
}

/**
 * The question that owns the current recording/audio stage.
 * `part2_prep` has no recording; `part2_speak` records the long turn (id 0).
 */
export function speakingQuestionForSection(
  paper: ExamSpeakingPaper | null | undefined,
  section: ExamSection | null | undefined,
  currentQuestionId: string | null | undefined,
): ExamSpeakingQuestion | null {
  if (section === 'part2_speak') {
    return (
      findSpeakingQuestion(paper, PART2_LONG_TURN_ID) ??
      speakingQuestionsOfPart(paper, 2)[0] ??
      null
    );
  }
  if (isSpeakingRecordingSection(section)) {
    return findSpeakingQuestion(paper, currentQuestionId);
  }
  return null;
}

export type SpeakingStartStep =
  { kind: 'question'; question: ExamSpeakingQuestion } | { kind: 'prep' } | { kind: 'direct' };

/** Mirrors the server's enterStart: Part 1 → Part 2 prep → Part 3 → upload_wait. */
export function firstSpeakingStep(paper: ExamSpeakingPaper): SpeakingStartStep {
  const part1 = speakingQuestionsOfPart(paper, 1).find(
    (question) => question.questionId !== PART2_LONG_TURN_ID,
  );
  if (part1) return { kind: 'question', question: part1 };
  if (speakingPart2Present(paper)) return { kind: 'prep' };
  const part3 = speakingQuestionsOfPart(paper, 3).find(
    (question) => question.questionId !== PART2_LONG_TURN_ID,
  );
  if (part3) return { kind: 'question', question: part3 };
  return { kind: 'direct' };
}

/** Per-stage cap. The UI shows min(cap, sectionDeadline), never a client deadline. */
export function speakingCapMs(
  paper: ExamSpeakingPaper | null | undefined,
  section: ExamSection | null | undefined,
  question: ExamSpeakingQuestion | null | undefined,
): number | undefined {
  if (!paper) return undefined;
  if (section === 'part2_prep') {
    return Math.max(0, paper.speaking.prepSeconds) * 1000;
  }
  if (section === 'part2_speak') {
    return Math.max(0, paper.speaking.speakMaxSeconds) * 1000;
  }
  if (isSpeakingRecordingSection(section)) {
    const seconds =
      typeof question?.maxSeconds === 'number' && question.maxSeconds > 0
        ? question.maxSeconds
        : paper.speaking.speakMaxSeconds;
    return Math.max(0, seconds) * 1000;
  }
  return undefined;
}

/**
 * Remaining ms from the server clock sample. `fetchedAt` is Date.now() when the
 * sample arrived. Never returns a deadline computed from the client clock.
 */
export function speakingRemainMs(
  clock: ExamClock | null | undefined,
  fetchedAt: number | null | undefined,
  nowMs: number,
  capMs?: number,
): number | null {
  if (!clock || typeof clock.serverNow !== 'number' || typeof fetchedAt !== 'number') {
    return null;
  }
  if (!Number.isFinite(nowMs)) return null;
  const deadline = clock.section === 'upload_wait' ? clock.uploadDeadline : clock.sectionDeadline;
  if (typeof deadline !== 'number' || !Number.isFinite(deadline)) return null;
  const serverNow = clock.serverNow + (nowMs - fetchedAt);
  let remain = deadline - serverNow;
  if (typeof capMs === 'number' && Number.isFinite(capMs)) remain = Math.min(remain, capMs);
  return Math.max(0, remain);
}

/** Elapsed ms since the server wrote `sectionEnteredAt`. Null if the server sent none. */
export function elapsedSinceEntered(
  clock: ExamClock | null | undefined,
  fetchedAt: number | null | undefined,
  nowMs: number,
  enteredAt: number | null | undefined,
): number | null {
  if (!clock || typeof clock.serverNow !== 'number' || typeof fetchedAt !== 'number') {
    return null;
  }
  if (typeof enteredAt !== 'number' || !Number.isFinite(enteredAt)) return null;
  return Math.max(0, clock.serverNow + (nowMs - fetchedAt) - enteredAt);
}

/**
 * Undo is only offered where the server's `previous`/`undoRepeat` can succeed:
 * Part 1/3 after the first question, any Part 2 follow-up, and Part 2 speak.
 */
export function canArmUndo(
  paper: ExamSpeakingPaper | null | undefined,
  section: ExamSection | null | undefined,
  questionId: string | null | undefined,
): boolean {
  if (section === 'part2_speak' || section === 'part2_followup') return true;
  if (section !== 'part1' && section !== 'part3') return false;
  if (!paper || !questionId) return false;
  const questions = speakingQuestionsOfPart(paper, section === 'part1' ? 1 : 3);
  const index = questions.findIndex((question) => question.questionId === questionId);
  return index > 0;
}

export const SPEAKING_MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
] as const;

/** Preference order from the contract. Returns null when the browser has no preference. */
export function pickSpeakingMimeType(
  isSupported: ((mimeType: string) => boolean) | null | undefined,
): string | null {
  if (typeof isSupported !== 'function') return null;
  for (const candidate of SPEAKING_MIME_CANDIDATES) {
    try {
      if (isSupported(candidate)) return candidate;
    } catch {
      return null;
    }
  }
  return null;
}

/** Upload filename. The backend validates the suffix/MIME; it is not a stable key. */
export function speakingAudioFileName(questionId: string, mimeType: string): string {
  const safeId = String(questionId).replace(/[^0-9A-Za-z_-]/g, '') || 'q';
  const type = (mimeType || '').toLowerCase();
  let ext = 'webm';
  if (type.includes('webm')) ext = 'webm';
  else if (type.includes('mp4') || type.includes('m4a')) ext = 'm4a';
  else if (type.includes('ogg') || type.includes('opus')) ext = 'ogg';
  else if (type.includes('mpeg') || type.includes('mp3')) ext = 'mp3';
  else if (type.includes('wav')) ext = 'wav';
  return `speaking-${safeId}.${ext}`;
}
