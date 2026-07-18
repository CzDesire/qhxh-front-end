import type { ProgressStatus } from '@qhxh/types';

/** 根据正确率映射进度状态 */
export function progressStatusOf(accuracy: number | null | undefined, practiceCount = 0): ProgressStatus {
  if (practiceCount <= 0 || accuracy == null || Number.isNaN(accuracy)) {
    return 'no_data';
  }
  if (accuracy >= 0.85) return 'excellent';
  if (accuracy >= 0.6) return 'good';
  return 'needs_attention';
}

export const PROGRESS_STATUS_LABEL: Record<ProgressStatus, string> = {
  excellent: '优秀',
  good: '良好',
  needs_attention: '需关注',
  no_data: '无数据',
};

export const PROGRESS_STATUS_VARIANT: Record<
  ProgressStatus,
  'success' | 'info' | 'warning' | 'neutral'
> = {
  excellent: 'success',
  good: 'info',
  needs_attention: 'warning',
  no_data: 'neutral',
};
