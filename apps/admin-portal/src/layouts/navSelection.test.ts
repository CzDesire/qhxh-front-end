import { describe, expect, it } from 'vitest';
import { matchingMenuPath } from './navSelection';

const PATHS = ['/', '/content/courses', '/content/courses/materials', '/content/alevel/papers'];

describe('matchingMenuPath', () => {
  it('matches dashboard only on root', () => {
    expect(matchingMenuPath('/', PATHS)).toBe('/');
    expect(matchingMenuPath('/content/courses', PATHS)).not.toBe('/');
  });

  it('picks the longest prefix among siblings', () => {
    expect(matchingMenuPath('/content/courses', PATHS)).toBe('/content/courses');
    expect(matchingMenuPath('/content/courses/videos/12/edit', PATHS)).toBe('/content/courses');
    expect(matchingMenuPath('/content/courses/collections/new', PATHS)).toBe('/content/courses');
    expect(matchingMenuPath('/content/courses/materials/3/edit', PATHS)).toBe(
      '/content/courses/materials',
    );
  });

  it('keeps batch-import and questions under papers', () => {
    expect(matchingMenuPath('/content/alevel/papers/batch-import', PATHS)).toBe(
      '/content/alevel/papers',
    );
    expect(matchingMenuPath('/content/alevel/papers/12/questions', PATHS)).toBe(
      '/content/alevel/papers',
    );
  });
});
