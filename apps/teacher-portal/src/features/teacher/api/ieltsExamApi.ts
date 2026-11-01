import { apiGet, apiPut } from '@qhxh/api';

/**
 * 教师雅思考试 API。路径与字段严格按 TECH-雅思真题考试-实现交接 §1.6。
 * axios 拦截器在 code===200 时已经剥掉信封；错误是 BusinessError(code, message, data)。
 * 所有时间字段都是 epoch 毫秒 number，这里不做字符串日期解析。
 */

const BASE = '/api/v1/teacher/ielts';

export type TeacherInboxReason =
  'new' | 'score_failed' | 'voice_invalid' | 'writing_below_6' | 'high_variance' | 'possible_proxy';

export interface TeacherInboxRow {
  attemptId: string;
  studentId: string;
  studentName: string | null;
  setId: string | null;
  setTitle: string | null;
  kind: string;
  status: string;
  submittedAt: number | null;
  reason: TeacherInboxReason | string;
}

export interface TeacherInboxResult {
  count: number;
  rows: TeacherInboxRow[];
}

export interface TeacherAttemptScores {
  listening: number | null;
  reading: number | null;
  writing: number | null;
  writingState?: string | null;
  speaking: number | null;
  overall: number | null;
}

export interface TeacherAttemptRow {
  attemptId: string;
  setId: string;
  setTitle: string | null;
  examType: string | null;
  kind: string;
  status: string;
  submittedAt: number | null;
  durationMs: number | null;
  countsForPortrait: boolean;
  scores: TeacherAttemptScores | null;
  voidReason: string | null;
  studentId: string;
  studentName: string | null;
}

export interface TeacherExamClock {
  serverNow: number | null;
  status: string | null;
  section: string | null;
  sectionDeadline: number | null;
  transitionDeadline: number | null;
  nextSection: string | null;
  startedAt: number | null;
  playbackAckAt: number | null;
  uploadDeadline: number | null;
  audioDurationMs: number | null;
  audioPositionMs: number | null;
  playbackPhase: string | null;
  sealed: boolean;
  sessionEpoch: number | null;
  submitReason: string | null;
}

export interface TeacherAttemptItem {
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

export interface TeacherAttemptEssay {
  questionId: string;
  taskNo: number | null;
  taskKind: string | null;
  text: string;
  wordCount: number | null;
  minWords: number | null;
}

export interface TeacherExamNote {
  authorId: string | null;
  authorName: string | null;
  body: string;
  createdAt: number | null;
  updatedAt: number | null;
}

export interface TeacherScoreBand {
  band?: number | null;
  criteria?: Record<string, number | null> | null;
}

export type TeacherScoreSkillValue = number | TeacherScoreBand | null;

export interface TeacherScore {
  listening?: TeacherScoreSkillValue;
  reading?: TeacherScoreSkillValue;
  writing?: TeacherScoreSkillValue;
  speaking?: TeacherScoreSkillValue;
  updatedAt?: number | null;
  teacherId?: string | null;
}

export interface TeacherScorePayload {
  listening: number | null;
  reading: number | null;
  /** 写作可扁平 band，也可 {band, criteria}；未改 band 时保留已有 criteria。 */
  writing: TeacherScoreSkillValue;
  speaking: TeacherScoreSkillValue;
}

export interface TeacherScoreVersion {
  id: string;
  source: string | null;
  createdAt: number | null;
}

export interface TeacherExamJob {
  skill: string | null;
  status: string | null;
  attemptNo: number | null;
  lastError: string | null;
}

export interface TeacherReplayAudio {
  url: string;
  expiresInSec: number;
}

export interface TeacherAttemptDetail {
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
  scores: TeacherAttemptScores | null;
  teacherScore: TeacherScore | null;
  writingNotice: string | null;
  writingDetail: Record<string, unknown> | null;
  items: TeacherAttemptItem[] | null;
  essays: TeacherAttemptEssay[] | null;
  audioReplay: TeacherReplayAudio | null;
  notes: string;
  notesFromTeachers: TeacherExamNote[];
  clock: TeacherExamClock | null;
  heartbeatAt: number | null;
  queuePending: boolean | null;
  autoplayBlocked: boolean | null;
  scoreVersions: TeacherScoreVersion[];
  jobs: TeacherExamJob[];
}

export interface TeacherAttemptQuery {
  studentId: string;
  status?: string;
  setId?: string;
  /** epoch 毫秒 */
  from?: number;
  /** epoch 毫秒 */
  to?: number;
  scoreFailed?: boolean;
  voided?: boolean;
}

export interface IeltsExamSetOption {
  setId: string;
  title: string;
  date: string | null;
  examType: string | null;
  examPublishStatus: string;
}

export interface TeacherDistributionMean {
  listening: number | null;
  reading: number | null;
  writing: number | null;
  speaking: number | null;
}

export interface TeacherDistributionNotSubmitted {
  studentId: string;
  studentName: string | null;
}

export interface TeacherDistributionBelow6 extends TeacherDistributionNotSubmitted {
  skill: string;
  band: number | null;
}

/** 班级分布只读聚合，字段严格对齐 GET /teacher/ielts/sets/{setId}/distribution。 */
export interface TeacherSetDistribution {
  setId: string;
  studentCount: number;
  mean: TeacherDistributionMean;
  below6: TeacherDistributionBelow6[];
  notSubmitted: TeacherDistributionNotSubmitted[];
}

function asRecord(raw: unknown): Record<string, unknown> {
  return raw != null && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
}

function asNumber(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  return null;
}

function asText(raw: unknown): string | null {
  return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
}

function asId(raw: unknown): string {
  if (typeof raw === 'string') return raw;
  if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw);
  return '';
}

function asBoolean(raw: unknown): boolean | null {
  return typeof raw === 'boolean' ? raw : null;
}

function asAnswer(raw: unknown): string | string[] | null {
  if (typeof raw === 'string') return raw;
  if (Array.isArray(raw) && raw.every((item) => typeof item === 'string')) {
    return raw as string[];
  }
  return null;
}

function asInboxRow(raw: unknown): TeacherInboxRow | null {
  const row = asRecord(raw);
  const attemptId = asId(row.attemptId);
  if (!attemptId) return null;
  return {
    attemptId,
    studentId: asId(row.studentId),
    studentName: asText(row.studentName),
    setId: asId(row.setId) || null,
    setTitle: asText(row.setTitle),
    kind: typeof row.kind === 'string' ? row.kind : '',
    status: typeof row.status === 'string' ? row.status : '',
    submittedAt: asNumber(row.submittedAt),
    reason: typeof row.reason === 'string' ? row.reason : '',
  };
}

function asScores(raw: unknown): TeacherAttemptScores | null {
  if (raw == null) return null;
  const row = asRecord(raw);
  return {
    listening: asNumber(row.listening),
    reading: asNumber(row.reading),
    writing: asNumber(row.writing),
    writingState: typeof row.writingState === 'string' ? row.writingState : null,
    speaking: asNumber(row.speaking),
    overall: asNumber(row.overall),
  };
}

function asAttemptRow(raw: unknown): TeacherAttemptRow | null {
  const row = asRecord(raw);
  const attemptId = asId(row.attemptId);
  if (!attemptId) return null;
  return {
    attemptId,
    setId: asId(row.setId),
    setTitle: asText(row.setTitle),
    examType: typeof row.examType === 'string' ? row.examType : null,
    kind: typeof row.kind === 'string' ? row.kind : '',
    status: typeof row.status === 'string' ? row.status : '',
    submittedAt: asNumber(row.submittedAt),
    durationMs: asNumber(row.durationMs),
    countsForPortrait: row.countsForPortrait === true,
    scores: asScores(row.scores),
    voidReason: asText(row.voidReason),
    studentId: asId(row.studentId),
    studentName: asText(row.studentName),
  };
}

function asItems(raw: unknown): TeacherAttemptItem[] | null {
  if (!Array.isArray(raw)) return null;
  return raw.flatMap((item) => {
    const entry = asRecord(item);
    const questionId = asId(entry.questionId);
    if (!questionId) return [];
    return [
      {
        questionId,
        qNo: asNumber(entry.qNo),
        skill: typeof entry.skill === 'string' ? entry.skill : '',
        qType: typeof entry.qType === 'string' ? entry.qType : '',
        stem: asText(entry.stem),
        userAnswer: asAnswer(entry.userAnswer),
        correct: asBoolean(entry.correct),
        correctAnswer: asAnswer(entry.correctAnswer),
        locator: asText(entry.locator),
        explanation: asText(entry.explanation),
        diagnosis: asText(entry.diagnosis),
      },
    ];
  });
}

function asEssays(raw: unknown): TeacherAttemptEssay[] | null {
  if (!Array.isArray(raw)) return null;
  return raw.map((item) => {
    const entry = asRecord(item);
    return {
      questionId: asId(entry.questionId),
      taskNo: asNumber(entry.taskNo),
      taskKind: typeof entry.taskKind === 'string' ? entry.taskKind : null,
      text: typeof entry.text === 'string' ? entry.text : '',
      wordCount: asNumber(entry.wordCount),
      minWords: asNumber(entry.minWords),
    };
  });
}

function asNotes(raw: unknown): TeacherExamNote[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const entry = asRecord(item);
    const body = typeof entry.body === 'string' ? entry.body : '';
    const authorName = asText(entry.authorName);
    const authorId = asText(entry.authorId);
    if (!body && !authorName && !authorId) return [];
    return [
      {
        authorId,
        authorName,
        body,
        createdAt: asNumber(entry.createdAt),
        updatedAt: asNumber(entry.updatedAt),
      },
    ];
  });
}

function asScoreVersion(raw: unknown): TeacherScoreVersion | null {
  const entry = asRecord(raw);
  const id = asId(entry.id);
  if (!id) return null;
  return {
    id,
    source: typeof entry.source === 'string' ? entry.source : null,
    createdAt: asNumber(entry.createdAt),
  };
}

function asJob(raw: unknown): TeacherExamJob {
  const entry = asRecord(raw);
  return {
    skill: typeof entry.skill === 'string' ? entry.skill : null,
    status: typeof entry.status === 'string' ? entry.status : null,
    attemptNo: asNumber(entry.attemptNo),
    lastError: asText(entry.lastError),
  };
}

function asClock(raw: unknown): TeacherExamClock | null {
  if (raw == null || typeof raw !== 'object') return null;
  const row = asRecord(raw);
  return {
    serverNow: asNumber(row.serverNow),
    status: typeof row.status === 'string' ? row.status : null,
    section: typeof row.section === 'string' ? row.section : null,
    sectionDeadline: asNumber(row.sectionDeadline),
    transitionDeadline: asNumber(row.transitionDeadline),
    nextSection: typeof row.nextSection === 'string' ? row.nextSection : null,
    startedAt: asNumber(row.startedAt),
    playbackAckAt: asNumber(row.playbackAckAt),
    uploadDeadline: asNumber(row.uploadDeadline),
    audioDurationMs: asNumber(row.audioDurationMs),
    audioPositionMs: asNumber(row.audioPositionMs),
    playbackPhase: typeof row.playbackPhase === 'string' ? row.playbackPhase : null,
    sealed: row.sealed === true,
    sessionEpoch: asNumber(row.sessionEpoch),
    submitReason: typeof row.submitReason === 'string' ? row.submitReason : null,
  };
}

function asTeacherScore(raw: unknown): TeacherScore | null {
  if (raw == null || typeof raw !== 'object') return null;
  const row = asRecord(raw);
  return {
    listening: (row.listening ?? null) as TeacherScoreSkillValue,
    reading: (row.reading ?? null) as TeacherScoreSkillValue,
    writing: (row.writing ?? null) as TeacherScoreSkillValue,
    speaking: (row.speaking ?? null) as TeacherScoreSkillValue,
    updatedAt: asNumber(row.updatedAt),
    teacherId: asText(row.teacherId),
  };
}

function asDetail(raw: unknown): TeacherAttemptDetail {
  const row = asRecord(raw);
  const replay = asRecord(row.audioReplay);
  return {
    attemptId: asId(row.attemptId),
    kind: typeof row.kind === 'string' ? row.kind : '',
    status: typeof row.status === 'string' ? row.status : '',
    examType: typeof row.examType === 'string' ? row.examType : null,
    setId: asId(row.setId),
    submittedAt: asNumber(row.submittedAt),
    submitReason: typeof row.submitReason === 'string' ? row.submitReason : null,
    durationMs: asNumber(row.durationMs),
    voidReason: asText(row.voidReason),
    disclaimer: asText(row.disclaimer),
    scores: asScores(row.scores),
    teacherScore: asTeacherScore(row.teacherScore),
    writingNotice: asText(row.writingNotice),
    writingDetail:
      row.writingDetail != null && typeof row.writingDetail === 'object'
        ? (row.writingDetail as Record<string, unknown>)
        : null,
    items: asItems(row.items),
    essays: asEssays(row.essays),
    audioReplay:
      typeof replay.url === 'string' && replay.url.trim()
        ? {
            url: replay.url,
            expiresInSec: asNumber(replay.expiresInSec) ?? 0,
          }
        : null,
    notes: typeof row.notes === 'string' ? row.notes : '',
    notesFromTeachers: asNotes(row.notesFromTeachers),
    clock: asClock(row.clock),
    heartbeatAt: asNumber(row.heartbeatAt),
    queuePending: asBoolean(row.queuePending),
    autoplayBlocked: asBoolean(row.autoplayBlocked),
    scoreVersions: Array.isArray(row.scoreVersions)
      ? row.scoreVersions.flatMap((item) => {
          const version = asScoreVersion(item);
          return version ? [version] : [];
        })
      : [],
    jobs: Array.isArray(row.jobs) ? row.jobs.map(asJob) : [],
  };
}

function asDistributionStudent(raw: unknown): TeacherDistributionNotSubmitted | null {
  const row = asRecord(raw);
  const studentId = asId(row.studentId);
  if (!studentId) return null;
  return { studentId, studentName: asText(row.studentName) };
}

function asDistributionBelow6(raw: unknown): TeacherDistributionBelow6 | null {
  const student = asDistributionStudent(raw);
  if (!student) return null;
  const row = asRecord(raw);
  if (typeof row.skill !== 'string' || !row.skill) return null;
  return { ...student, skill: row.skill, band: asNumber(row.band) };
}

function asDistribution(raw: unknown, fallbackSetId: string): TeacherSetDistribution {
  const row = asRecord(raw);
  const mean = asRecord(row.mean);
  const below6 = Array.isArray(row.below6)
    ? row.below6.flatMap((item) => {
        const mapped = asDistributionBelow6(item);
        return mapped ? [mapped] : [];
      })
    : [];
  const notSubmitted = Array.isArray(row.notSubmitted)
    ? row.notSubmitted.flatMap((item) => {
        const mapped = asDistributionStudent(item);
        return mapped ? [mapped] : [];
      })
    : [];
  return {
    setId: asId(row.setId) || fallbackSetId,
    studentCount: asNumber(row.studentCount) ?? 0,
    mean: {
      listening: asNumber(mean.listening),
      reading: asNumber(mean.reading),
      writing: asNumber(mean.writing),
      speaking: asNumber(mean.speaking),
    },
    below6,
    notSubmitted,
  };
}

export async function fetchTeacherInbox(): Promise<TeacherInboxResult> {
  const data = await apiGet<unknown>(`${BASE}/inbox`);
  const row = asRecord(data);
  const rows = Array.isArray(row.rows)
    ? row.rows.flatMap((item) => {
        const mapped = asInboxRow(item);
        return mapped ? [mapped] : [];
      })
    : [];
  return { count: asNumber(row.count) ?? rows.length, rows };
}

/** 教师列表必须带 studentId；不带时后端 400，这里提前挡住。 */
export async function fetchTeacherAttempts(
  query: TeacherAttemptQuery,
): Promise<TeacherAttemptRow[]> {
  const studentId = query.studentId.trim();
  if (!studentId) {
    throw new Error('studentId 必填');
  }
  const params: Record<string, string> = { studentId };
  if (query.status) params.status = query.status;
  if (query.setId) params.setId = query.setId;
  if (typeof query.from === 'number' && Number.isFinite(query.from)) {
    params.from = String(query.from);
  }
  if (typeof query.to === 'number' && Number.isFinite(query.to)) {
    params.to = String(query.to);
  }
  if (query.scoreFailed) params.scoreFailed = '1';
  if (query.voided) params.voided = '1';
  const data = await apiGet<unknown>(`${BASE}/attempts`, { params });
  const rows = asRecord(data).rows;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((item) => {
    const mapped = asAttemptRow(item);
    return mapped ? [mapped] : [];
  });
}

export async function fetchTeacherAttempt(attemptId: string): Promise<TeacherAttemptDetail> {
  const data = await apiGet<unknown>(`${BASE}/attempts/${encodeURIComponent(attemptId)}`);
  return asDetail(data);
}

/** 班级对照只读聚合；mean/band 全部由服务端计算，前端不重算。 */
export async function fetchIeltsDistribution(setId: string): Promise<TeacherSetDistribution> {
  const id = setId.trim();
  if (!id) {
    throw new Error('setId 必填');
  }
  const data = await apiGet<unknown>(`${BASE}/sets/${encodeURIComponent(id)}/distribution`);
  return asDistribution(data, id);
}

export async function saveTeacherNote(
  attemptId: string,
  body: string,
): Promise<TeacherExamNote | null> {
  const data = await apiPut<unknown>(`${BASE}/attempts/${encodeURIComponent(attemptId)}/note`, {
    body,
  });
  return asNotes([data])[0] ?? null;
}

export async function saveTeacherScore(
  attemptId: string,
  payload: TeacherScorePayload,
): Promise<TeacherScore | null> {
  const data = await apiPut<unknown>(
    `${BASE}/attempts/${encodeURIComponent(attemptId)}/teacher-score`,
    payload,
  );
  return asTeacherScore(data);
}

/**
 * 作业选套题：复用公开 GET /api/v1/ielts/sets，不新增后端接口。
 * 只保留 ready / reviewable，其余状态不能布置。
 */
export async function fetchAvailableExamSets(): Promise<IeltsExamSetOption[]> {
  const data = await apiGet<unknown>('/api/v1/ielts/sets', {
    params: { pageNum: 1, pageSize: 200 },
  });
  const rows = asRecord(data).rows;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((item) => {
    const row = asRecord(item);
    const setId = asId(row.setId);
    const publish = typeof row.examPublishStatus === 'string' ? row.examPublishStatus : '';
    if (!setId || (publish !== 'ready' && publish !== 'reviewable')) return [];
    return [
      {
        setId,
        title: asText(row.title) ?? asText(row.setNo) ?? setId,
        date: asText(row.date),
        examType: typeof row.examType === 'string' ? row.examType : null,
        examPublishStatus: publish,
      },
    ];
  });
}
