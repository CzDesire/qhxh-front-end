import type { HomeworkStatus, ScheduleDto, ScheduleStatus, SubmissionStatus } from '@qhxh/types';

export function pad(n: number) {
  return n.toString().padStart(2, '0');
}

export function formatDate(iso?: string) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatDateTime(iso?: string) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return `${formatDate(iso)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatTime(iso?: string) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatTimeRange(start?: string, end?: string) {
  if (!start) return '-';
  return `${formatDateTime(start)} – ${formatTime(end)}`;
}

/** 截止时间展示；已过期附加标记文案 */
export function formatDueAt(dueAt?: string, now: Date = new Date()) {
  if (!dueAt) return '-';
  const label = formatDateTime(dueAt);
  if (new Date(dueAt).getTime() < now.getTime()) {
    return `${label}（已截止）`;
  }
  return label;
}

export function isDueExpired(dueAt?: string, now: Date = new Date()) {
  if (!dueAt) return false;
  return new Date(dueAt).getTime() < now.getTime();
}

export function deriveHomeworkStatus(
  status: HomeworkStatus,
  dueAt?: string,
  now: Date = new Date(),
): HomeworkStatus {
  if (status === 'published' && isDueExpired(dueAt, now)) return 'expired';
  return status;
}

export const SCHEDULE_STATUS_LABEL: Record<ScheduleStatus, string> = {
  scheduled: '已排课',
  completed: '已完成',
  done: '已完成',
  cancelled: '已取消',
  rescheduled: '已调课',
};

export const SCHEDULE_STATUS_VARIANT: Record<
  ScheduleStatus,
  'info' | 'success' | 'error' | 'warning' | 'neutral'
> = {
  scheduled: 'info',
  completed: 'success',
  done: 'success',
  cancelled: 'error',
  rescheduled: 'warning',
};

export const HOMEWORK_STATUS_LABEL: Record<HomeworkStatus, string> = {
  draft: '草稿',
  published: '已发布',
  expired: '已截止',
  withdrawn: '已撤下',
};

export const HOMEWORK_STATUS_VARIANT: Record<
  HomeworkStatus,
  'neutral' | 'success' | 'warning' | 'error' | 'info'
> = {
  draft: 'neutral',
  published: 'success',
  expired: 'warning',
  withdrawn: 'error',
};

export const SUBMISSION_STATUS_LABEL: Record<SubmissionStatus, string> = {
  not_submitted: '未提交',
  submitted: '待批改',
  graded: '已批改',
  late: '迟交',
  returned: '已退回',
};

export const SUBMISSION_STATUS_VARIANT: Record<
  SubmissionStatus,
  'neutral' | 'warning' | 'success' | 'error' | 'info'
> = {
  not_submitted: 'neutral',
  submitted: 'warning',
  graded: 'success',
  late: 'error',
  returned: 'info',
};

export function percent(accuracy: number) {
  return `${Math.round(accuracy * 100)}%`;
}

export function formatScheduleStudents(
  item?: Pick<ScheduleDto, 'students' | 'studentName'> | null,
) {
  const names = (item?.students || [])
    .map((s) => s.name)
    .filter((n): n is string => Boolean(n && n.trim()));
  if (names.length > 3) {
    return `${names.slice(0, 2).join('、')} 等 ${names.length} 人`;
  }
  if (names.length) return names.join('、');
  return item?.studentName || '-';
}
