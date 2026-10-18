import { describe, expect, it } from 'vitest';
import {
  assignGroupedKey,
  commitTextAnswer,
  optionTakenByOther,
  rememberExamWritingClip,
  resetExamWritingClip,
  shortWritingItems,
  toggleMultiSelect,
  visibleHelp,
  writingPasteAllowed,
} from './answerEdit';
import type { ExamWritingTask } from './types';

describe('toggleMultiSelect', () => {
  it('drops the earliest key when a new key would pass maxSelect', () => {
    expect(toggleMultiSelect(['A', 'C'], 'B', 2)).toEqual(['C', 'B']);
  });

  it('does not reject the new key when the selection is already full', () => {
    const next = toggleMultiSelect(['A', 'C'], 'B', 2);
    expect(next).toContain('B');
    expect(next).not.toEqual(['A', 'C']);
  });

  it('keeps chronological order while under the cap and unchecks in place', () => {
    expect(toggleMultiSelect(['A'], 'C', 2)).toEqual(['A', 'C']);
    expect(toggleMultiSelect(['A', 'C'], 'A', 2)).toEqual(['C']);
  });

  it('does not cap when maxSelect is missing', () => {
    expect(toggleMultiSelect(['A', 'C'], 'B', null)).toEqual(['A', 'C', 'B']);
  });

  it('stores option keys, not labels', () => {
    expect(toggleMultiSelect(['A'], 'C', 2)).toEqual(['A', 'C']);
  });
});

describe('optionUseOnce', () => {
  const questions = [
    { questionId: '1', example: false },
    { questionId: '2', example: false },
    { questionId: '3', example: true },
  ];

  it('blocks a key another question in the group already took', () => {
    const answers = { '1': ['A'], '3': ['B'] };
    expect(optionTakenByOther(answers, questions, '2', 'A', true)).toBe(true);
    expect(assignGroupedKey(answers, questions, '2', 'A', true)).toBe(answers);
  });

  it('does not treat an example or the current question as taking the key', () => {
    const answers = { '1': ['A'], '3': ['B'] };
    expect(optionTakenByOther(answers, questions, '2', 'B', true)).toBe(false);
    expect(optionTakenByOther(answers, questions, '1', 'A', true)).toBe(false);
  });

  it('releases a key when that question changes, so another question can take it', () => {
    const answers = { '1': ['A'] };
    const moved = assignGroupedKey(answers, questions, '1', 'C', true);
    expect(moved['1']).toEqual(['C']);
    expect(optionTakenByOther(moved, questions, '2', 'A', true)).toBe(false);
    expect(assignGroupedKey(moved, questions, '2', 'A', true)['2']).toEqual(['A']);
  });

  it('allows the same key when optionUseOnce is off', () => {
    const answers = { '1': ['A'] };
    expect(optionTakenByOther(answers, questions, '2', 'A', false)).toBe(false);
    expect(assignGroupedKey(answers, questions, '2', 'A', false)['2']).toEqual(['A']);
  });

  it('does not write an example question into the answer map', () => {
    const answers = { '1': ['A'] };
    expect(assignGroupedKey(answers, questions, '3', 'C', true)).toBe(answers);
    expect(commitTextAnswer(answers, { questionId: '3', example: true }, 'park')).toBe(answers);
  });
});

describe('help and writing checks', () => {
  it('uses only the snapshot help string', () => {
    const help = '每空一个词。超过字数即使意思对也算错。';
    expect(visibleHelp(help)).toBe(help);
    expect(visibleHelp(help)).not.toMatch(/answer|accept|locator|explanation/i);
  });

  it('labels a short essay as 未达字数 and not as a score', () => {
    const tasks: ExamWritingTask[] = [
      {
        questionId: '301',
        taskNo: 1,
        taskKind: 'chart',
        promptHtml: '<p>Summarise.</p>',
        minWords: 150,
        imageUrls: [],
        bulletPoints: [],
      },
    ];
    const items = shortWritingItems(tasks, { '301': 'park' });
    expect(items).toEqual([{ questionId: '301', label: 'Task 1 未达字数' }]);
    expect(items[0]?.label).not.toContain('分');
  });
});

describe('writing paste mark', () => {
  it('allows a paste only when the text was copied inside the exam', () => {
    resetExamWritingClip();
    expect(writingPasteAllowed('from outside')).toBe(false);
    rememberExamWritingClip('from task 1');
    expect(writingPasteAllowed('from task 1')).toBe(true);
    expect(writingPasteAllowed('from outside')).toBe(false);
    resetExamWritingClip();
  });
});
