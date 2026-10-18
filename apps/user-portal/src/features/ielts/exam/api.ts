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

export async function abandonExam(
  attemptId: string,
  sessionEpoch: number,
): Promise<ExamSubmitResult> {
  const res = await apiClient.post(ieltsPath('exams', attemptId, 'submit'), {
    sessionEpoch,
    reason: 'abandon',
  });
  return unwrapApiData<ExamSubmitResult>(res);
}
