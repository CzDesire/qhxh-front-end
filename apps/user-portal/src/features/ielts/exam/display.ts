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

export function recordScoreLines(scores: IeltsExamRecordScores | null | undefined): string[] {
  if (!scores) return [];
  const lines: string[] = [];
  const add = (label: string, value: number | null) => {
    const text = shownNumber(value);
    if (text != null) lines.push(`${label} ${text}`);
  };
  add('听力', scores.listening);
  add('阅读', scores.reading);
  add('写作', scores.writing);
  add('口语', scores.speaking);
  add('总分', scores.overall);
  return lines;
}

export type ExamCardAction = 'start' | 'continue' | 'records';

export function examCardAction(set: IeltsSetListItem): { label: string; kind: ExamCardAction } {
  const status = set.cardStatus ?? 'not_started';
  if (status === 'in_progress') return { label: '继续考试', kind: 'continue' };
  if (status === 'not_started') return { label: '开始笔试', kind: 'start' };
  return { label: '查看记录', kind: 'records' };
}
