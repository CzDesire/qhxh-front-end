import { apiClient } from '../../../lib/api';
import { adminPath } from '../hooks/useContentCrud';

/** 后端 job view 的 status 取值；无任务时是 idle。 */
export type IeltsPdfIngestStatus =
  'queued' | 'running' | 'cancelling' | 'cancelled' | 'done' | 'failed' | 'idle';

export const IELTS_PDF_SKILLS = ['listening', 'reading', 'writing', 'speaking'] as const;
export type IeltsPdfSkill = (typeof IELTS_PDF_SKILLS)[number];

/** 各科 section 上限，用于深链兜底（听力 4 Part / 阅读 3 Passage / 写作 2 Task / 口语 3 Part）。 */
const SECTION_LIMITS: Record<IeltsPdfSkill, number> = {
  listening: 4,
  reading: 3,
  writing: 2,
  speaking: 3,
};

const ACTIVE_STATUSES: readonly IeltsPdfIngestStatus[] = ['queued', 'running', 'cancelling'];
const ALL_STATUSES: readonly IeltsPdfIngestStatus[] = [
  'queued',
  'running',
  'cancelling',
  'cancelled',
  'done',
  'failed',
  'idle',
];

/** 单套 PDF 上限 50MB，与页面提示、后端限制保持一致。 */
export const IELTS_PDF_MAX_BYTES = 50 * 1024 * 1024;

export interface IeltsPdfReadinessFailure {
  code: string;
  path: string;
  message: string;
}

export interface IeltsPdfReadiness {
  passed: boolean;
  failures: IeltsPdfReadinessFailure[];
}

export interface IeltsPdfSkillSummary {
  sections: number;
  units: number;
  answers: number;
  issues: number;
}

export interface IeltsPdfWritingSummary {
  tasks: number;
  images: number;
  issues: number;
}

export interface IeltsPdfReportSummary {
  pages: number;
  listening: IeltsPdfSkillSummary;
  reading: IeltsPdfSkillSummary;
  writing: IeltsPdfWritingSummary;
  speaking: { parts: number };
  readiness: IeltsPdfReadiness;
  reviewFields: number;
}

export type IeltsPdfIssueLevel = 'info' | 'warn' | 'error';

export interface IeltsPdfIssue {
  level: IeltsPdfIssueLevel;
  skill: string;
  section: number | null;
  questionNo: number | null;
  code: string;
  message: string;
  suggestion: string | null;
}

export type IeltsPdfSectionStatus = 'ok' | 'warn' | 'error';

export interface IeltsPdfSectionReport {
  skill: string;
  no: number;
  status: IeltsPdfSectionStatus;
  confidence: number;
  sourcePages: number[];
  units: number;
}

export interface IeltsPdfReportData {
  version: number;
  summary: IeltsPdfReportSummary;
  issues: IeltsPdfIssue[];
  sections: IeltsPdfSectionReport[];
  pageMap: Record<string, unknown>[];
}

export interface IeltsPdfIngestStats {
  units: number;
  questions: number;
  sections: number;
  answers: number;
}

export interface IeltsPdfApplyResult {
  setId: number;
  setNo: string;
  applied: boolean;
  replayed: boolean;
  mode: string;
  created: boolean;
  sections: number;
  examPublishStatus: string;
  contentRevision: number | null;
  readiness: IeltsPdfReadiness;
  appliedAt: string | number | null;
}

export interface IeltsPdfIngestView {
  id: number | null;
  jobId: string;
  setId: number | null;
  status: IeltsPdfIngestStatus;
  phase: string;
  phaseLabel: string;
  progress: number;
  message: string | null;
  errorMsg: string | null;
  createdAt: string | number | null;
  updatedAt: string | number | null;
  packageReady: boolean;
  applied: boolean;
  appliedAt: string | number | null;
  active: boolean;
  duplicate: boolean;
  accepted: boolean;
  stats: IeltsPdfIngestStats | null;
  report: IeltsPdfReportData | null;
  readiness: IeltsPdfReadiness | null;
  warnings: string[];
  applyResult: IeltsPdfApplyResult | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value != null && typeof value === 'object' && !Array.isArray(value);
}

function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asStringOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function asNumberOrNull(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function asPositiveIntOrNull(value: unknown): number | null {
  const parsed = asNumberOrNull(value);
  if (parsed == null || !Number.isSafeInteger(parsed) || parsed < 1) return null;
  return parsed;
}

function asTimeOrNull(value: unknown): string | number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') return value;
  return null;
}

function asStatus(value: unknown): IeltsPdfIngestStatus {
  return typeof value === 'string' && (ALL_STATUSES as readonly string[]).includes(value)
    ? (value as IeltsPdfIngestStatus)
    : 'idle';
}

function asFailureList(raw: unknown): IeltsPdfReadinessFailure[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const row = asRecord(item);
    const message = asString(row.message);
    if (!message) return [];
    return [
      {
        code: asString(row.code),
        path: asString(row.path),
        message,
      },
    ];
  });
}

export function asReadiness(raw: unknown): IeltsPdfReadiness {
  const row = asRecord(raw);
  return {
    passed: row.passed === true,
    failures: asFailureList(row.failures),
  };
}

function asSkillSummary(raw: unknown): IeltsPdfSkillSummary {
  const row = asRecord(raw);
  return {
    sections: asNumber(row.sections),
    units: asNumber(row.units),
    answers: asNumber(row.answers),
    issues: asNumber(row.issues),
  };
}

function asWritingSummary(raw: unknown): IeltsPdfWritingSummary {
  const row = asRecord(raw);
  return {
    tasks: asNumber(row.tasks),
    images: asNumber(row.images),
    issues: asNumber(row.issues),
  };
}

function asIssueLevel(value: unknown): IeltsPdfIssueLevel {
  return value === 'error' || value === 'warn' ? value : 'info';
}

function asIssueList(raw: unknown): IeltsPdfIssue[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const row = asRecord(item);
    const message = asString(row.message);
    const code = asString(row.code);
    if (!message && !code) return [];
    return [
      {
        level: asIssueLevel(row.level),
        skill: asString(row.skill),
        section: asPositiveIntOrNull(row.section),
        questionNo: asPositiveIntOrNull(row.questionNo),
        code,
        message: message || code,
        suggestion: asStringOrNull(row.suggestion),
      },
    ];
  });
}

function asSectionStatus(value: unknown): IeltsPdfSectionStatus {
  if (value === 'warn' || value === 'error') return value;
  return 'ok';
}

function asSectionReportList(raw: unknown): IeltsPdfSectionReport[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const row = asRecord(item);
    return {
      skill: asString(row.skill),
      no: asNumber(row.no),
      status: asSectionStatus(row.status),
      confidence: asNumber(row.confidence),
      sourcePages: Array.isArray(row.sourcePages)
        ? row.sourcePages.flatMap((page) => {
            const n = asNumberOrNull(page);
            return n == null ? [] : [Math.trunc(n)];
          })
        : [],
      units: asNumber(row.units),
    };
  });
}

function asPageMap(raw: unknown): Record<string, unknown>[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => asRecord(item));
}

export function asPdfReport(raw: unknown): IeltsPdfReportData | null {
  if (!isRecord(raw)) return null;
  const summary = asRecord(raw.summary);
  const speaking = asRecord(summary.speaking);
  return {
    version: asNumber(raw.version, 1),
    summary: {
      pages: asNumber(summary.pages),
      listening: asSkillSummary(summary.listening),
      reading: asSkillSummary(summary.reading),
      writing: asWritingSummary(summary.writing),
      speaking: { parts: asNumber(speaking.parts) },
      readiness: asReadiness(summary.readiness),
      reviewFields: asNumber(summary.reviewFields),
    },
    issues: asIssueList(raw.issues),
    sections: asSectionReportList(raw.sections),
    pageMap: asPageMap(raw.pageMap),
  };
}

function asStats(raw: unknown): IeltsPdfIngestStats | null {
  if (!isRecord(raw)) return null;
  return {
    units: asNumber(raw.units),
    questions: asNumber(raw.questions),
    sections: asNumber(raw.sections),
    answers: asNumber(raw.answers),
  };
}

export function asPdfApplyResult(raw: unknown): IeltsPdfApplyResult | null {
  if (!isRecord(raw)) return null;
  return {
    setId: asNumber(raw.setId),
    setNo: asString(raw.setNo),
    applied: raw.applied === true,
    replayed: raw.replayed === true,
    mode: asString(raw.mode) || 'upsert',
    created: raw.created === true,
    sections: asNumber(raw.sections),
    examPublishStatus: asString(raw.examPublishStatus) || 'draft',
    contentRevision: asNumberOrNull(raw.contentRevision),
    readiness: asReadiness(raw.readiness),
    appliedAt: asTimeOrNull(raw.appliedAt),
  };
}

function asWarnings(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const text = asString(item);
    return text ? [text] : [];
  });
}

/**
 * 防御性解析后端 job view：字段缺失时给默认值，报告 / readiness / applyResult 允许为空。
 * 拦截器已经把 R.data 解出来，所以这里直接吃业务对象。
 */
export function asPdfIngestView(raw: unknown): IeltsPdfIngestView {
  const row = asRecord(raw);
  const status = asStatus(row.status);
  const report = asPdfReport(row.report);
  const readiness =
    row.readiness != null ? asReadiness(row.readiness) : report ? report.summary.readiness : null;
  const progressRaw = asNumber(row.progress, status === 'done' ? 100 : 0);
  return {
    id: asNumberOrNull(row.id),
    jobId: row.jobId == null ? '' : String(row.jobId),
    setId: asNumberOrNull(row.setId),
    status,
    phase: asString(row.phase) || status,
    phaseLabel: asString(row.phaseLabel),
    progress: Math.max(0, Math.min(100, progressRaw)),
    message: asStringOrNull(row.message),
    errorMsg: asStringOrNull(row.errorMsg),
    createdAt: asTimeOrNull(row.createdAt),
    updatedAt: asTimeOrNull(row.updatedAt),
    packageReady: row.packageReady === true,
    applied: row.applied === true,
    appliedAt: asTimeOrNull(row.appliedAt),
    active: typeof row.active === 'boolean' ? row.active : isPdfIngestActive(status),
    duplicate: row.duplicate === true,
    accepted: row.accepted === true,
    stats: asStats(row.stats),
    report,
    readiness,
    warnings: asWarnings(row.warnings),
    applyResult: asPdfApplyResult(row.applyResult),
  };
}

/** queued / running / cancelling 都算进行中，需要继续轮询。 */
export function isPdfIngestActive(status?: string | null): boolean {
  return typeof status === 'string' && (ACTIVE_STATUSES as readonly string[]).includes(status);
}

export function isIeltsPdfSkill(value: unknown): value is IeltsPdfSkill {
  return typeof value === 'string' && (IELTS_PDF_SKILLS as readonly string[]).includes(value);
}

/** 把深链里的 section 收敛到该科合法范围；非法/缺省返回 null。 */
export function clampIeltsPdfSection(
  skill: string,
  section: number | null | undefined,
): number | null {
  if (!isIeltsPdfSkill(skill)) return null;
  if (section == null || !Number.isFinite(section)) return null;
  const rounded = Math.trunc(section);
  if (rounded < 1) return null;
  return Math.min(rounded, SECTION_LIMITS[skill]);
}

/**
 * 解析报告里的问题跳转地址。section 缺省为 1，writing 的 section 即 Task 号；
 * 有题号时追加 q 参数。非法 skill 返回空串，由调用方决定是否可点击。
 */
export function reportJumpPath(
  setId: number | string,
  skill: string,
  section?: number | null,
  questionNo?: number | null,
): string {
  if (!isIeltsPdfSkill(skill)) return '';
  const params = new URLSearchParams();
  params.set('skill', skill);
  params.set('section', String(clampIeltsPdfSection(skill, section) ?? 1));
  if (questionNo != null && Number.isSafeInteger(questionNo) && questionNo > 0) {
    params.set('q', String(questionNo));
  }
  return `/content/ielts-sets/${encodeURIComponent(String(setId))}?${params.toString()}`;
}

export interface IeltsPdfSubmitInput {
  fileUrl: string;
  fileName: string;
}

/** 提交解析任务；已有活跃任务时后端返回 duplicate:true 的现有 job。 */
export async function submitPdfIngest(
  setId: number,
  input: IeltsPdfSubmitInput,
): Promise<IeltsPdfIngestView> {
  const data = await apiClient.post(adminPath('ielts-sets', setId, 'pdf-ingest'), {
    fileUrl: input.fileUrl,
    fileName: input.fileName,
  });
  return asPdfIngestView(data);
}

/** 最近一次解析任务；没有任务时后端返回 {status:'idle', setId}。 */
export async function fetchLatestPdfIngest(setId: number): Promise<IeltsPdfIngestView> {
  const data = await apiClient.get(adminPath('ielts-sets', setId, 'pdf-ingest', 'latest'));
  return asPdfIngestView(data);
}

export async function fetchPdfIngestJob(setId: number, jobId: string): Promise<IeltsPdfIngestView> {
  const data = await apiClient.get(adminPath('ielts-sets', setId, 'pdf-ingest', 'jobs', jobId));
  return asPdfIngestView(data);
}

export async function cancelPdfIngest(setId: number, jobId: string): Promise<IeltsPdfIngestView> {
  const data = await apiClient.post(
    adminPath('ielts-sets', setId, 'pdf-ingest', 'jobs', jobId, 'cancel'),
  );
  return asPdfIngestView(data);
}

/** 载入草稿（只进 draft，不发布）；重复调用后端返回第一次的结果并带 replayed:true。 */
export async function applyPdfIngest(
  setId: number,
  jobId: string,
  mode: 'upsert' = 'upsert',
): Promise<IeltsPdfApplyResult> {
  const data = await apiClient.post(
    adminPath('ielts-sets', setId, 'pdf-ingest', 'jobs', jobId, 'apply'),
    { mode },
  );
  const result = asPdfApplyResult(data);
  if (!result) throw new Error('载入草稿没有返回结果');
  return result;
}

/** 调试用原始套题包 JSON（未替换 assets 占位符，可能很大）。 */
export async function fetchPdfIngestPackage(
  setId: number,
  jobId: string,
): Promise<Record<string, unknown>> {
  const data = await apiClient.get(
    adminPath('ielts-sets', setId, 'pdf-ingest', 'jobs', jobId, 'package'),
  );
  return asRecord(data);
}
