import type { QuestionDto } from './question';

export type AlevelSubject =
  'math' | 'further_math' | 'physics' | 'chemistry' | 'biology' | 'economics';

export type AlevelSeason = 'summer' | 'winter';

export type AlevelQuestionKind = 'choice' | 'fill' | 'essay' | 'proof';

export type AlevelQuestionSubtype = 'short_answer' | 'long_answer' | 'calculation';

/** 试卷主交互模式：真题默认 paper_task */
export type AlevelPaperPrimaryMode = 'paper_task' | 'online' | 'both';

/** 练习尝试模式 */
export type AlevelPracticeMode = 'online' | 'paper_task';

export type AlevelExamBoard = 'cie' | 'edexcel' | 'aqa' | 'ocr' | 'other' | string;

export type AiJudgeMode = 'rule' | 'ai' | 'hybrid';

export type AiJudgeStatus = 'success' | 'partial' | 'failed' | 'manual_review' | 'processing';

export type AiJudgeScene =
  'practice_judge' | 'practice_paper' | 'photo_correction' | 'teacher_assist' | 'paper_judge';

/** Agents 综合建议正文 */
export interface AgentsAdviceContent {
  overallSummary?: string;
  estimatedTotal?: number | null;
  estimatedMax?: number | null;
  strengths?: string[];
  weaknesses?: string[];
  knowledgeGaps?: string[];
  lossPatterns?: string[];
  studyPlan?: string[];
  nextActions?: string[];
  gradeHint?: string | null;
}

/** Paper Task · 单题复盘 */
export interface PaperQuestionReview {
  practiceId: number;
  questionId: number;
  stem?: string;
  questionNo?: string;
  stemImageUrls?: string[];
  msImageUrls?: string[];
  qpPageStart?: number;
  qpPageEnd?: number;
  questionType?: string;
  maxScore?: number;
  referenceAnswer?: string;
  scoringCriteria?: unknown;
  sortOrder?: number;
  aiStatus?: string;
  score?: number;
  aiResult?: Record<string, unknown> | null;
  correctionId?: number | string;
}

export interface PaperReviewBundle {
  practiceId: number;
  items: PaperQuestionReview[];
  count: number;
  agentsJudge?: {
    jobId?: string;
    status?: string;
    totalScore?: number;
    maxScore?: number;
    mock?: boolean;
    warnings?: string[];
    results?: unknown[];
    updatedAt?: string;
  } | null;
  agentsAdvice?: {
    jobId?: string;
    status?: string;
    mock?: boolean;
    model?: string;
    advice?: AgentsAdviceContent;
    updatedAt?: string;
  } | null;
}

/** 答卷资产（整卷上传） */
export interface AlevelSubmissionAsset {
  url: string;
  fileName?: string | null;
  contentType?: string | null;
  sortOrder?: number;
  uploadedAt?: string;
}

/** 任务画像 v0（无 AI） */
export interface AlevelTaskProfileV0 {
  version: 'task_profile_v0' | string;
  paperId: number;
  mode: 'paper_task' | string;
  durationSeconds?: number | null;
  suggestedDurationSeconds?: number | null;
  assetCount: number;
  selfScore?: number | null;
  totalScore?: number | null;
  msUnlocked: boolean;
  judgeStatus: 'not_requested' | 'pending' | 'done' | 'failed' | string;
  completedAt?: string;
}

export interface AlevelDownloadLink {
  downloadUrl: string;
  expiresIn: number;
  fileName?: string;
  type?: 'question_paper' | 'mark_scheme' | string;
}

export interface AlevelPaperTaskAttempt {
  id: number;
  practiceId?: number;
  recordId?: number;
  paperId: number;
  mode: AlevelPracticeMode;
  status: string;
  durationSeconds?: number | null;
  selfScore?: number | null;
  score?: number | null;
  totalScore?: number | null;
  msUnlocked?: boolean;
  msUnlockedAt?: string | null;
  startedAt?: string;
  submittedAt?: string | null;
  createdAt?: string;
  assets: AlevelSubmissionAsset[];
  title?: string;
  subject?: AlevelSubject;
  hasQuestionPaper?: boolean;
  hasMarkScheme?: boolean;
  primaryMode?: AlevelPaperPrimaryMode;
  taskProfile?: AlevelTaskProfileV0 | null;
  judgeStatus?: string;
  aiFeedback?: string | null;
}

/** 统一研判/批改结果（API camelCase） */
export interface AiJudgeResult {
  judgeMode: AiJudgeMode;
  status: AiJudgeStatus;
  scene: AiJudgeScene;
  score: number;
  maxScore: number;
  percentage?: number;
  isCorrect?: boolean;
  blankResults?: Array<{
    index: number;
    correct: boolean;
    expected?: string;
    userValue?: string;
  }>;
  breakdown?: Array<{
    criterionId?: string;
    criterion: string;
    maxScore: number;
    score: number;
    comment: string;
  }>;
  overallComment?: string;
  explanation?: string;
  errorType?: string;
  errors?: Array<{
    errorType: string;
    description: string;
    suggestion: string;
  }>;
  knowledgePoints?: Array<{
    kpId?: string;
    kpName: string;
    confidence?: number;
  }>;
  steps?: Array<{
    stepNumber: number;
    description: string;
    keyFormula?: string;
  }>;
  referenceAnswer?: string;
  difficultyEstimate?: number;
  correctionId?: string;
  requestId: string;
  manualReview?: boolean;
  questionId?: number;
}

export interface PracticeJudgeRequest {
  practiceRecordId?: string | number;
  paperId?: number;
  questionId: string | number;
  questionType: AlevelQuestionKind;
  subtype?: AlevelQuestionSubtype;
  userAnswer: unknown;
  answerImages?: string[];
  mode?: 'score_only' | 'full';
}

export interface AlevelPaperSubmitRequest {
  paperId: number;
  practiceRecordId?: number;
  answers: Record<string | number, unknown>;
  answerImages?: Record<string | number, string[]>;
  durationSeconds?: number;
  flaggedQuestionIds?: number[];
}

export interface AlevelPaperSubmitResult {
  recordId: number;
  practiceId?: number;
  reportId?: number;
  status: string;
  score?: number;
  totalScore?: number;
  pendingAiCount?: number;
}

export const ALEVEL_SUBJECT_LABELS: Record<AlevelSubject, string> = {
  math: '数学',
  further_math: '进阶数学',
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
  id: string;
  name: string;
  description: string;
  category: 'science' | 'humanities' | 'other';
  icon?: string;
  questionCount: number;
  setCount: number;
  knowledgePointCount: number;
  latestSeason?: string;
  years?: number[];
  seasons?: string[];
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
  primaryMode?: AlevelPaperPrimaryMode;
  examBoard?: AlevelExamBoard;
  hasQuestionPaper?: boolean;
  hasMarkScheme?: boolean;
  description?: string;
  latestPracticeId?: number;
  latestStatus?: string;
  locked?: boolean;
  /** 管理端写入；用户端下载走专用接口，不依赖此字段 */
  questionPaperUrl?: string;
  markSchemeUrl?: string;
  questionPaperOssId?: number | string;
  markSchemeOssId?: number | string;
}

export interface AlevelPaperListItem {
  id: number;
  title: string;
  subject: AlevelSubject | string;
  year: number;
  season?: AlevelSeason | string | null;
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
  primaryMode?: AlevelPaperPrimaryMode;
  examBoard?: AlevelExamBoard;
  hasQuestionPaper?: boolean;
  hasMarkScheme?: boolean;
  locked?: boolean;
  questionPaperUrl?: string;
  markSchemeUrl?: string;
  questionPaperOssId?: number | string;
  markSchemeOssId?: number | string;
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
  /** paper_task 完成报告扩展 */
  mode?: AlevelPracticeMode | string;
  status?: string;
  durationSeconds?: number | null;
  judgeStatus?: string;
  msUnlocked?: boolean;
  assets?: AlevelSubmissionAsset[];
  taskProfile?: AlevelTaskProfileV0 | null;
  selfScore?: number | null;
}

export type AlevelWrongStatus = 'unmastered' | 'reviewing' | 'mastered';
export type AlevelWrongSource = 'online' | 'paper_judge' | 'photo' | 'manual';

export interface AlevelWrongQuestionSummary {
  id: number;
  wqId: string;
  examType?: 'alevel';
  questionId: number;
  paperId?: number;
  paperTitle?: string;
  subject?: string;
  questionNo?: string;
  questionType?: AlevelQuestionKind | string;
  source?: AlevelWrongSource | string;
  stem?: string;
  wrongCount: number;
  lastWrongAt: string;
  status: AlevelWrongStatus;
  mastered: boolean;
  score?: number | null;
  maxScore?: number | null;
  retryable?: boolean;
  detailPath?: string;
  correctStreak?: number;
}

export interface AlevelWrongQuestionDetail extends AlevelWrongQuestionSummary {
  userAnswer?: unknown;
  referenceAnswer?: string;
  correctAnswer?: string;
  stemImageUrls?: string[];
  msImageUrls?: string[];
  msLocked?: boolean;
  optionsJson?: Array<{ key?: string; label?: string } | string> | null;
  lastComment?: string;
  knowledgeIds?: string;
}

export interface AlevelWrongQuestionStats {
  total: number;
  unmastered: number;
  reviewing: number;
  mastered: number;
  recent7d?: number;
  bySubject?: Record<string, number>;
}

export interface MeWrongQuestionStats {
  ielts: {
    total: number;
    unmastered: number;
    reviewing: number;
    mastered: number;
  };
  alevel: AlevelWrongQuestionStats;
  total: {
    total: number;
    unmastered: number;
    reviewing: number;
    mastered: number;
  };
}

export interface MeWrongQuestionRow {
  id: number;
  wqId?: string;
  examType: 'ielts' | 'alevel';
  detailPath: string;
  stem?: string;
  subject?: string;
  status?: string;
  wrongCount?: number;
  lastWrongAt?: string;
  paperTitle?: string;
  setTitle?: string;
  questionNo?: string;
  score?: number | null;
  maxScore?: number | null;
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
