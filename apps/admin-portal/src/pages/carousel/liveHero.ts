import type { CarouselDto } from '@qhxh/types';

/** 与用户端首页一致：已启用里按排序、再按 id 取唯一生效图。 */
export function pickLiveHero<T extends Pick<CarouselDto, 'id' | 'isEnabled' | 'sortOrder'>>(
  items: T[],
): T | undefined {
  return items
    .filter((item) => item.isEnabled)
    .slice()
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id - b.id)[0];
}

/** 预览优先用稳定 OSS 引用，交给 useSignedImageUrl 重新签名。 */
export function heroPreviewSrc(
  row: Pick<CarouselDto, 'imageUrl'> & { imageUrlStable?: string },
): string | undefined {
  return row.imageUrlStable || row.imageUrl || undefined;
}
