import { Badge } from '@qhxh/ui';
import type { PracticeStatus } from '@qhxh/types';
import { PRACTICE_STATUS_LABELS } from '@qhxh/types';

interface PracticeStatusBadgeProps {
  status: PracticeStatus;
}

const COLOR: Record<PracticeStatus, string> = {
  not_started: 'var(--color-text-secondary)',
  in_progress: 'var(--geist-amber-900, #8a5b00)',
  completed: 'var(--geist-green-900, #0d5c2e)',
};

const BG: Record<PracticeStatus, string> = {
  not_started: 'var(--color-gray-100)',
  in_progress: 'var(--geist-amber-100, #fff6e0)',
  completed: 'var(--geist-green-100, #e8f8ee)',
};

export function PracticeStatusBadge({ status }: PracticeStatusBadgeProps) {
  return (
    <Badge
      label={PRACTICE_STATUS_LABELS[status]}
      style={{
        backgroundColor: BG[status],
        color: COLOR[status],
      }}
    />
  );
}
