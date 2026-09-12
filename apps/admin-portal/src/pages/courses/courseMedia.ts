export const VIDEO_ACCEPT = 'video/mp4,video/webm,video/quicktime,video/x-m4v,.mp4,.webm,.mov,.m4v';
export const VIDEO_MAX_BYTES = 5 * 1024 * 1024 * 1024;
export const VIDEO_EXT = ['.mp4', '.webm', '.mov', '.m4v'] as const;

const UPLOAD_DEFAULTS_KEY = 'qhxh.admin.courseUploadDefaults';

export type CourseUploadDefaults = {
  examType?: string;
  contentForm?: string;
  teacherName?: string;
  isFree?: boolean;
  status?: 'published' | 'draft';
};

export function titleFromVideoFileName(name: string): string {
  const base = name.replace(/^.*[/\\]/, '').replace(/\.[^.]+$/, '');
  return base.replace(/[_\s]+/g, ' ').trim() || name;
}

export function isAcceptedVideoFile(file: File): boolean {
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  if (type.startsWith('video/')) return true;
  return VIDEO_EXT.some((ext) => name.endsWith(ext));
}

export function probeVideoDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const el = document.createElement('video');
    el.preload = 'metadata';
    const objectUrl = URL.createObjectURL(file);
    const finish = (seconds: number | null) => {
      URL.revokeObjectURL(objectUrl);
      resolve(seconds);
    };
    el.onloadedmetadata = () => {
      const duration = el.duration;
      finish(Number.isFinite(duration) && duration > 0 ? Math.round(duration) : null);
    };
    el.onerror = () => finish(null);
    el.src = objectUrl;
  });
}

export function formatVideoDuration(seconds?: number | null): string {
  if (seconds == null || seconds <= 0) return '-';
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function loadUploadDefaults(): CourseUploadDefaults {
  try {
    const raw = localStorage.getItem(UPLOAD_DEFAULTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as CourseUploadDefaults;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveUploadDefaults(defaults: CourseUploadDefaults): void {
  try {
    localStorage.setItem(UPLOAD_DEFAULTS_KEY, JSON.stringify(defaults));
  } catch {
    // ignore quota / private mode
  }
}
