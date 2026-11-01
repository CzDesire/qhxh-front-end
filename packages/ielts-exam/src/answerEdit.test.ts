import { describe, expect, it } from 'vitest';
import {
  assignGroupedKey,
  checkSheetForParts,
  checkSheetForWriting,
  commitTextAnswer,
  optionTakenByOther,
  rememberExamWritingClip,
  resetExamWritingClip,
  shortWritingItems,
  toggleMultiSelect,
  visibleHelp,
  writingPasteAllowed,
} from './answerEdit';
import type { ExamPart, ExamQuestion, ExamQuestionGroup, ExamWritingTask } from './types';

function examQuestion(questionId: string, qNo: number, example = false): ExamQuestion {
  return {
    questionId,
    qNo,
    qType: 'fill',
    stem: `Question ${qNo}`,
    example,
    maxSelect: null,
    mapMode: null,
    options: [],
  };
}

function examGroup(questions: ExamQuestion[]): ExamQuestionGroup {
  return {
    groupKey: `group-${questions[0]?.qNo ?? 0}`,
    from: questions[0]?.qNo ?? 0,
    to: questions[questions.length - 1]?.qNo ?? 0,
    qType: 'fill',
    instruction: '',
    maxWords: null,
    wordLimitLabel: null,
    optionUseOnce: false,
    help: '',
    options: [],
    questions,
  };
}

function examPart(
  partKey: string,
  skill: 'listening' | 'reading',
  questions: ExamQuestion[],
): ExamPart {
  const base = { partKey, title: partKey, groups: [examGroup(questions)] };
  return skill === 'reading'
    ? { ...base, skill: 'reading', passages: [] }
    : { ...base, skill: 'listening', passageHtml: null };
}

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

describe('check sheet', () => {
  it('groups listening questions, excludes examples, and keeps flags separate from answers', () => {
    const parts = [
      examPart('p1', 'listening', [
        examQuestion('1', 1),
        examQuestion('2', 2),
        examQuestion('example', 3, true),
      ]),
      examPart('p2', 'listening', [examQuestion('3', 11), examQuestion('4', 12)]),
    ];
    const stats = checkSheetForParts(parts, { '1': 'park', '3': 'bus' }, { '2': true, '3': true });
    expect(stats.total).toBe(4);
    expect(stats.answered).toBe(2);
    expect(stats.unanswered).toBe(2);
    expect(stats.flagged).toBe(2);
    expect(stats.groups.map((group) => group.title)).toEqual(['Part 1', 'Part 2']);
    expect(stats.groups[0]?.range).toBe('Q1–2');
    expect(stats.groups[0]?.questions).toHaveLength(2);
    expect(stats.groups[1]?.questions[0]).toMatchObject({
      questionId: '3',
      answered: true,
      flagged: true,
    });
  });

  it('labels reading groups as passages', () => {
    const stats = checkSheetForParts([examPart('p1', 'reading', [examQuestion('1', 1)])], {}, {});
    expect(stats.groups[0]?.title).toBe('Passage 1');
    expect(stats.unanswered).toBe(1);
  });

  it('counts writing tasks, flags, and short tasks', () => {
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
      {
        questionId: '302',
        taskNo: 2,
        taskKind: 'essay',
        promptHtml: '<p>Discuss.</p>',
        minWords: 250,
        imageUrls: [],
        bulletPoints: [],
      },
    ];
    const stats = checkSheetForWriting(tasks, { '301': 'word '.repeat(160) }, { '302': true });
    expect(stats.total).toBe(2);
    expect(stats.answered).toBe(1);
    expect(stats.unanswered).toBe(1);
    expect(stats.flagged).toBe(1);
    expect(stats.short).toBe(1);
    expect(stats.groups[0]?.title).toBe('写作任务');
    expect(stats.groups[0]?.questions[0]?.wide).toBe(true);
    expect(stats.groups[0]?.questions[1]).toMatchObject({
      label: 'Task 2',
      answered: false,
      flagged: true,
      short: true,
    });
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
