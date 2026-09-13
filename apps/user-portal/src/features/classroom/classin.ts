import type { ScheduleDto } from '@qhxh/types';

export type ClassInEnterState =
  { enterable: true; reason?: undefined } | { enterable: false; reason: string };

const EARLY_MINUTES = 15;

export function getClassInEnterState(
  schedule: Pick<ScheduleDto, 'startTime' | 'endTime' | 'classinUrl' | 'status'>,
  now: Date = new Date(),
): ClassInEnterState {
  if (schedule.status === 'cancelled') {
    return { enterable: false, reason: '本节已取消' };
  }
  if (schedule.status === 'completed' || schedule.status === 'done') {
    return { enterable: false, reason: '本节已结束' };
  }
  if (!schedule.classinUrl) {
    return { enterable: false, reason: '本节无线上教室' };
  }

  const start = new Date(schedule.startTime.replace(' ', 'T')).getTime();
  const end = new Date(schedule.endTime.replace(' ', 'T')).getTime();
  const t = now.getTime();

  if (t > end) {
    return { enterable: false, reason: '本节已结束' };
  }

  const earlyMs = EARLY_MINUTES * 60 * 1000;
  if (t < start - earlyMs) {
    return { enterable: false, reason: '课前 15 分钟可进入教室' };
  }

  return { enterable: true };
}

export function openClassIn(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
}
