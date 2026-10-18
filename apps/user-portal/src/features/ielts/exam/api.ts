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
