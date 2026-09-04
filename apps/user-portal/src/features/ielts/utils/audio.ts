export interface LockedAudioTrack {
  identity: string;
  src: string;
  fallbackSrc?: string | null;
}

function audioFileIdentity(url?: string | null): string {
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

/** 同一份听力音频（忽略 OSS 签名 query）保持第一条 URL，避免切 Part 重建播放器。 */
export function lockAudioTrack(
  current: LockedAudioTrack | null,
  incomingSrc?: string | null,
  incomingFallback?: string | null,
): LockedAudioTrack | null {
  if (!incomingSrc) return current;
  const identity = audioFileIdentity(incomingSrc);
  if (!identity) return current;
  if (current && current.identity === identity) return current;
  return { identity, src: incomingSrc, fallbackSrc: incomingFallback };
}
