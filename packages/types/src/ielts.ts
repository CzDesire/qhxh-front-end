/** 雅思模块领域类型 — 对齐 PRD-Module-02 */

export type IeltsSubject = 'listening' | 'reading' | 'writing' | 'speaking';

export type PracticeStatus = 'not_started' | 'in_progress' | 'completed';

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export interface SubjectMeta {
  subject: IeltsSubject;
  questionCount: number;
  durationMinutes: number;
  status: PracticeStatus;
  score?: number;
  lastPracticedAt?: string;
  /** 该科已录入的 Part / Passage / Task 序号 */
  parts?: number[];
}

export interface IeltsSetListItem {
  setId: string;
  title?: string;
  setNo?: string;
  date: string;
  weekday: string;
  examType: string;
  region: string;
  difficulty: DifficultyLevel;
  subjects: SubjectMeta[];
  overallStatus: PracticeStatus;
  userScore?: number;
  recordId?: number;
  isFree: boolean;
}

export interface IeltsSetDetail {
  setId: string;
  title?: string;
  setNo?: string;
  date: string;
  weekday: string;
  examType: string;
  region: string;
  difficulty: DifficultyLevel;
  difficultyLabel: string;
  subjects: SubjectMeta[];
  overallProgress: number;
  history: PracticeHistoryItem[];
  isFree?: boolean;
  locked?: boolean;
}

export interface PracticeHistoryItem {
  recordId: number;
  date: string;
  subjects: IeltsSubject[];
  durationSeconds: number;
  totalScore: number;
}

export interface PracticeStats {
  totalSets: number;
  weekPracticeCount: number;
  averageScore?: number;
  streakDays: number;
  todayPracticeCount?: number;
  estimatedBand?: number;
}

export interface QuestionBankFilters {
  years: number[];
  months: number[];
}

export interface ListeningOptionBankItem {
  key: string;
  label: string;
}

export interface ListeningPartContent {
  setId: string;
  part: number;
  audioUrl: string;
  audioUrlFallback?: string;
  durationSeconds: number;
  transferMinutes: number;
  audioOffset?: number;
  layout?: 'form' | 'notes' | 'questions' | 'matching' | string;
  instruction?: string;
  bodyHtml?: string;
  optionBank?: ListeningOptionBankItem[];
  images?: string[];
  questions: import('./question').QuestionDto[];
  availableParts?: number[];
}

export interface ReadingPassageContent {
  setId: string;
  passage: number;
  title: string;
  bodyHtml: string;
  durationMinutes: number;
  questions: import('./question').QuestionDto[];
  availableParts?: number[];
}

export interface WritingTaskContent {
  setId: string;
  task: 1 | 2;
  description: string;
  chartImageUrl?: string;
  wordCountMin: number;
  durationMinutes: number;
  questions?: import('./question').QuestionDto[];
  availableParts?: number[];
}

export interface SpeakingCueCard {
  topic: string;
  prompts: string[];
}

export interface SpeakingPartContent {
  setId: string;
  part: number;
  durationMinutes: number;
  prepareSeconds?: number;
  questions: import('./question').QuestionDto[];
  cueCard?: SpeakingCueCard;
  availableParts?: number[];
}

export interface PracticeSubmitPayload {
  setId: string;
  subject: IeltsSubject;
  part?: number;
  answers: Record<number | string, unknown>;
  durationSeconds: number;
  content?: string;
  /** false 时只存草稿，不交卷 */
  finish?: boolean;
}

export interface PracticeDraftPayload {
  setId: string;
  subject: IeltsSubject;
  part?: number;
  answers: Record<number | string, unknown>;
  content?: string;
}

export interface PracticeSubmitResult {
  recordId: number;
  score: number;
  bandScore?: number;
  correctCount?: number;
  totalCount?: number;
  status: 'scored' | 'ai_scoring' | 'manual_review';
  message?: string;
}

export interface SubjectScoreBreakdown {
  subject: IeltsSubject;
  score: number;
  durationSeconds: number;
  correctCount?: number;
  totalCount?: number;
}

export interface KnowledgePointStat {
  id: string;
  name: string;
  subject: IeltsSubject;
  mastery: number;
  wrongCount: number;
}

export interface IeltsPracticeReport {
  recordId: number;
  setId: string;
  title: string;
  generatedAt: string;
  totalScore: number;
  bandScore: number;
  durationSeconds: number;
  subjects: SubjectScoreBreakdown[];
  knowledgePoints: KnowledgePointStat[];
  wrongQuestions: WrongQuestionSummary[];
  details?: {
    questionId: number;
    correct: boolean;
    userAnswer?: unknown;
    correctAnswer?: string | string[];
    explanation?: string;
    score: number;
  }[];
  aiFeedback?: {
    overall: string;
    dimensions: { key: string; label: string; score: number }[];
    suggestions: string[];
  };
}

export interface LearningReportOverview {
  period: string;
  practiceCount: number;
  streakDays: number;
  /** 0–1 正确率，必填；无答题为 0 */
  overallAccuracy: number;
  /** 可空 provisional band；无客观分时为 null */
  averageBand: number | null;
  /** 值为正确率 0–1（非 band），缺科可为 null */
  subjectTrend: {
    date: string;
    listening: number | null;
    reading: number | null;
    writing: number | null;
    speaking: number | null;
  }[];
  weakKnowledgePoints: KnowledgePointStat[];
}

export interface JijingListItem {
  jijingId: string;
  title: string;
  subject: IeltsSubject;
  examDate: string;
  year: number;
  summary: string;
  isFavorite: boolean;
  viewCount: number;
}

export interface JijingDetail extends JijingListItem {
  contentHtml?: string;
  tags?: string[];
  relatedSetIds: string[];
  source?: string;
}

export type WrongQuestionStatus = 'unmastered' | 'reviewing' | 'mastered';

export interface WrongQuestionSummary {
  wqId: string;
  questionId: number;
  setId: string;
  subject: IeltsSubject;
  stem: string;
  wrongCount: number;
  lastWrongAt: string;
  status: WrongQuestionStatus;
  knowledgePoint?: string;
}

export interface WrongQuestionDetail extends WrongQuestionSummary {
  question: import('./question').QuestionDto;
  userAnswer?: unknown;
  correctAnswer?: string | string[];
  explanation?: string;
}

export interface WrongQuestionStats {
  total: number;
  unmastered: number;
  reviewing: number;
  mastered: number;
  bySubject: Record<IeltsSubject, number>;
}

export interface AITopic {
  id: string;
  title: string;
  subject: IeltsSubject;
  difficulty: DifficultyLevel;
  description: string;
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
}

export interface AISessionSummary {
  sessionId: string;
  topicId: string;
  topicTitle: string;
  subject: IeltsSubject;
  updatedAt: string;
  messageCount: number;
  preview: string;
}

export interface AISessionDetail extends AISessionSummary {
  messages: AIChatMessage[];
}

export type AIReviewRecommendationType = 'practice' | 'mock' | 'lesson';

export interface AIReviewRecommendation {
  id: string;
  subject: IeltsSubject;
  /** skill fallback 时可为 null */
  knowledgePointId: string | null;
  knowledgePointName: string;
  reason: string;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  questionCount: number;
  /** 推荐类型（D16 必填） */
  type: AIReviewRecommendationType;
  /** 站内 path，如 /ielts/wrong-questions?subject=reading */
  actionUrl: string;
}

export const IELTS_SUBJECT_LABELS: Record<IeltsSubject, string> = {
  listening: '听力',
  reading: '阅读',
  writing: '写作',
  speaking: '口语',
};

export const PRACTICE_STATUS_LABELS: Record<PracticeStatus, string> = {
  not_started: '未开始',
  in_progress: '进行中',
  completed: '已完成',
};
