import { BusinessError, NetworkError, UnauthorizedError } from '@qhxh/api';
import { ieltsPath } from '@qhxh/config';
import type { ExamSpeakingPaper } from '@qhxh/ielts-exam';
import { apiClient } from '../../../lib/api';
import { fetchExamReport, type ExamReport } from '../exam/api';
import { unwrapApiData } from '../utils/apiResult';
import type {
  SpeakingLiveConfig,
  SpeakingPaperItem,
  SpeakingSessionRow,
  SpeakingSessionStart,
  SpeakingSummary,
} from './types';

/** Pagination shared by the speaking lists (contract §8.8). */
export interface SpeakingPageQuery {
  pageNum?: number;
  pageSize?: number;
}

export interface SpeakingPaperList {
  rows: SpeakingPaperItem[];
  total: number;
  pageNum: number;
  pageSize: number;
}

export interface SpeakingPaperQuery extends SpeakingPageQuery {
  topic?: string;
}

/** `GET /speaking/sessions` rows carry one extra field vs the frozen TS type. */
export interface SpeakingSessionListRow extends SpeakingSessionRow {
  failureReason?: string | null;
}

export interface SpeakingSessionList {
  rows: SpeakingSessionListRow[];
  total: number;
  pageNum: number;
  pageSize: number;
}

export interface SpeakingSessionQuery extends SpeakingPageQuery {
  status?: string;
}

export interface SpeakingTicket {
  ticket: string;
  expiresInSec: number;
  wsUrl: string;
}

/** `GET /speaking/sessions/{id}/status` (contract §8.3). */
export interface SpeakingSessionStatus {
  attemptId: string;
  sessionId: string | null;
  attemptStatus: string;
  sessionStatus: string | null;
  reportReady: boolean;
  failureReason: string | null;
  updatedAt: number | null;
}

/**
 * `GET /speaking/sessions/{id}`. The backend returns this as a superset of
 * §8.3 plus the projected `paper` (with the `live` block from WP2).
 */
export interface SpeakingSessionDetail {
  attemptId: string;
  sessionId: string | null;
  setId: string;
  status: string;
  sessionStatus: string | null;
  section: string | null;
  sectionEnteredAt: number | null;
  deadline: number | null;
  uploadDeadline: number | null;
  part: number | null;
  questionId: string | null;
  maxSessionSeconds: number;
  provider: string | null;
  voice: string | null;
  aiDisclosure: string;
  startedAt: number | null;
  endedAt: number | null;
  pausedMs: number | null;
  resumeCount: number | null;
  reportReady: boolean;
  failureReason: string | null;
  paper: ExamSpeakingPaper & { live: SpeakingLiveConfig };
}

export interface CreateSpeakingSessionInput {
  setId: string;
  source?: string;
  consent: boolean;
}

export interface EndSpeakingSessionResult {
  status: string;
  reportReady: boolean;
}

export interface UploadSpeakingRecordingResult {
  uploadStatus: 'stored';
  durationMs: number | null;
}

export interface SpeakingLinkResult {
  linkState: string;
  linkedAttemptId: string | null;
  overall: number | null;
}

export interface SpeakingLinkCandidate {
  attemptId: string;
  setId: string;
  submittedAt: number | null;
  status: string;
  overall: number | null;
}

export interface SpeakingLinkCandidates {
  rows: SpeakingLinkCandidate[];
}

function pageParams(query: SpeakingPageQuery): Record<string, number> {
  const params: Record<string, number> = {};
  if (typeof query.pageNum === 'number' && Number.isFinite(query.pageNum)) {
    params.pageNum = Math.max(1, Math.floor(query.pageNum));
  }
  if (typeof query.pageSize === 'number' && Number.isFinite(query.pageSize)) {
    params.pageSize = Math.max(1, Math.floor(query.pageSize));
  }
  return params;
}

function listOf<T>(data: { rows?: T[] | null } | null | undefined): T[] {
  return Array.isArray(data?.rows) ? data.rows : [];
}

/** GET /api/v1/ielts/speaking/papers */
export async function listSpeakingPapers(
  query: SpeakingPaperQuery = {},
): Promise<SpeakingPaperList> {
  const params: Record<string, string | number> = pageParams(query);
  const topic = query.topic?.trim();
  if (topic) params.topic = topic;
  const res = await apiClient.get(ieltsPath('speaking', 'papers'), { params });
  const data = unwrapApiData<Partial<SpeakingPaperList> | null>(res);
  return {
    rows: listOf(data),
    total: typeof data?.total === 'number' ? data.total : listOf(data).length,
    pageNum: typeof data?.pageNum === 'number' ? data.pageNum : 1,
    pageSize: typeof data?.pageSize === 'number' ? data.pageSize : listOf(data).length,
  };
}

/** GET /api/v1/ielts/speaking/summary */
export async function fetchSpeakingSummary(): Promise<SpeakingSummary> {
  const res = await apiClient.get(ieltsPath('speaking', 'summary'));
  const data = unwrapApiData<Partial<SpeakingSummary> | null>(res);
  return {
    currentBand: typeof data?.currentBand === 'number' ? data.currentBand : null,
    bestBand: typeof data?.bestBand === 'number' ? data.bestBand : null,
    sessions: typeof data?.sessions === 'number' ? data.sessions : 0,
    criteria: data?.criteria ?? null,
    recent: Array.isArray(data?.recent) ? data.recent : [],
    enabled: typeof data?.enabled === 'boolean' ? data.enabled : undefined,
  };
}

/** POST /api/v1/ielts/speaking/sessions */
export async function createSpeakingSession(
  input: CreateSpeakingSessionInput,
): Promise<SpeakingSessionStart> {
  const res = await apiClient.post(ieltsPath('speaking', 'sessions'), {
    setId: input.setId,
    source: input.source ?? 'standalone',
    consent: input.consent,
  });
  const data = unwrapApiData<SpeakingSessionStart | null>(res);
  if (
    !data ||
    typeof data.attemptId !== 'string' ||
    typeof data.sessionId !== 'string' ||
    typeof data.ticket !== 'string' ||
    typeof data.wsUrl !== 'string'
  ) {
    throw new BusinessError(500, '创建口语场次失败：返回数据不完整');
  }
  return data;
}

/** GET /api/v1/ielts/speaking/sessions */
export async function listSpeakingSessions(
  query: SpeakingSessionQuery = {},
): Promise<SpeakingSessionList> {
  const params: Record<string, string | number> = pageParams(query);
  const status = query.status?.trim();
  if (status) params.status = status;
  const res = await apiClient.get(ieltsPath('speaking', 'sessions'), { params });
  const data = unwrapApiData<Partial<SpeakingSessionList> | null>(res);
  return {
    rows: listOf(data),
    total: typeof data?.total === 'number' ? data.total : listOf(data).length,
    pageNum: typeof data?.pageNum === 'number' ? data.pageNum : 1,
    pageSize: typeof data?.pageSize === 'number' ? data.pageSize : listOf(data).length,
  };
}

/** POST /api/v1/ielts/speaking/sessions/{id}/ticket — reconnect ticket, single use. */
export async function fetchSpeakingTicket(attemptId: string): Promise<SpeakingTicket> {
  const res = await apiClient.post(ieltsPath('speaking', 'sessions', attemptId, 'ticket'));
  const data = unwrapApiData<SpeakingTicket | null>(res);
  if (!data || typeof data.ticket !== 'string' || typeof data.wsUrl !== 'string') {
    throw new BusinessError(500, '获取实时连接凭证失败：返回数据不完整');
  }
  return data;
}

/** GET /api/v1/ielts/speaking/sessions/{id}/status */
export async function fetchSpeakingSessionStatus(
  attemptId: string,
): Promise<SpeakingSessionStatus> {
  const res = await apiClient.get(ieltsPath('speaking', 'sessions', attemptId, 'status'));
  const data = unwrapApiData<SpeakingSessionStatus | null>(res);
  if (!data) throw new BusinessError(500, '获取评分状态失败：返回数据为空');
  return data;
}

/** GET /api/v1/ielts/speaking/sessions/{id} — room refresh / resume. */
export async function fetchSpeakingSession(attemptId: string): Promise<SpeakingSessionDetail> {
  const res = await apiClient.get(ieltsPath('speaking', 'sessions', attemptId));
  const data = unwrapApiData<SpeakingSessionDetail | null>(res);
  if (!data) throw new BusinessError(500, '获取口语场次失败：返回数据为空');
  return data;
}

/** POST /api/v1/ielts/speaking/sessions/{id}/end — idempotent HTTP fallback. */
export async function endSpeakingSession(
  attemptId: string,
  sessionId: string,
  reason: 'user' | 'timeout' | 'error' = 'user',
): Promise<EndSpeakingSessionResult> {
  const res = await apiClient.post(ieltsPath('speaking', 'sessions', attemptId, 'end'), {
    sessionId,
    reason,
  });
  return unwrapApiData<EndSpeakingSessionResult>(res);
}

function recordingFileName(blob: Blob): string {
  const type = (blob.type || '').toLowerCase();
  if (type.includes('ogg')) return 'speaking-live.ogg';
  if (type.includes('mp4') || type.includes('m4a')) return 'speaking-live.m4a';
  if (type.includes('wav')) return 'speaking-live.wav';
  return 'speaking-live.webm';
}

/** POST /api/v1/ielts/speaking/sessions/{id}/recording (multipart). */
export async function uploadSpeakingRecording(
  attemptId: string,
  blob: Blob,
  durationMs: number,
): Promise<UploadSpeakingRecordingResult> {
  const form = new FormData();
  const safeDuration = Number.isFinite(durationMs) ? Math.max(0, Math.round(durationMs)) : 0;
  form.append('durationMs', String(safeDuration));
  form.append('file', blob, recordingFileName(blob));
  const res = await apiClient.post(ieltsPath('speaking', 'sessions', attemptId, 'recording'), form);
  return unwrapApiData<UploadSpeakingRecordingResult>(res);
}

/** POST /api/v1/ielts/speaking/sessions/{id}/link */
export async function linkSpeakingSession(
  attemptId: string,
  lrwAttemptId: string,
): Promise<SpeakingLinkResult> {
  const res = await apiClient.post(ieltsPath('speaking', 'sessions', attemptId, 'link'), {
    linkedLrwAttemptId: lrwAttemptId,
  });
  return unwrapApiData<SpeakingLinkResult>(res);
}

/** GET /api/v1/ielts/speaking/sessions/{id}/link-candidates */
export async function fetchLinkCandidates(attemptId: string): Promise<SpeakingLinkCandidates> {
  const res = await apiClient.get(ieltsPath('speaking', 'sessions', attemptId, 'link-candidates'));
  const data = unwrapApiData<Partial<SpeakingLinkCandidates> | null>(res);
  return { rows: listOf(data) };
}

/** GET /api/v1/ielts/exams/{id}/report — reused by the WP6 report page. */
export async function fetchSpeakingReport(attemptId: string): Promise<ExamReport> {
  return fetchExamReport(attemptId);
}

const ERROR_COPY: Record<number, string> = {
  40901: '你还有一场进行中的口语考试，请先继续或结束后再开始。',
  40902: '本场已封存，请到报告页查看。',
  40912: '当前状态不允许这个操作，请返回口语首页。',
  40916: '这套题暂未开放实时口语，请换一套。',
  40917: '连接凭证已过期，请重新连接。',
  40918: '会话已中断且无法恢复，请重新开始一场。',
  42201: '这套口语题暂不可考，请换一套。',
  42204: '需要先同意录音才能开始考试。',
  42205: '麦克风不可用，请检查设备与浏览器权限。',
  42901: '操作太频繁，请稍后再试。',
  50301: 'AI 考官暂时不可用，请稍后重试或重考。',
  50302: 'AI 考官配额不足，请稍后重试。',
  50303: '评分队列已满，请稍后刷新报告。',
  403: '该功能需要付费会员。',
  401: '登录已过期，请重新登录。',
};

/** §6.7 error copy. Unknown business errors keep the server message. */
export function speakingLiveErrorMessage(error: unknown): string {
  if (error instanceof BusinessError) {
    return ERROR_COPY[error.code] ?? error.message ?? '请求失败，请稍后重试。';
  }
  if (error instanceof UnauthorizedError) return ERROR_COPY[401];
  if (error instanceof NetworkError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return '网络异常，请检查网络后重试。';
}
