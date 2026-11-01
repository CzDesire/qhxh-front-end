import type {
  AnswerPatch,
  AnswerSaveResult,
  AudioPositionResult,
  ExamClock,
  ExamPaper,
  ExamSection,
  ExamSpeakingPaper,
  HeartbeatRequest,
} from '@qhxh/ielts-exam';
import { ieltsPath } from '@qhxh/config';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';
import { speakingAudioFileName } from './speaking';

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

export interface StartSpeakingExamInput {
  setId: string;
  /** 对应笔试场次。与 confirmUnlinked 二选一。 */
  linkedLrwAttemptId?: string | null;
  /** 学生确认本场不计入总分、单独成记录。 */
  confirmUnlinked?: boolean;
  consent: true;
}

/**
 * 口语开考。后端要求 consent=true，且 linkedLrwAttemptId / confirmUnlinked 恰好一个。
 * 录音同意必须来自学生本人在场点击。
 */
export async function startSpeakingExam(input: StartSpeakingExamInput): Promise<ExamStartResult> {
  const body: Record<string, unknown> = {
    setId: input.setId,
    kind: 'speaking',
    consent: true,
  };
  if (input.linkedLrwAttemptId) body.linkedLrwAttemptId = input.linkedLrwAttemptId;
  if (input.confirmUnlinked) body.confirmUnlinked = true;
  const res = await apiClient.post(ieltsPath('exams'), body);
  return unwrapApiData<ExamStartResult>(res);
}

export interface SpeakingConsent {
  text: string;
  retentionDays: number;
}

/** GET /exams/speaking-consent。文案和保留期由服务端给。 */
export async function fetchSpeakingConsent(): Promise<SpeakingConsent> {
  const res = await apiClient.get(ieltsPath('exams', 'speaking-consent'));
  const data = unwrapApiData<Partial<SpeakingConsent> | null>(res);
  return {
    text: typeof data?.text === 'string' ? data.text : '',
    retentionDays: typeof data?.retentionDays === 'number' ? data.retentionDays : 0,
  };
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

/**
 * GET /exams/{id}. LRW callers keep the default `ExamPaper`; the speaking room
 * asks for `ExamSpeakingPaper` so its parts/groups keep their own shape.
 */
export async function fetchExamPaper<T extends ExamPaper | ExamSpeakingPaper = ExamPaper>(
  attemptId: string,
): Promise<T> {
  const res = await apiClient.get(ieltsPath('exams', attemptId));
  return unwrapApiData<T>(res);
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

export type SpeakingEventType = 'part_advance' | 'undo' | 'early_stop';

export interface SpeakingEventResult {
  section: ExamSection | null;
  sectionEnteredAt: number | null;
}

/**
 * POST /exams/{id}/speaking/events.
 * No timestamp is sent: the server reads its own clock.
 * `part_advance` / `undo` carry the current questionId; `early_stop` carries "0".
 */
export async function speakingEvent(
  attemptId: string,
  body: { sessionEpoch: number; type: SpeakingEventType; questionId?: string | null },
): Promise<SpeakingEventResult> {
  const payload: Record<string, unknown> = {
    sessionEpoch: body.sessionEpoch,
    type: body.type,
  };
  if (body.questionId != null) payload.questionId = body.questionId;
  const res = await apiClient.post(ieltsPath('exams', attemptId, 'speaking', 'events'), payload);
  return unwrapApiData<SpeakingEventResult>(res);
}

export interface SpeakingAssetResult {
  questionId: string;
  uploadStatus: 'stored';
}

/**
 * POST /exams/{id}/speaking/assets (multipart)。
 * 只走考试接口，不碰 /resource/oss/upload，也不保存签名 URL。
 */
export async function uploadSpeakingAsset(
  attemptId: string,
  questionId: string,
  durationMs: number,
  blob: Blob,
): Promise<SpeakingAssetResult> {
  const form = new FormData();
  form.append('questionId', questionId);
  form.append('durationMs', String(Math.max(0, Math.round(durationMs))));
  form.append('file', blob, speakingAudioFileName(questionId, blob.type));
  const res = await apiClient.post(ieltsPath('exams', attemptId, 'speaking', 'assets'), form);
  return unwrapApiData<SpeakingAssetResult>(res);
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

export interface ExamSpeakingCriteria {
  fluencyCoherence?: number | null;
  lexicalResource?: number | null;
  grammaticalRange?: number | null;
  pronunciation?: number | null;
}

export interface ExamSpeakingSuggestion {
  quote?: string | null;
  category?: string | null;
}

/** One stored recording. Signed playback URL, never persisted. */
export interface ExamSpeakingRecording {
  questionId: string;
  part: number;
  qNo: number;
  url: string;
  expiresInSec: number;
  durationMs: number | null;
  voiceMs: number | null;
  transcript: string | null;
}

/** `report.speakingDetail`. Only a scored speaking attempt has criteria/recordings. */
export interface ExamSpeakingDetail {
  band?: number | null;
  state?: string | null;
  criteria?: ExamSpeakingCriteria | null;
  comment?: string | null;
  suggestions?: ExamSpeakingSuggestion[] | null;
  transcript?: string | null;
  voiceMsByPart?: Record<string, number> | null;
  voiceMs?: number | null;
  metrics?: Record<string, unknown> | null;
  failureReason?: string | null;
  notice?: string | null;
  recordingDeleted?: boolean;
  recordingNotice?: string | null;
  recordings?: ExamSpeakingRecording[] | null;
  /** live（契约 §8.7）。旧 recorded 场次没有这些字段。 */
  mode?: 'live' | 'recorded' | null;
  durationSec?: number | null;
  turns?: Array<{
    seq: number;
    role: 'examiner' | 'candidate';
    part: number | null;
    questionId: string | null;
    text: string | null;
    startMs: number | null;
    endMs: number | null;
  }> | null;
  recordingUrl?: string | null;
  recordingExpiresInSec?: number | null;
  pronunciation?: {
    score?: number | null;
    source?: string | null;
    confidence?: number | null;
  } | null;
  confidence?: number | null;
  aiDisclosure?: string | null;
  link?: { state: string; attemptId: string | null; overall: number | null } | null;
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
  speakingDetail?: ExamSpeakingDetail | null;
  items: ExamReportItem[] | null;
  essays: ExamReportEssay[] | null;
  audioReplay: ExamAudioReplay | null;
  notes: string;
  /** Speaking Part 2 notes. Shown read-only on the report. */
  part2Notes?: string | null;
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
