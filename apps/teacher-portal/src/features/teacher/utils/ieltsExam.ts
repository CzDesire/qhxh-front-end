/**
 * 雅思教师端纯展示/转换工具。时间字段一律按 epoch 毫秒处理，
 * 日历筛选只把年月日构造成本地 Date，再转成后端要求的毫秒。
 */

const INBOX_REASON_LABEL: Record<string, string> = {
  new: '新交卷',
  score_failed: '判分失败',
  voice_invalid: '录音无效',
  writing_below_6: '写作低于 6.0',
  high_variance: '口语分差过大',
  possible_proxy: '疑似代考',
};

export const INBOX_FILTER_OPTIONS = [
  { value: '', label: '全部待看' },
  { value: 'new', label: '新交卷' },
  { value: 'score_failed', label: '判分失败' },
  { value: 'voice_invalid', label: '录音无效' },
  { value: 'writing_below_6', label: '写作低于 6.0' },
  { value: 'high_variance', label: '口语分差过大' },
  { value: 'possible_proxy', label: '疑似代考' },
] as const;

export function inboxReasonLabel(reason: string | null | undefined): string {
  if (!reason) return '待看';
  return INBOX_REASON_LABEL[reason] ?? reason;
}

export const ATTEMPT_STATUS_OPTIONS = [
  { value: '', label: '全部状态' },
  { value: 'submitted', label: '已交卷' },
  { value: 'scoring', label: '判分中' },
  { value: 'scored', label: '已出分' },
  { value: 'score_failed', label: '判分失败' },
  { value: 'voided', label: '已作废' },
] as const;

const STATUS_LABEL: Record<string, string> = {
  pending_playback: '进行中',
  in_progress: '进行中',
  submitted: '判分中',
  scoring: '判分中',
  scored: '已出分',
  score_failed: '判分失败',
  voided: '已作废',
  cancelled: '已取消',
  preview_ended: '试考结束',
};

export function attemptStatusLabel(status: string | null | undefined): string {
  if (!status) return '-';
  return STATUS_LABEL[status] ?? status;
}

export function attemptKindLabel(kind: string | null | undefined): string {
  if (kind === 'lrw') return '笔试';
  if (kind === 'speaking') return '口语';
  if (kind === 'preview') return '试考';
  return kind || '-';
}

export function examTypeLabel(examType: string | null | undefined): string | null {
  if (examType === 'academic') return '学术类';
  if (examType === 'general_training') return '培训类';
  return null;
}

const SKILL_LABEL: Record<string, string> = {
  listening: '听力',
  reading: '阅读',
  writing: '写作',
  speaking: '口语',
};

export function ieltsSkillLabel(skill: string | null | undefined): string {
  if (!skill) return '-';
  return SKILL_LABEL[skill] ?? skill;
}

/** 服务端 mean/band 为 null 时显示破折号，不补 0；数值原样展示。 */
export function distributionBandText(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return String(value);
}

/** epoch 毫秒；无效值显示 '-'。不做字符串日期解析。 */
export function formatEpochMs(ms: number | null | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return '-';
  const date = new Date(ms);
  if (!Number.isFinite(date.getTime())) return '-';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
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

/** 日历日 YYYY-MM-DD 转 epoch 毫秒；end 为当天 23:59:59.999。 */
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

/** 教师估分只接受 0–9 的半分档；null/undefined 表示未填。 */
export function isValidTeacherBand(value: number | null | undefined): boolean {
  if (value == null) return true;
  if (!Number.isFinite(value)) return false;
  if (value < 0 || value > 9) return false;
  return Math.round(value * 2) === value * 2;
}

export function teacherBandError(value: number | null | undefined): string | null {
  return isValidTeacherBand(value) ? null : '只能填写 0–9 的半分档，例如 6.5';
}

export function teacherScoreValue(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value != null && typeof value === 'object') {
    const band = (value as Record<string, unknown>).band;
    if (typeof band === 'number' && Number.isFinite(band)) return band;
  }
  return null;
}

export function answerText(value: string | string[] | null | undefined): string {
  if (typeof value === 'string') return value.trim() || '未作答';
  if (Array.isArray(value)) {
    const parts = value.filter((item) => item.trim()).map((item) => item.trim());
    return parts.length > 0 ? parts.join('、') : '未作答';
  }
  return '未作答';
}

export const WRITING_SAVED_NOTICE = '作文已保存，评分开放后出现在本页';
export const SCORE_DISCLAIMER = '这是模拟分，不是雅思官方成绩';
