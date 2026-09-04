export type QuestionType =
  'single_choice' | 'multiple_choice' | 'fill_blank' | 'matching' | 'essay' | 'speaking';

export interface QuestionOption {
  key: string;
  label: string;
}

export interface QuestionContent {
  text?: string;
  images?: string[];
  audioUrl?: string;
  pdfUrl?: string;
  options?: QuestionOption[];
}

export interface QuestionDto {
  id: number;
  type: QuestionType;
  content: QuestionContent;
  score: number;
  qNo?: number;
  sortOrder?: number;
  correctAnswer?: string | string[];
}

export type PaperModule = 'listening' | 'reading' | 'writing' | 'speaking';

export interface PaperDto {
  id: number;
  title: string;
  module: PaperModule;
  questions: QuestionDto[];
  durationSeconds: number;
  totalScore: number;
}

export interface PracticeRecordDto {
  id: number;
  paperId: number;
  userId: number;
  answers: Record<number, unknown>;
  score: number;
  durationSeconds: number;
  createdAt: string;
}

export interface PracticeReportDto {
  recordId: number;
  paperId: number;
  title: string;
  score: number;
  totalScore: number;
  correctCount: number;
  totalCount: number;
  durationSeconds: number;
  details: {
    questionId: number;
    correct: boolean;
    userAnswer?: unknown;
    correctAnswer?: string | string[];
    explanation?: string;
    score: number;
  }[];
}
