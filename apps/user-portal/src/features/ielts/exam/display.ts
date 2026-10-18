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

/** epoch 毫秒。不用 Date.parse。 */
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
 * 日历日转 epoch 毫秒，用年月日构造，不用 Date.parse。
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
