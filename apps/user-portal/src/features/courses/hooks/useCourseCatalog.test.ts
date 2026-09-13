import { describe, expect, it } from 'vitest';
import { stackCoverUrls } from './useCourseCatalog';

describe('stackCoverUrls', () => {
  it('returns empty when there is no cover', () => {
    expect(stackCoverUrls()).toEqual([]);
    expect(stackCoverUrls([], null)).toEqual([]);
  });

  it('pads a single cover to three stacked layers', () => {
    expect(stackCoverUrls(['a.jpg'])).toEqual(['a.jpg', 'a.jpg', 'a.jpg']);
  });

  it('keeps distinct covers and caps at three', () => {
    expect(stackCoverUrls(['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg'])).toEqual([
      'a.jpg',
      'b.jpg',
      'c.jpg',
    ]);
  });

  it('uses fallback when preview list is empty', () => {
    expect(stackCoverUrls([], 'cover.jpg')).toEqual(['cover.jpg', 'cover.jpg', 'cover.jpg']);
  });
});
