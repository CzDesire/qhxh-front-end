import type { AnswerSnapshot } from './answerSnapshot';
import type {
  ExamAnswerMap,
  ExamAnswerValue,
  ExamOption,
  ExamPaper,
  ExamPart,
  ExamQuestion,
  ExamQuestionGroup,
  ExamWritingTask,
} from './types';
import { countWords } from './wordCount';

/** Judgement values written to the answer map. Labels stay the snapshot text. */
export const TFNG_OPTIONS: readonly ExamOption[] = [
  { key: 'True', label: 'True' },
  { key: 'False', label: 'False' },
  { key: 'Not Given', label: 'Not Given' },
];

export const YNNG_OPTIONS: readonly ExamOption[] = [
  { key: 'Yes', label: 'Yes' },
  { key: 'No', label: 'No' },
  { key: 'Not Given', label: 'Not Given' },
];

export interface UseOnceQuestion {
  questionId: string;
  example: boolean;
}

/** Help panel text. Only the snapshot string — never answer, accept, locator, or explanation. */
export function visibleHelp(help: string): string {
  return help;
}

export function readTextAnswer(value: ExamAnswerValue | undefined): string {
  return typeof value === 'string' ? value : '';
}

export function readKeyList(value: ExamAnswerValue | undefined): string[] {
  if (Array.isArray(value)) return value.filter((item) => item.length > 0);
  if (typeof value === 'string' && value.length > 0) return [value];
  return [];
}

export function isFilled(value: ExamAnswerValue | undefined): boolean {
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.some((item) => item.trim().length > 0);
  return false;
}

/**
 * Multi-select. A new key past `maxSelect` drops the earliest checked key.
 * It does not reject the new key. `maxSelect` below 1 does not cap.
 */
export function toggleMultiSelect(
  selected: readonly string[],
  key: string,
  maxSelect: number | null,
): string[] {
  if (selected.includes(key)) return selected.filter((item) => item !== key);
  const next = [...selected, key];
  if (maxSelect == null || !Number.isFinite(maxSelect) || maxSelect < 1) return next;
  if (next.length <= maxSelect) return next;
  return next.slice(next.length - maxSelect);
}

export function optionTakenByOther(
  answers: ExamAnswerMap,
  questions: readonly UseOnceQuestion[],
  questionId: string,
  key: string,
  optionUseOnce: boolean,
): boolean {
  if (!optionUseOnce || key.length === 0) return false;
  for (const question of questions) {
    if (question.example || question.questionId === questionId) continue;
    if (readKeyList(answers[question.questionId]).includes(key)) return true;
  }
  return false;
}

/** One key for matching, map, and word bank. A taken key is refused. Example questions are not written. */
export function assignGroupedKey(
  answers: ExamAnswerMap,
  questions: readonly UseOnceQuestion[],
  questionId: string,
  key: string | null,
  optionUseOnce: boolean,
): ExamAnswerMap {
  const question = questions.find((item) => item.questionId === questionId);
  if (!question || question.example) return answers;
  if (key == null || key.length === 0) return { ...answers, [questionId]: [] };
  if (optionTakenByOther(answers, questions, questionId, key, optionUseOnce)) return answers;
  const current = readKeyList(answers[questionId]);
  if (current.length === 1 && current[0] === key) return { ...answers, [questionId]: [] };
  return { ...answers, [questionId]: [key] };
}

export function commitTextAnswer(
  answers: ExamAnswerMap,
  question: { questionId: string; example: boolean },
  value: string,
): ExamAnswerMap {
  if (question.example) return answers;
  return { ...answers, [question.questionId]: value };
}

export function optionPool(group: ExamQuestionGroup, question: ExamQuestion): ExamOption[] {
  if (question.options.length > 0) return question.options;
  if (group.options.length > 0) return group.options;
  if (question.qType === 'tfng' || group.qType === 'tfng') return [...TFNG_OPTIONS];
  if (question.qType === 'ynng' || group.qType === 'ynng') return [...YNNG_OPTIONS];
  return [];
}

export function paperSnapshot(
  paper: Pick<ExamPaper, 'answers' | 'highlights' | 'notes' | 'flags' | 'part2Notes'>,
): AnswerSnapshot {
  return {
    answers: paper.answers ?? {},
    highlights: Array.isArray(paper.highlights) ? paper.highlights : [],
    notes: typeof paper.notes === 'string' ? paper.notes : '',
    flags: paper.flags ?? {},
    part2Notes: paper.part2Notes ?? null,
  };
}

export function partsForSkill<T extends ExamPart>(
  parts: readonly T[],
  skill: 'listening' | 'reading',
): T[] {
  return parts.filter((part) => part.skill === skill);
}

export interface CheckItem {
  questionId: string;
  label: string;
}

export function unansweredItems(parts: readonly ExamPart[], answers: ExamAnswerMap): CheckItem[] {
  const items: CheckItem[] = [];
  for (const part of parts) {
    for (const group of part.groups) {
      for (const question of group.questions) {
        if (question.example || isFilled(answers[question.questionId])) continue;
        items.push({ questionId: question.questionId, label: `第 ${question.qNo} 题` });
      }
    }
  }
  return items;
}

export function flaggedItems(
  parts: readonly ExamPart[],
  flags: Record<string, boolean>,
): CheckItem[] {
  const items: CheckItem[] = [];
  for (const part of parts) {
    for (const group of part.groups) {
      for (const question of group.questions) {
        if (question.example || flags[question.questionId] !== true) continue;
        items.push({ questionId: question.questionId, label: `第 ${question.qNo} 题` });
      }
    }
  }
  return items;
}

/** Word count only. Not a band and not a score. */
export function shortWritingItems(
  tasks: readonly ExamWritingTask[],
  answers: ExamAnswerMap,
): CheckItem[] {
  const items: CheckItem[] = [];
  for (const task of tasks) {
    const text = readTextAnswer(answers[task.questionId]);
    if (countWords(text) >= task.minWords) continue;
    items.push({ questionId: task.questionId, label: `Task ${task.taskNo} 未达字数` });
  }
  return items;
}

export interface CheckSheetQuestion {
  questionId: string;
  label: string;
  qNo: number | null;
  wide: boolean;
  answered: boolean;
  flagged: boolean;
  short?: boolean;
}

export interface CheckSheetGroup {
  key: string;
  title: string;
  range: string | null;
  questions: CheckSheetQuestion[];
}

export interface CheckSheetStats {
  groups: CheckSheetGroup[];
  total: number;
  answered: number;
  unanswered: number;
  flagged: number;
}

export interface CheckSheetWritingStats extends CheckSheetStats {
  short: number;
}

/** Pre-submit answer sheet for listening and reading. Examples are excluded. */
export function checkSheetForParts(
  parts: readonly ExamPart[],
  answers: ExamAnswerMap,
  flags: Record<string, boolean>,
): CheckSheetStats {
  const groups: CheckSheetGroup[] = [];
  let total = 0;
  let answered = 0;
  let flagged = 0;

  parts.forEach((part, index) => {
    const raw = part.groups.flatMap((group) =>
      group.questions.filter((question) => !question.example),
    );
    if (raw.length === 0) return;
    const questions = raw.map((question) => {
      const filled = isFilled(answers[question.questionId]);
      const marked = flags[question.questionId] === true;
      total += 1;
      if (filled) answered += 1;
      if (marked) flagged += 1;
      return {
        questionId: question.questionId,
        label: String(question.qNo),
        qNo: question.qNo,
        wide: false,
        answered: filled,
        flagged: marked,
      };
    });
    const first = raw[0]?.qNo;
    const last = raw[raw.length - 1]?.qNo;
    groups.push({
      key: part.partKey,
      title: `${part.skill === 'reading' ? 'Passage' : 'Part'} ${index + 1}`,
      range: first != null && last != null ? `Q${first}–${last}` : null,
      questions,
    });
  });

  return { groups, total, answered, unanswered: total - answered, flagged };
}

/** Pre-submit answer sheet for writing. `short` counts tasks below minWords. */
export function checkSheetForWriting(
  tasks: readonly ExamWritingTask[],
  answers: ExamAnswerMap,
  flags: Record<string, boolean>,
): CheckSheetWritingStats {
  let short = 0;
  const questions = tasks.map((task) => {
    const text = readTextAnswer(answers[task.questionId]);
    const filled = text.trim().length > 0;
    const marked = flags[task.questionId] === true;
    const underLength = countWords(text) < task.minWords;
    if (underLength) short += 1;
    return {
      questionId: task.questionId,
      label: `Task ${task.taskNo}`,
      qNo: null,
      wide: true,
      answered: filled,
      flagged: marked,
      short: underLength,
    };
  });
  const answered = questions.filter((question) => question.answered).length;
  const flagged = questions.filter((question) => question.flagged).length;
  return {
    groups: questions.length ? [{ key: 'writing', title: '写作任务', range: null, questions }] : [],
    total: questions.length,
    answered,
    unanswered: questions.length - answered,
    flagged,
    short,
  };
}

export function writingPassageKey(questionId: string): string {
  return `writing:${questionId}`;
}

/** In-memory mark for a copy that happened inside the writing answers. Not persisted. */
let examWritingClip: string | null = null;

export function rememberExamWritingClip(text: string): void {
  if (text.length === 0) return;
  examWritingClip = text;
}

export function writingPasteAllowed(text: string): boolean {
  return examWritingClip != null && text === examWritingClip;
}

export function resetExamWritingClip(): void {
  examWritingClip = null;
}
