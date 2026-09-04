/**
 * OSS 预签名 URL 每次请求 query 都不同，但指向同一音频文件。
 * Howl 只应按「文件身份」重建，否则切 Part 会 unload 正在播放的音频。
 */
export function audioSourceIdentity(url?: string | null): string {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed, 'https://local.invalid');
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return trimmed.split(/[?#]/)[0];
  }
}

export function audioSourcesIdentity(urls: Array<string | null | undefined>): string {
  return urls
    .map((url) => audioSourceIdentity(url))
    .filter(Boolean)
    .join('|');
}
