import { BusinessError } from '@qhxh/api';
import type {
  IeltsExamCardStatus,
  IeltsExamPortraitScore,
  IeltsExamRecordScores,
  IeltsSetListItem,
} from '@qhxh/types';

const CARD_STATUS_LABEL: Record<IeltsExamCardStatus, string> = {
  not_started: '未考',
  in_progress: '进行中',
  scoring: '判分中',
  scored: '已出分',
  score_failed: '判分失败',
  voided: '已作废',
};

export function examDateTitle(set: { date?: string; title?: string }): string {
  const date = set.date?.trim() ?? '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (match) {
    return `${match[1]}年${Number(match[2])}月${Number(match[3])}日`;
  }
  return set.title?.trim() || '套题';
}

/** 只映射契约里的两种。null、A类、Academic 都不显示。 */
export function examTypeLabel(examType: string | null | undefined): string | null {
  if (examType === 'academic') return '学术类';
  if (examType === 'general_training') return '培训类';
  return null;
}

export function cardStatusLabel(status: string | null | undefined): string {
  if (!status) return CARD_STATUS_LABEL.not_started;
  if (status in CARD_STATUS_LABEL) return CARD_STATUS_LABEL[status as IeltsExamCardStatus];
  return status;
}

/** epoch 毫秒。不做字符串日期解析。 */
export function formatEpochMs(ms: number): string {
  const date = new Date(ms);
  if (!Number.isFinite(date.getTime())) return String(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 时长毫秒，不是时间戳。 */
export function formatDurationMs(ms: number | null | undefined): string | null {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return null;
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}小时${minutes}分${seconds}秒`;
  return `${minutes}分${seconds}秒`;
}

/**
 * 日历日转 epoch 毫秒，用年月日构造，不做字符串日期解析。
 * end 为当天 23:59:59.999，便于把结束日包含进 submittedAt 筛选。
 */
export function calendarDayEpoch(value: string, end: boolean): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = end
    ? new Date(year, month - 1, day, 23, 59, 59, 999)
    : new Date(year, month - 1, day, 0, 0, 0, 0);
  const ms = date.getTime();
  if (!Number.isFinite(ms)) return null;
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return ms;
}

export const EXAM_SCORE_DISCLAIMER = '这是模拟分，不是雅思官方成绩';
export const EXAM_WRITING_SAVED_NOTICE = '作文已保存，评分开放后出现在本页';
export const EXAM_NO_SOURCE_NOTICE = '原文未入库，暂无定位和错因';

export function examKindLabel(kind: string): string {
  if (kind === 'lrw') return '笔试';
  if (kind === 'speaking') return '口语';
  if (kind === 'preview') return '试考';
  return kind;
}

export function examAttemptStatusLabel(status: string): string {
  if (status === 'pending_playback' || status === 'in_progress') return '进行中';
  if (status === 'submitted' || status === 'scoring') return '判分中';
  if (status === 'scored') return '已出分';
  if (status === 'score_failed') return '判分失败';
  if (status === 'voided') return '已作废';
  return cardStatusLabel(status);
}

export function isOngoingExamStatus(status: string): boolean {
  return status === 'pending_playback' || status === 'in_progress';
}

export function formatExamAnswer(value: unknown): string {
  if (typeof value === 'string') {
    const text = value.trim();
    return text || '未作答';
  }
  if (Array.isArray(value)) {
    const parts = value
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((item) => item.trim());
    return parts.length > 0 ? parts.join('、') : '未作答';
  }
  return '未作答';
}

function shownNumber(value: number | null | undefined): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return String(value);
}

export function portraitLines(score: IeltsExamPortraitScore | null | undefined): string[] {
  if (!score) return [];
  const lines: string[] = [];
  const add = (label: string, value: number | null) => {
    const text = shownNumber(value);
    if (text != null) lines.push(`${label} ${text}`);
  };
  add('听力', score.listening);
  add('阅读', score.reading);
  add('写作', score.writing);
  add('口语', score.speaking);
  if (typeof score.overallText === 'string' && score.overallText.trim()) {
    lines.push(score.overallText);
  } else {
    add('总分', score.overall);
  }
  return lines;
}

function shownBand(value: number | null | undefined): string | null {
  const text = shownNumber(value);
  if (text == null || Number(text) === 0) return null;
  return text;
}

/** null 不显示成 0，0 分也不占位，缺科不平均进总分。写作 null 写「未评分」。 */
export function examScoreEntries(
  scores: IeltsExamRecordScores | null | undefined,
): Array<{ label: string; value: string }> {
  if (!scores) return [];
  const entries: Array<{ label: string; value: string }> = [];
  const add = (label: string, value: number | null | undefined) => {
    const text = shownBand(value);
    if (text != null) entries.push({ label, value: text });
  };
  add('听力', scores.listening);
  add('阅读', scores.reading);
  if (scores.writing == null) entries.push({ label: '写作', value: '未评分' });
  else add('写作', scores.writing);
  add('口语', scores.speaking);
  add('总分', scores.overall);
  return entries;
}

export function recordScoreLines(scores: IeltsExamRecordScores | null | undefined): string[] {
  return examScoreEntries(scores).map((entry) => `${entry.label} ${entry.value}`);
}

export type ExamCardAction = 'start' | 'continue' | 'records';

export function examCardAction(set: IeltsSetListItem): { label: string; kind: ExamCardAction } {
  const status = set.cardStatus ?? 'not_started';
  if (status === 'in_progress') return { label: '继续考试', kind: 'continue' };
  if (status === 'not_started') return { label: '开始笔试', kind: 'start' };
  return { label: '查看记录', kind: 'records' };
}

export const PORTRAIT_EMPTY_COPY = '完成一场考试后生成';

export const TARGET_BAND_OPTIONS = [
  '4.0',
  '4.5',
  '5.0',
  '5.5',
  '6.0',
  '6.5',
  '7.0',
  '7.5',
  '8.0',
  '8.5',
  '9.0',
] as const;

const PORTRAIT_BAND_KEYS = ['listening', 'reading', 'writing', 'speaking', 'overall'] as const;
const SKILL_LABELS = [
  ['listening', '听力'],
  ['reading', '阅读'],
  ['writing', '写作'],
  ['speaking', '口语'],
] as const;

const TASK_CRITERIA = {
  1: [
    ['taskAchievement', '任务完成'],
    ['coherenceCohesion', '连贯衔接'],
    ['lexicalResource', '词汇资源'],
    ['grammaticalRange', '语法'],
  ],
  2: [
    ['taskResponse', '任务回应'],
    ['coherenceCohesion', '连贯衔接'],
    ['lexicalResource', '词汇资源'],
    ['grammaticalRange', '语法'],
  ],
} as const;

const SUGGESTION_CATEGORY: Record<string, string> = {
  grammar: '语法',
  cohesion: '衔接',
  task: '任务',
};

export interface LabeledScore {
  key: string;
  label: string;
  value: string;
}

export interface WritingSuggestionView {
  quote: string;
  category: string | null;
}

export interface TeacherNoteView {
  name: string;
  time: string | null;
  body: string | null;
}

/** 服务端原文。空白视为没有。不改写句子。 */
export function serverText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  return value.trim() ? value : null;
}

/** 只接受 epoch 毫秒 number。字符串不做日期解析。 */
export function epochText(value: unknown): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return formatEpochMs(value);
}

function serverScoreText(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'string') {
    const text = value.trim();
    if (/^\d+(\.\d+)?$/.test(text)) return text;
  }
  return null;
}

function nonzeroServerScore(value: unknown): string | null {
  const text = serverScoreText(value);
  if (text == null || Number(text) === 0) return null;
  return text;
}

/**
 * 有服务端 writingNotice 就原样显示。
 * 没有通知、写作分为 null、且 writingState 是 deferred 时才用固定句。
 */
export function writingNoticeText(report: {
  writingNotice?: string | null;
  scores?: { writing?: number | null; writingState?: string | null } | null;
}): string | null {
  const notice = serverText(report.writingNotice);
  if (notice) return notice;
  if (report.scores?.writing == null && report.scores?.writingState === 'deferred') {
    return EXAM_WRITING_SAVED_NOTICE;
  }
  return null;
}

/** 四项都在才返回中文名。缺一项就不显示，也不自己平均。 */
export function writingCriterionLines(criteria: unknown, taskNo: 1 | 2): LabeledScore[] | null {
  if (!criteria || typeof criteria !== 'object') return null;
  const source = criteria as Record<string, unknown>;
  const lines: LabeledScore[] = [];
  for (const [key, label] of TASK_CRITERIA[taskNo]) {
    const value = serverScoreText(source[key]);
    if (value == null) return null;
    lines.push({ key, label, value });
  }
  return lines;
}

/** 写作服务端 band。缺失和 0 不占位，不在前端计算。 */
export function writingBandText(detail: unknown): string | null {
  if (!detail || typeof detail !== 'object') return null;
  return nonzeroServerScore((detail as Record<string, unknown>).band);
}

export function writingSuggestions(raw: unknown): WritingSuggestionView[] {
  if (!Array.isArray(raw)) return [];
  const views: WritingSuggestionView[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const quote = typeof row.quote === 'string' ? row.quote.trim() : '';
    const categoryRaw = typeof row.category === 'string' ? row.category.trim() : '';
    if (!quote && !categoryRaw) continue;
    views.push({
      quote,
      category: categoryRaw ? (SUGGESTION_CATEGORY[categoryRaw] ?? categoryRaw) : null,
    });
  }
  return views;
}

const SPEAKING_CRITERIA = [
  ['fluencyCoherence', '流利与连贯'],
  ['lexicalResource', '词汇资源'],
  ['grammaticalRange', '语法'],
  ['pronunciation', '发音'],
] as const;

/** 口语四项只展示服务端给了的，缺项不补 0，不在前端计算或平均。 */
export function speakingCriterionLines(criteria: unknown): LabeledScore[] {
  if (!criteria || typeof criteria !== 'object') return [];
  const source = criteria as Record<string, unknown>;
  const lines: LabeledScore[] = [];
  for (const [key, label] of SPEAKING_CRITERIA) {
    const value = nonzeroServerScore(source[key]);
    if (value != null) lines.push({ key, label, value });
  }
  return lines;
}

/** 口语服务端 band。缺失和 0 不占位。 */
export function speakingBandText(detail: unknown): string | null {
  if (!detail || typeof detail !== 'object') return null;
  return nonzeroServerScore((detail as Record<string, unknown>).band);
}

export interface SpeakingMetricView {
  key: string;
  label: string;
  value: string;
}

/** 只映射契约里的三个指标；没有值就不占位。 */
export function speakingMetricLines(metrics: unknown): SpeakingMetricView[] {
  if (!metrics || typeof metrics !== 'object') return [];
  const source = metrics as Record<string, unknown>;
  const rows: SpeakingMetricView[] = [];
  const numberAt = (key: string): number | null => {
    const value = source[key];
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  };
  const wordsPerMinute = numberAt('wordsPerMinute');
  if (wordsPerMinute != null && wordsPerMinute > 0) {
    rows.push({
      key: 'wordsPerMinute',
      label: '语速',
      value: `${wordsPerMinute} 词/分钟`,
    });
  }
  const maxPauseMs = numberAt('maxPauseMs');
  if (maxPauseMs != null && maxPauseMs > 0) {
    rows.push({
      key: 'maxPauseMs',
      label: '最长停顿',
      value: `${(maxPauseMs / 1000).toFixed(1)} 秒`,
    });
  }
  const fillerCount = numberAt('fillerCount');
  if (fillerCount != null && fillerCount > 0) {
    rows.push({ key: 'fillerCount', label: '填充词', value: `${fillerCount} 次` });
  }
  return rows;
}

/** 有效语音总时长。0 和缺失都不显示。 */
export function speakingVoiceText(voiceMs: unknown): string | null {
  if (typeof voiceMs !== 'number' || !Number.isFinite(voiceMs) || voiceMs <= 0) return null;
  return formatDurationMs(voiceMs);
}

export function speakingPartLabel(key: string): string {
  const match = /^(?:part\s*)?([123])$/i.exec(key.trim());
  return match ? `Part ${match[1]}` : key;
}

/** Part 1/2/3 的有效语音。只读服务端，0 和缺失不占位。 */
export function speakingVoiceByPartLines(raw: unknown): LabeledScore[] {
  if (!raw || typeof raw !== 'object') return [];
  const rows: LabeledScore[] = [];
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) continue;
    const text = formatDurationMs(value);
    if (text) rows.push({ key, label: speakingPartLabel(key), value: text });
  }
  return rows;
}

export interface SpeakingRecordingView {
  questionId: string;
  part: number;
  qNo: number;
  url: string;
  durationMs: number | null;
  voiceMs: number | null;
  transcript: string | null;
}

/** 分段录音。没有签名 URL 的行不渲染，不留空播放器。 */
export function speakingRecordings(raw: unknown): SpeakingRecordingView[] {
  if (!Array.isArray(raw)) return [];
  const rows: SpeakingRecordingView[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const url = typeof row.url === 'string' ? row.url.trim() : '';
    if (!url) continue;
    const part = typeof row.part === 'number' && Number.isFinite(row.part) ? row.part : 0;
    const qNo = typeof row.qNo === 'number' && Number.isFinite(row.qNo) ? row.qNo : 0;
    const questionId = typeof row.questionId === 'string' ? row.questionId.trim() : '';
    rows.push({
      questionId: questionId || `${rows.length + 1}`,
      part,
      qNo,
      url,
      durationMs:
        typeof row.durationMs === 'number' && Number.isFinite(row.durationMs)
          ? row.durationMs
          : null,
      voiceMs: typeof row.voiceMs === 'number' && Number.isFinite(row.voiceMs) ? row.voiceMs : null,
      transcript: serverText(row.transcript),
    });
  }
  return rows;
}

function skillBandValue(value: unknown): unknown {
  if (value && typeof value === 'object' && 'band' in value) {
    return (value as { band?: unknown }).band;
  }
  return value;
}

/** 教师估分只读服务端 band，不替换、不平均 AI 分。0 不占位。 */
export function teacherEstimateBySkill(
  raw: unknown,
): Partial<Record<(typeof SKILL_LABELS)[number][0], string>> {
  if (!raw || typeof raw !== 'object') return {};
  const source = raw as Record<string, unknown>;
  const out: Partial<Record<(typeof SKILL_LABELS)[number][0], string>> = {};
  for (const [skill] of SKILL_LABELS) {
    const text = nonzeroServerScore(skillBandValue(source[skill]));
    if (text) out[skill] = text;
  }
  return out;
}

const TEACHER_CRITERIA_LABELS: Record<string, string> = {
  taskAchievement: '任务完成',
  taskResponse: '任务回应',
  coherenceCohesion: '连贯衔接',
  lexicalResource: '词汇资源',
  grammaticalRange: '语法',
};

/** 教师写作小分可以只填部分项；只展示服务端给了的。 */
export function teacherWritingCriteria(raw: unknown): LabeledScore[] {
  if (!raw || typeof raw !== 'object') return [];
  const criteria = (raw as Record<string, unknown>).criteria;
  if (!criteria || typeof criteria !== 'object') return [];
  const source = criteria as Record<string, unknown>;
  const rows: LabeledScore[] = [];
  for (const [key, label] of Object.entries(TEACHER_CRITERIA_LABELS)) {
    const value = nonzeroServerScore(source[key]);
    if (value != null) rows.push({ key, label, value });
  }
  return rows;
}

function noteText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text || null;
}

function noteName(row: Record<string, unknown>): string | null {
  const direct =
    noteText(row.teacherName) ??
    noteText(row.authorName) ??
    noteText(row.name) ??
    noteText(row.displayName) ??
    noteText(row.author);
  if (direct) return direct;
  const teacher = row.teacher;
  if (typeof teacher === 'string') return noteText(teacher);
  if (teacher && typeof teacher === 'object') {
    const nested = teacher as Record<string, unknown>;
    return noteText(nested.teacherName) ?? noteText(nested.name) ?? noteText(nested.displayName);
  }
  return null;
}

export function teacherNoteViews(raw: unknown): TeacherNoteView[] {
  if (!Array.isArray(raw)) return [];
  const views: TeacherNoteView[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const name = noteName(row);
    const time = epochText(row.updatedAt) ?? epochText(row.createdAt) ?? epochText(row.time);
    const body =
      noteText(row.body) ?? noteText(row.text) ?? noteText(row.content) ?? noteText(row.note);
    if (!name && !time && !body) continue;
    views.push({ name: name ?? '教师', time, body });
  }
  return views;
}

export function portraitHasScores(portrait: unknown): boolean {
  if (!portrait || typeof portrait !== 'object') return false;
  const body = portrait as Record<string, unknown>;
  if (body.empty === true) return false;
  const current = body.current;
  if (!current || typeof current !== 'object') return false;
  const scores = current as Record<string, unknown>;
  return PORTRAIT_BAND_KEYS.some((key) => serverScoreText(scores[key]) != null);
}

/** 缺科写「暂缺」，不用 0，也不把几科平均成总分。 */
export function portraitCurrentLines(current: unknown): LabeledScore[] {
  if (!current || typeof current !== 'object') return [];
  const source = current as Record<string, unknown>;
  const rows: LabeledScore[] = SKILL_LABELS.map(([key, label]) => ({
    key,
    label,
    value: serverScoreText(source[key]) ?? '暂缺',
  }));
  const overall = serverScoreText(source.overall);
  const overallText = typeof source.overallText === 'string' ? source.overallText.trim() : '';
  rows.push({ key: 'overall', label: '总分', value: overall ?? (overallText || '暂缺') });
  return rows;
}

export function portraitTrendScores(point: unknown): LabeledScore[] {
  if (!point || typeof point !== 'object') return [];
  const source = point as Record<string, unknown>;
  const rows: LabeledScore[] = [];
  for (const [key, label] of SKILL_LABELS) {
    const value = serverScoreText(source[key]);
    if (value) rows.push({ key, label, value });
  }
  const overall = serverScoreText(source.overall);
  if (overall) rows.push({ key: 'overall', label: '总分', value: overall });
  return rows;
}

export function portraitErrorLines(errorTypes: unknown): {
  notice: string | null;
  rows: Array<{ label: string; detail: string }>;
} {
  if (!errorTypes || typeof errorTypes !== 'object') return { notice: null, rows: [] };
  const source = errorTypes as Record<string, unknown>;
  const notice = serverText(source.notice);
  const rows: Array<{ label: string; detail: string }> = [];
  if (Array.isArray(source.rows)) {
    for (const item of source.rows) {
      if (!item || typeof item !== 'object') continue;
      const row = item as Record<string, unknown>;
      const label = noteText(row.label);
      if (!label) continue;
      const wrong = serverScoreText(row.wrong);
      const answered = serverScoreText(row.answered);
      rows.push({
        label,
        detail: wrong && answered ? `错 ${wrong} / 作答 ${answered}` : '',
      });
    }
  }
  return { notice, rows };
}

function signedScoreText(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'string') {
    const text = value.trim();
    if (/^-?\d+(\.\d+)?$/.test(text)) return text;
  }
  return null;
}

export interface PortraitTargetView {
  band: string | null;
  examDate: string | null;
  gaps: LabeledScore[];
}

/** 目标分、考试日期和各科差距都只读服务端字段，不在前端计算。 */
export function portraitTargetView(target: unknown): PortraitTargetView {
  if (!target || typeof target !== 'object') return { band: null, examDate: null, gaps: [] };
  const source = target as Record<string, unknown>;
  const gapsRaw = source.gaps;
  const gaps: LabeledScore[] = [];
  if (gapsRaw && typeof gapsRaw === 'object') {
    const gapsSource = gapsRaw as Record<string, unknown>;
    for (const [key, label] of SKILL_LABELS) {
      const value = signedScoreText(gapsSource[key]);
      if (value != null) gaps.push({ key, label, value });
    }
  }
  return {
    band: serverScoreText(source.band),
    examDate: serverText(source.examDate),
    gaps,
  };
}

/** 4.0–9.0 的半分。空字符串是清除。不合法返回 undefined，调用方不得发请求。 */
export function parseTargetBand(raw: string): number | null | undefined {
  const text = raw.trim();
  if (!text) return null;
  if (!/^\d+(\.\d+)?$/.test(text)) return undefined;
  const value = Number(text);
  if (!Number.isFinite(value)) return undefined;
  const milli = Math.round(value * 10);
  if (Math.abs(value * 10 - milli) > 1e-6) return undefined;
  if (milli % 5 !== 0 || milli < 40 || milli > 90) return undefined;
  return milli / 10;
}

export function targetBandOption(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '';
  const parsed = parseTargetBand(String(value));
  if (parsed == null) return '';
  return Number.isInteger(parsed) ? `${parsed}.0` : String(parsed);
}

/** 日历日。用年月日构造，不做字符串日期解析。空字符串是 null。 */
export function parseTargetExamDate(raw: string): string | null | undefined {
  const text = raw.trim();
  if (!text) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return undefined;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return undefined;
  }
  return text;
}

export function examProfileBody(
  bandRaw: string,
  dateRaw: string,
): { targetBand: number | null; targetExamDate: string | null } | null {
  const targetBand = parseTargetBand(bandRaw);
  const targetExamDate = parseTargetExamDate(dateRaw);
  if (targetBand === undefined || targetExamDate === undefined) return null;
  return { targetBand, targetExamDate };
}

export function examActionErrorMessage(error: unknown): string | null {
  if (!(error instanceof BusinessError)) return null;
  const message = error.message.trim();
  return message || null;
}
