/** Exam JSON contract. Time fields are epoch milliseconds, never date strings. */

export type ExamKind = 'lrw' | 'speaking' | 'preview';

export type ExamStatus =
  | 'pending_playback'
  | 'cancelled'
  | 'in_progress'
  | 'submitted'
  | 'scoring'
  | 'scored'
  | 'score_failed'
  | 'voided'
  | 'preview_ended';

/** LRW sections, then speaking sections. `upload_wait` is a section, not a status. */
export type ExamSection =
  | 'listening'
  | 'listening_review'
  | 'transition'
  | 'reading'
  | 'writing'
  | 'part1'
  | 'part2_prep'
  | 'part2_speak'
  | 'part2_followup'
  | 'part3'
  | 'upload_wait';

export type ExamNextSection = 'reading' | 'writing';

export type ExamSubmitReason = 'confirm' | 'deadline' | 'abandon';

export type ExamPlaybackPhase = 'playing' | 'review' | 'none';

/** Objective types, plus writing `essay` | `writing`. No other qType. */
export type ExamQType =
  | 'fill'
  | 'choice'
  | 'multi'
  | 'matching'
  | 'tfng'
  | 'ynng'
  | 'map_label'
  | 'word_bank'
  | 'essay'
  | 'writing';

export type ExamTaskKind = 'chart' | 'letter' | 'essay';

/** Fill, TFNG, and YNNG are a string. Multi, matching, map, and word bank are option keys. */
export type ExamAnswerValue = string | string[];

export type ExamAnswerMap = Record<string, ExamAnswerValue>;

export interface ExamHighlight {
  passageKey: string;
  start: number;
  end: number;
}

export interface ExamOption {
  key: string;
  label: string;
}

export interface ExamQuestion {
  questionId: string;
  qNo: number;
  qType: ExamQType;
  stem: string;
  example: boolean;
  maxSelect: number | null;
  mapMode: string | null;
  options: ExamOption[];
}

export interface ExamQuestionGroup {
  groupKey: string;
  from: number;
  to: number;
  qType: ExamQType;
  instruction: string;
  maxWords: number | null;
  wordLimitLabel: string | null;
  optionUseOnce: boolean;
  help: string;
  options: ExamOption[];
  questions: ExamQuestion[];
}

export interface ExamPassage {
  passageKey: string;
  title: string;
  bodyHtml: string;
}

interface ExamPartBase {
  partKey: string;
  title: string;
  groups: ExamQuestionGroup[];
}

export interface ExamListeningPart extends ExamPartBase {
  skill: 'listening';
  /** 卷面 HTML（表格/笔记），{{n}} 由前端换成输入框；为空时退回题组列表。 */
  passageHtml: string | null;
  instruction?: string | null;
  images?: string[];
}

export interface ExamReadingPart extends ExamPartBase {
  skill: 'reading';
  passages: ExamPassage[];
}

export type ExamPart = ExamListeningPart | ExamReadingPart;

/**
 * Speaking paper types are kept separate from `ExamPart`.
 * The LRW groups carry fields (from/to/maxWords/optionUseOnce/help) that a
 * speaking group does not. Widening `ExamPart` would force every LRW widget
 * (QuestionNav, CheckPage, partsForSkill) to narrow these fields again.
 */
export interface ExamSpeakingQuestion {
  questionId: string;
  qNo: number;
  qType: 'speaking';
  /** The server sends an empty stem in the exam. Never show it for Part 1/3. */
  stem: string;
  /** Per-question cap. The UI takes min(this, sectionDeadline). */
  maxSeconds: number;
  /** Examiner audio. Part 2 long turn has none. */
  audio: ExamAudio | null;
}

export interface ExamSpeakingQuestionGroup {
  groupKey: string;
  from: number | null;
  to: number | null;
  qType: 'speaking';
  instruction: string | null;
  options: ExamOption[];
  questions: ExamSpeakingQuestion[];
}

export interface ExamSpeakingCueCard {
  topic: string;
  prompts: string[];
}

export interface ExamSpeakingPart {
  partKey: string;
  skill: 'speaking';
  part: 1 | 2 | 3;
  title: string;
  /** Part 2 only. */
  cueCard?: ExamSpeakingCueCard | null;
  /** Part 2 only. 60 in the contract. */
  prepSeconds?: number;
  /** Part 2 only. 120 in the contract. */
  speakMaxSeconds?: number;
  groups: ExamSpeakingQuestionGroup[];
}

/** Server-owned speaking stage. Times are epoch milliseconds. */
export interface ExamSpeakingState {
  section: ExamSection | null;
  sectionEnteredAt: number | null;
  currentQuestionId: string | null;
  prepSeconds: number;
  speakMaxSeconds: number;
}

/** `GET /exams/{id}` data for `kind=speaking`. No answers or writing. */
export interface ExamSpeakingPaper {
  attemptId: string;
  kind: 'speaking';
  staff: boolean;
  sessionEpoch: number;
  clock: ExamClock;
  speaking: ExamSpeakingState;
  /** Part 2 notes saved with the attempt. Optional for older BE builds. */
  part2Notes?: string | null;
  parts: ExamSpeakingPart[];
}

export interface ExamWritingTask {
  questionId: string;
  taskNo: number;
  taskKind: ExamTaskKind;
  promptHtml: string;
  minWords: number;
  imageUrls: string[];
  bulletPoints: string[];
}

export interface ExamWriting {
  tasks: ExamWritingTask[];
}

/** `signPlayUrl` TTL. Not a download URL. */
export interface ExamAudio {
  url: string;
  expiresInSec: 14400;
}

/** `GET /exams/{id}/clock` and other clock payloads. Every key from the contract sample. */
export interface ExamClock {
  serverNow: number;
  status: ExamStatus;
  /** Null on a pending_playback row. GET /clock still returns ExamClock. */
  section: ExamSection | null;
  sectionDeadline: number | null;
  transitionDeadline: number | null;
  nextSection: ExamNextSection | null;
  startedAt: number | null;
  playbackAckAt: number | null;
  uploadDeadline: number | null;
  audioDurationMs: number | null;
  audioPositionMs: number | null;
  playbackPhase: ExamPlaybackPhase;
  sealed: boolean;
  sessionEpoch: number;
  submitReason: ExamSubmitReason | null;
}

/** `GET /exams/{id}` data. No answer key, locator, or explanation. */
export interface ExamPaper {
  attemptId: string;
  kind: ExamKind;
  staff: boolean;
  sessionEpoch: number;
  clock: ExamClock;
  /** Present only on a speaking paper. Use `ExamSpeakingPaper` for its parts. */
  speaking?: ExamSpeakingState | null;
  audio: ExamAudio | null;
  answers: ExamAnswerMap;
  highlights: ExamHighlight[];
  notes: string;
  flags: Record<string, boolean>;
  part2Notes: string | null;
  parts: ExamPart[];
  writing: ExamWriting;
}

/** `POST /exams/{id}/answers` body. */
export interface AnswerPatch {
  sessionEpoch: number;
  clientSeq: number;
  answers: ExamAnswerMap;
  highlights: ExamHighlight[];
  notes: string;
  flags: Record<string, boolean>;
  part2Notes: string | null;
}

/** `POST /exams/{id}/answers` data. `savedAt` is epoch milliseconds. */
export interface AnswerSaveResult {
  savedAt: number;
  clientSeq: number;
  ignored: boolean;
  sealed: boolean;
}

/** `POST /exams/{id}/audio-position` data. */
export interface AudioPositionResult {
  audioPositionMs: number;
}

export type ExamView = 'paper' | 'check' | 'transition';

export type ExamFont = 'md' | 'lg';

/** Top bar only. `sealed` is 已交卷, not a third in-progress save label. */
export type ExamSaveState = 'saved' | 'pending' | 'sealed';

/** Room state. Not the practice store. */
export interface ExamUi {
  attemptId: string;
  clock: ExamClock | null;
  offsetMs: number;
  view: ExamView;
  font: ExamFont;
  saveState: ExamSaveState;
  takenOver: boolean;
}
