import type { PracticeStatus } from '@qhxh/types';
import { PRACTICE_STATUS_LABELS } from '@qhxh/types';

interface PracticeStatusBadgeProps {
  status: PracticeStatus;
}

export function PracticeStatusBadge({ status }: PracticeStatusBadgeProps) {
  if (status === 'not_started') return null;
  return <span className={`ielts-status-mark is-${status}`}>{PRACTICE_STATUS_LABELS[status]}</span>;
}
