import { describe, expect, it } from 'vitest';
import { progressStatusOf } from './progress';

describe('progressStatusOf', () => {
  it('maps accuracy bands', () => {
    expect(progressStatusOf(0.9, 10)).toBe('excellent');
    expect(progressStatusOf(0.7, 10)).toBe('good');
    expect(progressStatusOf(0.4, 10)).toBe('needs_attention');
  });

  it('returns no_data when empty', () => {
    expect(progressStatusOf(0.9, 0)).toBe('no_data');
    expect(progressStatusOf(null, 5)).toBe('no_data');
  });
});
