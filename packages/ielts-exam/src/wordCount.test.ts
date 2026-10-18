import { describe, expect, it } from 'vitest';
import { countWords } from './wordCount';

describe('countWords', () => {
  it.each([
    ['', 0],
    ['park', 1],
    ['the park', 2],
    ['check-in', 1],
    ['check in', 2],
    ['40', 1],
    ['forty two', 2],
    ['a swimming pool', 3],
    ['hello,', 1],
    ['   ', 0],
    ['  park  ', 1],
    ['a', 1],
    ['an', 1],
    ['the', 1],
    ['check-in,', 1],
    ['hello , world', 2],
  ] as const)('%j → %i', (answer, expected) => {
    expect(countWords(answer)).toBe(expected);
  });
});
