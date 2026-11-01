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
import { adminPath } from '../hooks/useContentCrud';

export type ExamPublishTarget = 'draft' | 'ready' | 'reviewable' | 'archived';

export interface ExamPublishFailure {
  code: string;
  path: string;
  message: string;
}

export interface ExamPublishResult {
  target: string | null;
  examPublishStatus: string;
  speakingReady: boolean;
  applied: boolean;
  failures: ExamPublishFailure[];
}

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

function asRecord(raw: unknown): Record<string, unknown> {
  return raw != null && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
}

export function readActiveAttemptId(data: unknown): string | null {
  const raw = asRecord(data).activeAttemptId;
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw);
  return null;
}

export function readActiveKind(data: unknown): string | null {
  const raw = asRecord(data).activeKind;
  return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
}

function asPublishResult(raw: unknown): ExamPublishResult {
  const row = asRecord(raw);
  const failures = Array.isArray(row.failures)
    ? row.failures.flatMap((item) => {
        const failure = asRecord(item);
        const message = typeof failure.message === 'string' ? failure.message : '';
        if (!message) return [];
        return [
          {
            code: typeof failure.code === 'string' ? failure.code : '',
            path: typeof failure.path === 'string' ? failure.path : '',
            message,
          },
        ];
      })
    : [];
  return {
    target: typeof row.target === 'string' ? row.target : null,
    examPublishStatus: typeof row.examPublishStatus === 'string' ? row.examPublishStatus : 'draft',
    speakingReady: row.speakingReady === true,
    applied: row.applied === true,
    failures,
  };
}

export async function fetchExamReadiness(setId: number): Promise<ExamPublishResult> {
  const data = await apiClient.post(adminPath('ielts-sets', setId, 'exam-readiness'));
  return asPublishResult(data);
}

export async function publishExamSet(
  setId: number,
  target: ExamPublishTarget,
): Promise<ExamPublishResult> {
  const data = await apiClient.post(adminPath('ielts-sets', setId, 'exam-publish'), { target });
  return asPublishResult(data);
}

export interface ExamImportResult {
  setId: number;
  setNo: string;
  title: string;
  created: boolean;
  mode: string;
  sections: number;
  examPublishStatus: string;
  contentRevision: number | null;
  readiness: ExamPublishResult;
  dryRun: boolean;
  rolledBack: boolean;
}

/** 整套导入：body 是套题包 JSON。dryRun 会写一遍再回滚，用来先看 readiness。 */
export async function importExamPackage(
  pkg: unknown,
  options: { mode?: string; dryRun?: boolean } = {},
): Promise<ExamImportResult> {
  const data = await apiClient.post(adminPath('ielts-sets', 'import'), pkg, {
    params: {
      mode: options.mode ?? 'upsert',
      dryRun: options.dryRun ? 'true' : 'false',
    },
  });
  const row = asRecord(data);
  return {
    setId: Number(row.setId),
    setNo: typeof row.setNo === 'string' ? row.setNo : '',
    title: typeof row.title === 'string' ? row.title : '',
    created: row.created === true,
    mode: typeof row.mode === 'string' ? row.mode : 'upsert',
    sections: Number(row.sections ?? 0),
    examPublishStatus: typeof row.examPublishStatus === 'string' ? row.examPublishStatus : 'draft',
    contentRevision: typeof row.contentRevision === 'number' ? row.contentRevision : null,
    readiness: asPublishResult(row.readiness),
    dryRun: row.dryRun === true,
    rolledBack: row.rolledBack === true,
  };
}

/** 拦截器在 code===200 时已解开 data，axios 类型仍是 AxiosResponse。 */
function unwrapped<T>(value: unknown): T {
  return value as unknown as T;
}

/** 管理端 token。宽度不足时调用方不得进入这里。 */
export async function startPreviewExam(
  setId: number,
  viewportWidth: number,
): Promise<ExamStartResult> {
  const data = await apiClient.post(ieltsPath('exams'), {
    setId: String(setId),
    preview: true,
    kind: 'lrw',
    viewportWidth,
  });
  return unwrapped<ExamStartResult>(data);
}

export async function openExamSession(
  attemptId: string,
  clientId: string,
): Promise<ExamSessionResult> {
  const data = await apiClient.post(ieltsPath('exams', attemptId, 'session'), { clientId });
  return unwrapped<ExamSessionResult>(data);
}

const sessionInflight = new Map<string, Promise<ExamSessionResult>>();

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
  const data = await apiClient.get(ieltsPath('exams', attemptId));
  return unwrapped<ExamPaper>(data);
}

export async function fetchExamClock(attemptId: string): Promise<ExamClock> {
  const data = await apiClient.get(ieltsPath('exams', attemptId, 'clock'));
  return unwrapped<ExamClock>(data);
}

export async function ackExamPlayback(
  attemptId: string,
  body: { sessionEpoch: number; observedDurationMs?: number },
): Promise<ExamClock> {
  const data = await apiClient.post(ieltsPath('exams', attemptId, 'playback-ack'), body);
  return unwrapped<ExamClock>(data);
}

export async function heartbeatExam(attemptId: string, body: HeartbeatRequest): Promise<ExamClock> {
  const data = await apiClient.post(ieltsPath('exams', attemptId, 'heartbeat'), {
    sessionEpoch: body.sessionEpoch,
    section: body.section,
    online: body.online,
    autoplayBlocked: body.autoplayBlocked,
    queuePending: body.queuePending,
  });
  return unwrapped<ExamClock>(data);
}

export async function reportExamAudioPosition(
  attemptId: string,
  body: { sessionEpoch: number; audioPositionMs: number },
): Promise<AudioPositionResult> {
  const data = await apiClient.post(ieltsPath('exams', attemptId, 'audio-position'), {
    sessionEpoch: body.sessionEpoch,
    audioPositionMs: body.audioPositionMs,
  });
  return unwrapped<AudioPositionResult>(data);
}

export async function saveExamAnswers(
  attemptId: string,
  body: AnswerPatch,
): Promise<AnswerSaveResult> {
  const data = await apiClient.post(ieltsPath('exams', attemptId, 'answers'), {
    sessionEpoch: body.sessionEpoch,
    clientSeq: body.clientSeq,
    answers: body.answers,
    highlights: body.highlights,
    notes: body.notes,
    flags: body.flags,
    part2Notes: body.part2Notes,
  });
  return unwrapped<AnswerSaveResult>(data);
}

export async function advanceExam(
  attemptId: string,
  body: { sessionEpoch: number; fromSection: ExamSection; confirm: true },
): Promise<ExamClock> {
  const data = await apiClient.post(ieltsPath('exams', attemptId, 'advance'), {
    sessionEpoch: body.sessionEpoch,
    fromSection: body.fromSection,
    confirm: true,
  });
  return unwrapped<ExamClock>(data);
}

export async function submitExam(
  attemptId: string,
  sessionEpoch: number,
  reason: 'confirm' | 'abandon',
): Promise<ExamSubmitResult> {
  const data = await apiClient.post(ieltsPath('exams', attemptId, 'submit'), {
    sessionEpoch,
    reason,
  });
  return unwrapped<ExamSubmitResult>(data);
}

export interface AdminAttemptScores {
  listening: number | null;
  reading: number | null;
  writing: number | null;
  speaking: number | null;
  overall: number | null;
}

export interface AdminAttemptRow {
  attemptId: string;
  setId: string;
  setTitle: string | null;
  examType: string | null;
  kind: string;
  status: string;
  submittedAt: number | null;
  durationMs: number | null;
  countsForPortrait: boolean;
  scores: AdminAttemptScores | null;
  voidReason: string | null;
  studentId: string | null;
  studentName: string | null;
  phonenumber: string | null;
}

export interface AdminAttemptItem {
  questionId: string;
  qNo: number | null;
  skill: string;
  qType: string;
  stem: string | null;
  userAnswer: string | string[] | null;
  correct: boolean | null;
}

export interface AdminAttemptEssay {
  questionId: string;
  taskNo: number | null;
  taskKind: string | null;
  text: string;
  wordCount: number | null;
  minWords: number | null;
}

export interface AdminAttemptDetail {
  attemptId: string;
  kind: string;
  status: string;
  examType: string | null;
  setId: string;
  submittedAt: number | null;
  submitReason: string | null;
  writingNotice: string | null;
  scores: AdminAttemptScores | null;
  items: AdminAttemptItem[];
  essays: AdminAttemptEssay[];
  clock: ExamClock | null;
  heartbeatAt: number | null;
  queuePending: boolean | null;
  autoplayBlocked: boolean | null;
  scoreVersions: { id: string; source: string | null; createdAt: number | null }[];
  jobs: {
    skill: string | null;
    status: string | null;
    attemptNo: number | null;
    lastError: string | null;
  }[];
}

export interface AdminAttemptQuery {
  userId: string;
  includeStaff?: '1';
}

function scoreOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asScores(raw: unknown): AdminAttemptScores | null {
  if (raw == null) return null;
  const row = asRecord(raw);
  return {
    listening: scoreOrNull(row.listening),
    reading: scoreOrNull(row.reading),
    writing: scoreOrNull(row.writing),
    speaking: scoreOrNull(row.speaking),
    overall: scoreOrNull(row.overall),
  };
}

function asAttemptRow(raw: unknown): AdminAttemptRow | null {
  const row = asRecord(raw);
  const attemptId = row.attemptId;
  if (typeof attemptId !== 'string' && typeof attemptId !== 'number') return null;
  return {
    attemptId: String(attemptId),
    setId: row.setId == null ? '' : String(row.setId),
    setTitle: typeof row.setTitle === 'string' ? row.setTitle : null,
    examType: typeof row.examType === 'string' ? row.examType : null,
    kind: typeof row.kind === 'string' ? row.kind : '',
    status: typeof row.status === 'string' ? row.status : '',
    submittedAt: scoreOrNull(row.submittedAt),
    durationMs: scoreOrNull(row.durationMs),
    countsForPortrait: row.countsForPortrait === true,
    scores: asScores(row.scores),
    voidReason: typeof row.voidReason === 'string' ? row.voidReason : null,
    studentId: row.studentId == null ? null : String(row.studentId),
    studentName: typeof row.studentName === 'string' ? row.studentName : null,
    phonenumber: typeof row.phonenumber === 'string' ? row.phonenumber : null,
  };
}

export async function fetchAdminAttempts(query: AdminAttemptQuery): Promise<AdminAttemptRow[]> {
  const params: Record<string, string> = { userId: query.userId };
  if (query.includeStaff === '1') params.includeStaff = '1';
  const data = await apiClient.get(adminPath('ielts', 'ielts', 'attempts'), { params });
  const rows = asRecord(data).rows;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row) => {
    const item = asAttemptRow(row);
    return item ? [item] : [];
  });
}

function asAnswer(value: unknown): string | string[] | null {
  if (typeof value === 'string') return value;
  if (Array.isArray(value) && value.every((item) => typeof item === 'string')) return value;
  return null;
}

function asDetail(raw: unknown): AdminAttemptDetail {
  const row = asRecord(raw);
  const items = Array.isArray(row.items)
    ? row.items.flatMap((item) => {
        const entry = asRecord(item);
        if (entry.questionId == null) return [];
        return [
          {
            questionId: String(entry.questionId),
            qNo: scoreOrNull(entry.qNo),
            skill: typeof entry.skill === 'string' ? entry.skill : '',
            qType: typeof entry.qType === 'string' ? entry.qType : '',
            stem: typeof entry.stem === 'string' ? entry.stem : null,
            userAnswer: asAnswer(entry.userAnswer),
            correct: typeof entry.correct === 'boolean' ? entry.correct : null,
          },
        ];
      })
    : [];
  const essays = Array.isArray(row.essays)
    ? row.essays.flatMap((item) => {
        const entry = asRecord(item);
        return [
          {
            questionId: entry.questionId == null ? '' : String(entry.questionId),
            taskNo: scoreOrNull(entry.taskNo),
            taskKind: typeof entry.taskKind === 'string' ? entry.taskKind : null,
            text: typeof entry.text === 'string' ? entry.text : '',
            wordCount: scoreOrNull(entry.wordCount),
            minWords: scoreOrNull(entry.minWords),
          },
        ];
      })
    : [];
  const versions = Array.isArray(row.scoreVersions)
    ? row.scoreVersions.flatMap((item) => {
        const entry = asRecord(item);
        if (entry.id == null) return [];
        return [
          {
            id: String(entry.id),
            source: typeof entry.source === 'string' ? entry.source : null,
            createdAt: scoreOrNull(entry.createdAt),
          },
        ];
      })
    : [];
  const jobs = Array.isArray(row.jobs)
    ? row.jobs.map((item) => {
        const entry = asRecord(item);
        return {
          skill: typeof entry.skill === 'string' ? entry.skill : null,
          status: typeof entry.status === 'string' ? entry.status : null,
          attemptNo: scoreOrNull(entry.attemptNo),
          lastError: typeof entry.lastError === 'string' ? entry.lastError : null,
        };
      })
    : [];
  const clock =
    row.clock != null && typeof row.clock === 'object' ? (row.clock as ExamClock) : null;
  return {
    attemptId: row.attemptId == null ? '' : String(row.attemptId),
    kind: typeof row.kind === 'string' ? row.kind : '',
    status: typeof row.status === 'string' ? row.status : '',
    examType: typeof row.examType === 'string' ? row.examType : null,
    setId: row.setId == null ? '' : String(row.setId),
    submittedAt: scoreOrNull(row.submittedAt),
    submitReason: typeof row.submitReason === 'string' ? row.submitReason : null,
    writingNotice: typeof row.writingNotice === 'string' ? row.writingNotice : null,
    scores: asScores(row.scores),
    items,
    essays,
    clock,
    heartbeatAt: scoreOrNull(row.heartbeatAt),
    queuePending: typeof row.queuePending === 'boolean' ? row.queuePending : null,
    autoplayBlocked: typeof row.autoplayBlocked === 'boolean' ? row.autoplayBlocked : null,
    scoreVersions: versions,
    jobs,
  };
}

export async function fetchAdminAttempt(attemptId: string): Promise<AdminAttemptDetail> {
  const data = await apiClient.get(adminPath('ielts', 'ielts', 'attempts', attemptId));
  return asDetail(data);
}

export interface AdminAttemptVoidResult {
  attemptId: string;
  status: string;
  voidReason: string | null;
  voidedAt: number | null;
  countsForPortrait: false;
}

export interface AdminAttemptDeleteResult {
  attemptId: string;
  mode: 'recording' | 'full';
  deletedAt: number | null;
}

function asVoidResult(raw: unknown): AdminAttemptVoidResult {
  const row = asRecord(raw);
  return {
    attemptId: row.attemptId == null ? '' : String(row.attemptId),
    status: typeof row.status === 'string' ? row.status : '',
    voidReason: typeof row.voidReason === 'string' ? row.voidReason : null,
    voidedAt: scoreOrNull(row.voidedAt),
    countsForPortrait: false,
  };
}

function asDeleteResult(raw: unknown): AdminAttemptDeleteResult {
  const row = asRecord(raw);
  return {
    attemptId: row.attemptId == null ? '' : String(row.attemptId),
    mode: row.mode === 'full' ? 'full' : 'recording',
    deletedAt: scoreOrNull(row.deletedAt),
  };
}

/**
 * 作废：保留场次和答案，只改 status/voidReason，并取消判分任务。
 * 不等于删除；原因必填 1–500 字。
 */
export async function voidAdminAttempt(
  attemptId: string,
  reason: string,
): Promise<AdminAttemptVoidResult> {
  const data = await apiClient.post(adminPath('ielts', 'ielts', 'attempts', attemptId, 'void'), {
    reason: reason.trim(),
  });
  return asVoidResult(data);
}

/**
 * 合规删除：recording 仅删除录音和音频授权；full 还清空答案/作文/笔记并打 deletedAt。
 * 删除不等于作废，必须显式选择 mode 并填写原因。
 */
export async function deleteAdminAttempt(
  attemptId: string,
  mode: 'recording' | 'full',
  reason: string,
): Promise<AdminAttemptDeleteResult> {
  const data = await apiClient.post(adminPath('ielts', 'ielts', 'attempts', attemptId, 'delete'), {
    mode,
    reason: reason.trim(),
  });
  return asDeleteResult(data);
}
