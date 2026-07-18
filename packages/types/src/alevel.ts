import type { QuestionDto } from './question';

export type AlevelSubject = 'math' | 'physics' | 'chemistry' | 'biology' | 'economics';

export type AlevelSeason = 'summer' | 'winter';

export type AlevelQuestionKind = 'choice' | 'fill' | 'essay' | 'proof';

export const ALEVEL_SUBJECT_LABELS: Record<AlevelSubject, string> = {
  math: '数学',
  physics: '物理',
  chemistry: '化学',
  biology: '生物',
  economics: '经济',
};

export const ALEVEL_SEASON_LABELS: Record<AlevelSeason, string> = {
  summer: '夏季考季',
  winter: '冬季考季',
};

export interface AlevelSubjectMeta {
  id: AlevelSubject;
  name: string;
  description: string;
  category: 'science' | 'humanities' | 'other';
  icon?: string;
  questionCount: number;
  setCount: number;
  knowledgePointCount: number;
  latestSeason?: string;
}

export interface AlevelPaperDto {
  id: number;
  title: string;
  subject: AlevelSubject;
  year: number;
  season: AlevelSeason;
  paperNumber: string;
  allowsImageAnswer: boolean;
  questions: QuestionDto[];
  durationSeconds: number;
  totalScore: number;
  difficulty: number;
  isFree: boolean;
  practiced?: boolean;
  lastScore?: number;
  questionCount: number;
  knowledgePoints?: string[];
}

export interface AlevelPaperListItem {
  id: number;
  title: string;
  subject: AlevelSubject;
  year: number;
  season: AlevelSeason;
  paperNumber: string;
  allowsImageAnswer: boolean;
  durationSeconds: number;
  totalScore: number;
  difficulty: number;
  isFree: boolean;
  practiced: boolean;
  lastScore?: number;
  questionCount: number;
  knowledgePoints: string[];
}

export interface AlevelRecordDto {
  id: number;
  paperId: number;
  userId: number;
  answers: Record<number, unknown>;
  score: number;
  durationSeconds: number;
  createdAt: string;
  aiRequestId?: string;
  aiFeedback?: string;
  manualReview: boolean;
}

export interface AlevelReportDto {
  recordId: number;
  paperId: number;
  title: string;
  subject?: AlevelSubject;
  score: number;
  totalScore: number;
  aiFeedback: string;
  requestId: string;
  manualReview: boolean;
  createdAt?: string;
  corrections: {
    questionId: number;
    score: number;
    maxScore?: number;
    comment: string;
    knowledgePoints?: string[];
  }[];
  knowledgeStats?: {
    name: string;
    mastery: number;
  }[];
}

export interface AlevelRecentActivity {
  id: string;
  type: 'practice' | 'correction' | 'report';
  title: string;
  subtitle?: string;
  createdAt: string;
  href: string;
}

export interface AlevelKnowledgeNode {
  id: string;
  name: string;
  description?: string;
  questionCount: number;
  mastery?: number;
  children?: AlevelKnowledgeNode[];
}

export interface AlevelPhotoHistoryItem {
  id: string;
  imageUrl: string;
  subject?: AlevelSubject;
  status: 'completed' | 'processing' | 'manual_review';
  score?: number;
  maxScore?: number;
  createdAt: string;
}

export interface AlevelPhotoCorrectionResult {
  id: string;
  imageUrl: string;
  subject?: AlevelSubject;
  status: 'completed' | 'processing' | 'manual_review';
  recognizedText?: string;
  score: number;
  maxScore: number;
  feedback: string;
  breakdown: {
    point: string;
    score: number;
    maxScore: number;
    status: 'correct' | 'partial' | 'wrong';
  }[];
  knowledgePoints: string[];
  difficulty: number;
  referenceAnswer: string;
  steps: string[];
  requestId: string;
  createdAt: string;
}
