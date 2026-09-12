import { describe, expect, it } from 'vitest';
import type { SubjectNodeDto } from '@qhxh/types';
import {
  UNASSIGNED_SUBJECT_KEY,
  buildSubjectFolders,
  buildSubjectSelectOptions,
  normalizeAlevelSubjectCode,
  paperMatchesFolder,
} from './subjectFolders';

const subjects: SubjectNodeDto[] = [
  { id: 1, code: 'IELTS', name: '雅思', examType: 'ielts', sortOrder: 1 },
  { id: 2, code: 'AL_MATH', name: 'A-Level 数学', examType: 'alevel', sortOrder: 2 },
];

describe('normalizeAlevelSubjectCode', () => {
  it('maps seed AL_MATH and historic aliases onto math', () => {
    expect(normalizeAlevelSubjectCode('AL_MATH')).toBe('math');
    expect(normalizeAlevelSubjectCode('alevel_math')).toBe('math');
    expect(normalizeAlevelSubjectCode('further math')).toBe('further_math');
  });
});

describe('buildSubjectFolders', () => {
  it('groups papers onto catalog subjects and keeps empty new subjects', () => {
    const folders = buildSubjectFolders(subjects, [
      { subject: 'math' },
      { subject: 'AL_MATH' },
      { subject: 'physics' },
      { subject: '' },
      { subject: null },
    ]);

    expect(folders.map((f) => f.key)).toEqual(['math', 'physics', UNASSIGNED_SUBJECT_KEY]);
    expect(folders.find((f) => f.key === 'math')).toMatchObject({
      name: 'A-Level 数学',
      paperCount: 2,
      fromTable: true,
    });
    expect(folders.find((f) => f.key === 'physics')).toMatchObject({
      name: '物理',
      paperCount: 1,
      fromTable: false,
    });
    expect(folders.find((f) => f.key === UNASSIGNED_SUBJECT_KEY)?.paperCount).toBe(2);
  });

  it('keeps a newly created alevel subject even with zero papers', () => {
    const folders = buildSubjectFolders(
      [...subjects, { id: 9, code: 'cs', name: '计算机', examType: 'alevel', sortOrder: 9 }],
      [{ subject: 'math' }],
    );
    expect(folders.some((f) => f.key === 'cs' && f.paperCount === 0)).toBe(true);
  });

  it('drops IELTS from the A-Level tree', () => {
    const folders = buildSubjectFolders(subjects, []);
    expect(folders.some((f) => f.key === 'ielts')).toBe(false);
  });
});

describe('paperMatchesFolder', () => {
  it('matches aliased paper subjects to the canonical folder', () => {
    expect(paperMatchesFolder('AL_MATH', 'math')).toBe(true);
    expect(paperMatchesFolder('Math', 'math')).toBe(true);
    expect(paperMatchesFolder('math', 'Math')).toBe(true);
    expect(paperMatchesFolder('', UNASSIGNED_SUBJECT_KEY)).toBe(true);
    expect(paperMatchesFolder('physics', UNASSIGNED_SUBJECT_KEY)).toBe(false);
  });
});

describe('buildSubjectSelectOptions', () => {
  it('includes catalog subjects and canonical fallbacks so new codes appear', () => {
    const options = buildSubjectSelectOptions(
      [...subjects, { id: 9, code: 'cs', name: '计算机', examType: 'alevel', sortOrder: 9 }],
      'cs',
    );
    expect(options.find((o) => o.value === 'math')?.label).toBe('A-Level 数学');
    expect(options.find((o) => o.value === 'cs')?.label).toBe('计算机');
    expect(options.some((o) => o.value === 'further_math')).toBe(true);
    expect(options.some((o) => o.value === 'ielts')).toBe(false);
  });
});
