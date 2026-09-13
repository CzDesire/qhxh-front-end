import type { ScheduleDto, ScheduleStatus } from '@qhxh/types';

export const STATUS_LABEL: Record<string, string> = {
  scheduled: '已排课',
  completed: '已完成',
  done: '已完成',
  cancelled: '已取消',
  rescheduled: '已调课',
};

export const STATUS_VARIANT: Record<string, 'info' | 'success' | 'error' | 'warning' | 'neutral'> =
  {
    scheduled: 'info',
    completed: 'success',
    done: 'success',
    cancelled: 'error',
    rescheduled: 'warning',
  };

const TEACHER_COLORS = [
  '#2563eb',
  '#16a34a',
  '#ea580c',
  '#7c3aed',
  '#db2777',
  '#0891b2',
  '#ca8a04',
];

export function teacherColor(id?: number) {
  if (!id) return '#737373';
  return TEACHER_COLORS[Math.abs(id) % TEACHER_COLORS.length];
}

export function scheduleStatusLabel(status?: ScheduleStatus | string) {
  return STATUS_LABEL[status || 'scheduled'] || status || '已排课';
}

export function scheduleStatusVariant(status?: ScheduleStatus | string) {
  return STATUS_VARIANT[status || 'scheduled'] || 'neutral';
}

/** 课次学员展示：≤3 人全列，更多则「甲、乙 等 N 人」 */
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
