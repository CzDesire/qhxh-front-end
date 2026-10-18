import type { ExamAnswerMap, ExamHighlight } from './types';

/** Full answer snapshot stored in one outbox row. Not a score. */
export interface AnswerSnapshot {
  answers: ExamAnswerMap;
  highlights: ExamHighlight[];
  notes: string;
  flags: Record<string, boolean>;
  part2Notes: string | null;
}
