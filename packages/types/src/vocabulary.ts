export interface WordBookDto {
  id: number;
  name: string;
  wordCount: number;
  coverUrl?: string;
  category?: string;
  description?: string;
}

export interface WordDto {
  id: number;
  word: string;
  phonetic?: string;
  definition: string;
  example?: string;
  audioUrl?: string;
}

export type MasteryLevel = 'new' | 'learning' | 'familiar' | 'mastered';

export interface WordMasteryDto {
  wordId: number;
  level: MasteryLevel;
  nextReviewAt: string;
  reviewCount: number;
}

export type StudyRate = 'known' | 'vague' | 'unknown';

export const STUDY_RATE_INTERVALS: Record<StudyRate, number> = {
  unknown: 1,
  vague: 2,
  known: 4,
};

export function computeNextReviewDate(level: StudyRate, reviewCount: number): Date {
  const base = STUDY_RATE_INTERVALS[level];
  const days = base * (reviewCount + 1);
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}
