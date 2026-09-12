export const SPRINT_STATUS_LABEL = {
  pending_teacher: '待教师处理',
  in_progress: '教师处理中',
  answered: '已有答案',
  cancelled: '已取消',
} as const;

export const SPRINT_TEACHER_STATUS_LABEL = {
  pending_teacher: '待处理',
  in_progress: '处理中',
  answered: '已交答案',
  cancelled: '已取消',
} as const;

export type SprintStatusKey = keyof typeof SPRINT_STATUS_LABEL;

export const SPRINT_STEPS = [
  { key: 'submitted', label: '已交卷' },
  { key: 'in_progress', label: '处理中' },
  { key: 'answered', label: '已有答案' },
] as const;

export function sprintStepIndex(status: SprintStatusKey): number {
  if (status === 'answered') return 2;
  if (status === 'in_progress') return 1;
  return 0;
}

export const SPRINT_STATUS_TABS: { value: string; label: string }[] = [
  { value: '', label: '全部' },
  { value: 'pending_teacher', label: SPRINT_STATUS_LABEL.pending_teacher },
  { value: 'in_progress', label: SPRINT_STATUS_LABEL.in_progress },
  { value: 'answered', label: SPRINT_STATUS_LABEL.answered },
  { value: 'cancelled', label: SPRINT_STATUS_LABEL.cancelled },
];

export const SPRINT_TEACHER_STATUS_TABS: { value: string; label: string }[] = [
  { value: '', label: '进行中' },
  { value: 'pending_teacher', label: SPRINT_TEACHER_STATUS_LABEL.pending_teacher },
  { value: 'in_progress', label: SPRINT_TEACHER_STATUS_LABEL.in_progress },
  { value: 'answered', label: SPRINT_TEACHER_STATUS_LABEL.answered },
  { value: 'cancelled', label: SPRINT_TEACHER_STATUS_LABEL.cancelled },
];

export const SPRINT_FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.zip';
export const SPRINT_MAX_FILES = 10;
