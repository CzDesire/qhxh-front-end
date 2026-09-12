export function formatDate(input: string | Date, options?: Intl.DateTimeFormatOptions): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  return date.toLocaleDateString('zh-CN', options);
}

export function formatDateTime(input: string | Date): string {
  return formatDate(input, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / k ** i).toFixed(1)} ${sizes[i]}`;
}

export function formatNumber(value: number, digits = 0): string {
  return value.toLocaleString('zh-CN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/** Parse Plus `yyyy-MM-dd HH:mm:ss` as well as ISO strings. */
export function parseDateTime(input: string | Date): Date {
  if (input instanceof Date) return input;
  const normalized = input.includes('T') ? input : input.replace(' ', 'T');
  return new Date(normalized);
}

export function formatRelativeTime(input: string | Date, now: Date = new Date()): string {
  const date = parseDateTime(input);
  if (Number.isNaN(date.getTime())) return '';
  const diff = now.getTime() - date.getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return '刚刚';
  if (min < 60) return `${min} 分钟前`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour} 小时前`;
  const day = Math.floor(hour / 24);
  if (day < 30) return `${day} 天前`;
  return date.toLocaleDateString('zh-CN');
}
