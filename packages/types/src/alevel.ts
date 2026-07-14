import type { PaperDto, PracticeRecordDto } from './question';

export type AlevelSubject = 'math' | 'physics' | 'chemistry' | 'biology' | 'economics';

export interface AlevelPaperDto extends PaperDto {
  subject: AlevelSubject;
  year?: number;
  season?: string;
  paperNumber?: string;
  allowsImageAnswer: boolean;
}

export interface AlevelRecordDto extends PracticeRecordDto {
  aiRequestId?: string;
  aiFeedback?: string;
  manualReview: boolean;
}

export interface AlevelReportDto {
  recordId: number;
  paperId: number;
  title: string;
  score: number;
  totalScore: number;
  aiFeedback: string;
  requestId: string;
  manualReview: boolean;
  corrections: {
    questionId: number;
    score: number;
    comment: string;
  }[];
}
