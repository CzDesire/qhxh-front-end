import {
  ALEVEL_SEASON_LABELS,
  ALEVEL_SUBJECT_LABELS,
  type AlevelSeason,
  type AlevelSubject,
} from '@qhxh/types';

export function subjectLabel(subject: AlevelSubject | string) {
  return ALEVEL_SUBJECT_LABELS[subject as AlevelSubject] ?? subject;
}

export function seasonLabel(season: AlevelSeason | string) {
  return ALEVEL_SEASON_LABELS[season as AlevelSeason] ?? season;
}

export function formatDuration(seconds: number) {
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} 分钟`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} 小时 ${rest} 分钟` : `${h} 小时`;
}

export function formatRelativeTime(iso: string) {
  const date = new Date(iso);
  const diff = Date.now() - date.getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return '刚刚';
  if (min < 60) return `${min} 分钟前`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour} 小时前`;
  const day = Math.floor(hour / 24);
  if (day < 30) return `${day} 天前`;
  return date.toLocaleDateString('zh-CN');
}

export const SUBJECT_ACCENT: Record<AlevelSubject, string> = {
  math: 'linear-gradient(145deg, #0b3d91 0%, #1d6fd8 55%, #5ba3ff 100%)',
  further_math: 'linear-gradient(145deg, #1e1b4b 0%, #3730a3 55%, #818cf8 100%)',
  physics: 'linear-gradient(145deg, #0d3b36 0%, #0f766e 55%, #2dd4bf 100%)',
  chemistry: 'linear-gradient(145deg, #3b0764 0%, #7e22ce 55%, #c084fc 100%)',
  biology: 'linear-gradient(145deg, #14532d 0%, #15803d 55%, #86efac 100%)',
  economics: 'linear-gradient(145deg, #3f1d0a 0%, #b45309 55%, #fbbf24 100%)',
};

export function subjectAccent(subject: string) {
  return (
    SUBJECT_ACCENT[subject as AlevelSubject] ?? 'linear-gradient(145deg, #171717 0%, #525252 100%)'
  );
}
