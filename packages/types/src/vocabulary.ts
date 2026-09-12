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
  exampleZh?: string;
  audioUrl?: string;
  pos?: string;
  collocations?: string;
  synonyms?: string;
  topic?: string;
  band?: string;
}

export type MasteryLevel = 'new' | 'learning' | 'familiar' | 'mastered';

export interface WordMasteryDto {
  wordId: number;
  level: MasteryLevel;
  nextReviewAt: string;
  reviewCount: number;
}

/**
 * 词汇反馈枚举（D4 唯一真源）：API + TS = known | fuzzy | forgot
 * 废弃 vague→fuzzy、unknown→forgot
 */
export type StudyRate = 'known' | 'fuzzy' | 'forgot';

/** @deprecated 复习间隔由服务端计算；保留映射仅供本地 UI 展示兜底 */
export const STUDY_RATE_INTERVALS: Record<StudyRate, number> = {
  forgot: 1,
  fuzzy: 2,
  known: 4,
};

/**
 * @deprecated 服务端 vocabulary/review 负责 nextReview；客户端勿再本地推算
 */
export function computeNextReviewDate(level: StudyRate, reviewCount: number): Date {
  const base = STUDY_RATE_INTERVALS[level];
  const days = base * (reviewCount + 1);
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

/** Map legacy client rates to D4 enum */
export function normalizeStudyRate(rate: string): StudyRate {
  if (rate === 'vague') return 'fuzzy';
  if (rate === 'unknown') return 'forgot';
  if (rate === 'known' || rate === 'fuzzy' || rate === 'forgot') return rate;
  return 'forgot';
}

export const STUDY_RATE_LABELS: Record<StudyRate, string> = {
  known: '认识',
  fuzzy: '模糊',
  forgot: '不认识',
};
