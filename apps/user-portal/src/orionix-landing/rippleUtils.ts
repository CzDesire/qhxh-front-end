/** GPU texture long-edge cap. CMS hero photos are often 4K; sampling them 1:1 is wasted fill-rate. */
export const MAX_TEXTURE_EDGE = 2048;

export type RippleQuality = 'low' | 'medium' | 'high';

export function textureDrawSize(
  width: number,
  height: number,
  maxEdge = MAX_TEXTURE_EDGE,
): { width: number; height: number } {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const edge = Math.max(w, h);
  if (edge <= maxEdge) return { width: w, height: h };
  const scale = maxEdge / edge;
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
}

type QualityNav = Pick<Navigator, 'hardwareConcurrency'> & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

type QualityWin = Pick<Window, 'devicePixelRatio' | 'innerWidth' | 'innerHeight'> & {
  matchMedia?: (query: string) => MediaQueryList;
};

export function pickRippleQuality(
  nav: QualityNav = typeof navigator === 'undefined' ? { hardwareConcurrency: 8 } : navigator,
  win: QualityWin = typeof window === 'undefined'
    ? { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 800 }
    : window,
): Exclude<RippleQuality, 'high'> {
  if (nav.connection?.saveData) return 'low';
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) return 'low';
  if ((win.devicePixelRatio || 1) >= 3) return 'low';
  if (win.matchMedia?.('(pointer: coarse)').matches) return 'low';
  return 'medium';
}

export function rippleDpr(quality: RippleQuality, devicePixelRatio = 1): number {
  const cap = quality === 'low' ? 1 : 1.25;
  return Math.min(Math.max(1, devicePixelRatio), cap);
}
