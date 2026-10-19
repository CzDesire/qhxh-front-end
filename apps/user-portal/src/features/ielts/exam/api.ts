import type {
  AnswerPatch,
  AnswerSaveResult,
  AudioPositionResult,
  ExamClock,
  ExamPaper,
  ExamSection,
  HeartbeatRequest,
} from '@qhxh/ielts-exam';
import { ieltsPath } from '@qhxh/config';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

/** GET /exams/soundcheck。不是任何套题的正式音频。 */
export interface ExamSoundcheck {
  url: string;
  expiresInSec: number;
}

/** POST /exams 成功体。时间是 epoch 毫秒。 */
export interface ExamStartResult {
  attemptId: string;
  kind: string;
  status: string;
  staff: boolean;
  setId: string;
  contentRevision: number;
  serverNow: number;
  ackDeadline: number;
}

export interface ExamSessionResult {
  sessionEpoch: number;
  readOnly: boolean;
}

export interface ExamSubmitResult {
  status: string;
  submitReason: string;
  replayed: boolean;
  reportReady: boolean;
}

const CLIENT_STORAGE_KEY = 'qhxh-ielts-exam-client-id';

/** Stable per tab. The same clientId does not increase sessionEpoch. */
export function readExamClientId(): string {
  try {
    const existing = sessionStorage.getItem(CLIENT_STORAGE_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `client-${Math.random().toString(16).slice(2)}`;
    sessionStorage.setItem(CLIENT_STORAGE_KEY, created);
    return created;
  } catch {
    return `client-${Math.random().toString(16).slice(2)}`;
  }
}

export async function fetchExamSoundcheck(): Promise<ExamSoundcheck> {
  const res = await apiClient.get(ieltsPath('exams', 'soundcheck'));
  return unwrapApiData<ExamSoundcheck>(res);
}

/** 笔试开考。调用方必须先确认视口宽度 ≥ 1024。 */
export async function startLrwExam(setId: string, viewportWidth: number): Promise<ExamStartResult> {
  const res = await apiClient.post(ieltsPath('exams'), {
    setId,
    kind: 'lrw',
    viewportWidth,
  });
  return unwrapApiData<ExamStartResult>(res);
}

export async function openExamSession(
  attemptId: string,
  clientId: string,
): Promise<ExamSessionResult> {
  const res = await apiClient.post(ieltsPath('exams', attemptId, 'session'), { clientId });
  return unwrapApiData<ExamSessionResult>(res);
}

const sessionInflight = new Map<string, Promise<ExamSessionResult>>();

/** Collapse StrictMode's double POST so one tab does not bump epoch twice. */
export function openExamSessionOnce(
  attemptId: string,
  clientId: string,
): Promise<ExamSessionResult> {
  const key = `${attemptId}:${clientId}`;
  const existing = sessionInflight.get(key);
  if (existing) return existing;
  const pending = openExamSession(attemptId, clientId).finally(() => {
    if (sessionInflight.get(key) === pending) sessionInflight.delete(key);
  });
  sessionInflight.set(key, pending);
  return pending;
}

export async function fetchExamPaper(attemptId: string): Promise<ExamPaper> {
  const res = await apiClient.get(ieltsPath('exams', attemptId));
  return unwrapApiData<ExamPaper>(res);
}

export async function fetchExamClock(attemptId: string): Promise<ExamClock> {
  const res = await apiClient.get(ieltsPath('exams', attemptId, 'clock'));
  return unwrapApiData<ExamClock>(res);
}

export async function ackExamPlayback(
  attemptId: string,
  body: { sessionEpoch: number; observedDurationMs?: number },
): Promise<ExamClock> {
  const res = await apiClient.post(ieltsPath('exams', attemptId, 'playback-ack'), body);
  return unwrapApiData<ExamClock>(res);
}

export async function heartbeatExam(attemptId: string, body: HeartbeatRequest): Promise<ExamClock> {
  const res = await apiClient.post(ieltsPath('exams', attemptId, 'heartbeat'), {
    sessionEpoch: body.sessionEpoch,
    section: body.section,
    online: body.online,
    autoplayBlocked: body.autoplayBlocked,
    queuePending: body.queuePending,
  });
  return unwrapApiData<ExamClock>(res);
}

export async function reportExamAudioPosition(
  attemptId: string,
  body: { sessionEpoch: number; audioPositionMs: number },
): Promise<AudioPositionResult> {
  const res = await apiClient.post(ieltsPath('exams', attemptId, 'audio-position'), {
    sessionEpoch: body.sessionEpoch,
    audioPositionMs: body.audioPositionMs,
  });
  return unwrapApiData<AudioPositionResult>(res);
}

export async function saveExamAnswers(
  attemptId: string,
  body: AnswerPatch,
): Promise<AnswerSaveResult> {
  const res = await apiClient.post(ieltsPath('exams', attemptId, 'answers'), {
    sessionEpoch: body.sessionEpoch,
    clientSeq: body.clientSeq,
    answers: body.answers,
    highlights: body.highlights,
    notes: body.notes,
    flags: body.flags,
    part2Notes: body.part2Notes,
  });
  return unwrapApiData<AnswerSaveResult>(res);
}

export async function advanceExam(
  attemptId: string,
  body: { sessionEpoch: number; fromSection: ExamSection; confirm: true },
): Promise<ExamClock> {
  const res = await apiClient.post(ieltsPath('exams', attemptId, 'advance'), {
    sessionEpoch: body.sessionEpoch,
    fromSection: body.fromSection,
    confirm: true,
  });
  return unwrapApiData<ExamClock>(res);
}

export async function submitExam(
  attemptId: string,
  sessionEpoch: number,
  reason: 'confirm' | 'abandon',
): Promise<ExamSubmitResult> {
  const res = await apiClient.post(ieltsPath('exams', attemptId, 'submit'), {
    sessionEpoch,
    reason,
  });
  return unwrapApiData<ExamSubmitResult>(res);
}

export async function abandonExam(
  attemptId: string,
  sessionEpoch: number,
): Promise<ExamSubmitResult> {
  return submitExam(attemptId, sessionEpoch, 'abandon');
}

/** GET /exams 的一行。时间是 epoch 毫秒。scores 缺科为 null，不是 0。 */
export interface ExamRecordScores {
  listening: number | null;
  reading: number | null;
  writing: number | null;
  speaking: number | null;
  overall: number | null;
}

export interface ExamRecord {
  attemptId: string;
  setId: string;
  setTitle: string | null;
  examType: string | null;
  kind: string;
  status: string;
  submittedAt: number | null;
  durationMs: number | null;
  countsForPortrait: boolean;
  scores: ExamRecordScores | null;
  voidReason: string | null;
}

export interface ExamNotice {
  id: string;
  attemptId: string;
  kind: string;
  createdAt: number;
}

export interface ExamRecordList {
  rows: ExamRecord[];
  unreadNotices: ExamNotice[];
}

export interface ExamRecordQuery {
  status?: string;
  setId?: string;
  from?: number;
  to?: number;
  pageNum?: number;
  pageSize?: number;
}

export interface ExamReportScores extends ExamRecordScores {
  writingState?: string | null;
}

export interface ExamWritingCriteria {
  taskAchievement?: number | null;
  taskResponse?: number | null;
  coherenceCohesion?: number | null;
  lexicalResource?: number | null;
  grammaticalRange?: number | null;
}

export interface ExamWritingSuggestion {
  quote?: string | null;
  category?: string | null;
}

export interface ExamWritingTaskDetail {
  criteria?: ExamWritingCriteria | null;
  comment?: string | null;
  suggestions?: ExamWritingSuggestion[] | null;
}

export interface ExamWritingDetail {
  band?: number | null;
  task1?: ExamWritingTaskDetail | null;
  task2?: ExamWritingTaskDetail | null;
}

export type ExamTeacherBand =
  number | { band?: number | null; criteria?: ExamWritingCriteria | null } | null;

export interface ExamTeacherScore {
  listening?: ExamTeacherBand;
  reading?: ExamTeacherBand;
  writing?: ExamTeacherBand;
  speaking?: ExamTeacherBand;
  updatedAt?: number | null;
  teacherId?: string | null;
}

export interface ExamTeacherNote {
  teacherName?: string | null;
  authorName?: string | null;
  name?: string | null;
  body?: string | null;
  createdAt?: number | null;
  updatedAt?: number | null;
}

export interface ExamReportItem {
  questionId: string;
  qNo: number | null;
  skill: string;
  qType: string;
  stem: string | null;
  userAnswer: string | string[] | null;
  correct: boolean | null;
  correctAnswer: string | string[] | null;
  locator: string | null;
  explanation: string | null;
  diagnosis: string | null;
}

export interface ExamReportEssay {
  questionId: string;
  taskNo: number | null;
  taskKind: string | null;
  text: string;
  wordCount: number | null;
  minWords: number | null;
  modelAnswer?: string | null;
}

export interface ExamAudioReplay {
  url: string;
  expiresInSec: number;
}

export interface ExamReport {
  attemptId: string;
  kind: string;
  status: string;
  examType: string | null;
  setId: string;
  submittedAt: number | null;
  submitReason: string | null;
  durationMs: number | null;
  voidReason: string | null;
  disclaimer: string | null;
  scores: ExamReportScores | null;
  teacherScore: ExamTeacherScore | null;
  writingNotice: string | null;
  writingDetail?: ExamWritingDetail | null;
  items: ExamReportItem[] | null;
  essays: ExamReportEssay[] | null;
  audioReplay: ExamAudioReplay | null;
  notes: string;
  portrait: unknown;
  notesFromTeachers: ExamTeacherNote[];
}

export interface ExamPortraitCurrent {
  listening: number | null;
  reading: number | null;
  writing: number | null;
  speaking: number | null;
  overall: number | null;
  overallText?: string | null;
}

export interface ExamPortraitTrendPoint {
  attemptId: string;
  setId?: string | null;
  submittedAt?: number | null;
  listening?: number | null;
  reading?: number | null;
  writing?: number | null;
  speaking?: number | null;
  overall?: number | null;
}

export interface ExamPortraitErrorRow {
  qType?: string;
  label?: string;
  wrong?: number;
  answered?: number;
}

export interface ExamPortraitTarget {
  band?: number | null;
  examDate?: string | null;
  gaps?: {
    listening?: number | null;
    reading?: number | null;
    writing?: number | null;
    speaking?: number | null;
  } | null;
}

export interface ExamPortrait {
  empty?: boolean;
  generatedAt?: number;
  sourceAttemptIds?: string[];
  current?: ExamPortraitCurrent | null;
  target?: ExamPortraitTarget | null;
  trend?: ExamPortraitTrendPoint[] | null;
  errorTypes?: { rows?: ExamPortraitErrorRow[]; notice?: string | null } | null;
  narrative?: string | null;
  nextStep?: string | null;
}

export interface ExamProfile {
  targetBand: number | null;
  targetExamDate: string | null;
}

export interface ExamPinResult {
  setId: string | null;
  attemptId: string;
}

export interface ExamRescoreResult {
  accepted?: boolean;
}

export async function fetchExamRecords(query: ExamRecordQuery = {}): Promise<ExamRecordList> {
  const params: Record<string, string | number> = {};
  if (query.status) params.status = query.status;
  if (query.setId) params.setId = query.setId;
  if (typeof query.from === 'number' && Number.isFinite(query.from)) params.from = query.from;
  if (typeof query.to === 'number' && Number.isFinite(query.to)) params.to = query.to;
  if (typeof query.pageNum === 'number' && Number.isFinite(query.pageNum))
    params.pageNum = query.pageNum;
  if (typeof query.pageSize === 'number' && Number.isFinite(query.pageSize)) {
    params.pageSize = query.pageSize;
  }
  const res = await apiClient.get(ieltsPath('exams'), { params });
  const data = unwrapApiData<Partial<ExamRecordList> | null>(res);
  return {
    rows: Array.isArray(data?.rows) ? data.rows : [],
    unreadNotices: Array.isArray(data?.unreadNotices) ? data.unreadNotices : [],
  };
}

export async function fetchExamReport(attemptId: string): Promise<ExamReport> {
  const res = await apiClient.get(ieltsPath('exams', attemptId, 'report'));
  return unwrapApiData<ExamReport>(res);
}

export async function fetchExamPortrait(): Promise<ExamPortrait> {
  const res = await apiClient.get(ieltsPath('exams', 'portrait'));
  const data = unwrapApiData<ExamPortrait | null>(res);
  if (!data || typeof data !== 'object') return { empty: true };
  return data;
}

export async function saveExamProfile(body: {
  targetBand: number | null;
  targetExamDate: string | null;
}): Promise<ExamProfile> {
  const res = await apiClient.put(ieltsPath('exams', 'profile'), {
    targetBand: body.targetBand,
    targetExamDate: body.targetExamDate,
  });
  return unwrapApiData<ExamProfile>(res);
}

export async function pinExamPortrait(attemptId: string): Promise<ExamPinResult> {
  const res = await apiClient.post(ieltsPath('exams', attemptId, 'portrait-pin'), { pinned: true });
  return unwrapApiData<ExamPinResult>(res);
}

export async function rescoreExam(attemptId: string): Promise<ExamRescoreResult> {
  const res = await apiClient.post(ieltsPath('exams', attemptId, 'rescore'), {});
  return unwrapApiData<ExamRescoreResult>(res);
}
