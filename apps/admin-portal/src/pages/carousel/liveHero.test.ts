import { describe, expect, it } from 'vitest';
import { heroPreviewSrc, pickLiveHero } from './liveHero';

describe('pickLiveHero', () => {
  it('returns undefined when none are enabled', () => {
    expect(
      pickLiveHero([
        { id: 1, isEnabled: false, sortOrder: 0 },
        { id: 2, isEnabled: false, sortOrder: 1 },
      ]),
    ).toBeUndefined();
  });

  it('picks the enabled item with the lowest sort then id', () => {
    const live = pickLiveHero([
      { id: 5, isEnabled: true, sortOrder: 0 },
      { id: 4, isEnabled: true, sortOrder: 0 },
      { id: 1, isEnabled: false, sortOrder: 0 },
    ]);
    expect(live?.id).toBe(4);
  });

  it('prefers the stable OSS ref for preview', () => {
    expect(
      heroPreviewSrc({
        imageUrl: 'https://oss.example/a.jpg?X-Amz-Signature=1',
        imageUrlStable: 'https://oss.example/a.jpg',
      }),
    ).toBe('https://oss.example/a.jpg');
  });
});
