/** 雅思模块领域类型 — 对齐 PRD-Module-02 */

export type IeltsSubject = 'listening' | 'reading' | 'writing' | 'speaking';

/** 管理端真题库五个目录；套题 = 完整模考 */
export type IeltsBankType = IeltsSubject | 'set';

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

export type IeltsExamKind = 'lrw' | 'speaking' | 'preview';

export type IeltsExamPublishStatus = 'draft' | 'ready' | 'reviewable' | 'archived';

export type IeltsExamCardStatus =
  'not_started' | 'in_progress' | 'scoring' | 'scored' | 'score_failed' | 'voided';

export type IeltsWritingState = 'deferred' | 'scoring' | 'scored' | 'failed';

/** 列表增量 portraitScore。没有计入水平的场次时整个字段为 null。 */
export interface IeltsExamPortraitScore {
  listening: number | null;
  reading: number | null;
  writing: number | null;
  writingState?: IeltsWritingState | null;
  speaking: number | null;
  overall: number | null;
  overallText?: string | null;
}

export interface IeltsExamActiveAttempt {
  attemptId: string;
  kind: IeltsExamKind;
  status: string;
  section: string | null;
  sectionDeadline: number | null;
  serverNow: number;
}

export interface IeltsExamRecordScores {
  listening: number | null;
  reading: number | null;
  writing: number | null;
  speaking: number | null;
  overall: number | null;
}

/** GET /sets/{id} records[]。submittedAt 是 epoch 毫秒。 */
export interface IeltsExamSetRecord {
  attemptId: string;
  kind: IeltsExamKind;
  status: string;
  submittedAt: number | null;
  countsForPortrait: boolean;
  scores: IeltsExamRecordScores;
}

export interface IeltsSetListItem {
  setId: string;
  title?: string;
  setNo?: string;
  bankType?: IeltsBankType;
  date: string;
  weekday: string;
  /** 未分类为 null，不要默认成 "A类" 或 "academic"。 */
  examType: string | null;
  region: string;
  difficulty: DifficultyLevel;
  subjects: SubjectMeta[];
  overallStatus: PracticeStatus;
  userScore?: number;
  recordId?: number;
  isFree: boolean;
  examPublishStatus?: IeltsExamPublishStatus;
  cardStatus?: IeltsExamCardStatus;
  portraitScore?: IeltsExamPortraitScore | null;
  attemptCount?: number | null;
  speakingAvailable?: boolean;
  /** epoch 毫秒，不是日期字符串。 */
  homeworkDueAt?: number | null;
  activeAttempt?: IeltsExamActiveAttempt | null;
}

export interface IeltsSetDetail {
  setId: string;
  title?: string;
  setNo?: string;
  date: string;
  weekday: string;
  /** 未分类为 null，不要默认成 "A类" 或 "academic"。 */
  examType: string | null;
  region: string;
  difficulty: DifficultyLevel;
  difficultyLabel: string;
  subjects: SubjectMeta[];
  overallProgress: number;
  history: PracticeHistoryItem[];
  isFree?: boolean;
  locked?: boolean;
  records?: IeltsExamSetRecord[];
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

/** 阅读/听力卷面题组，如 Questions 1–5 */
export interface IeltsQuestionGroup {
  title?: string;
  instruction?: string;
  qType?: string;
  from?: number;
  to?: number;
  options?: import('./question').QuestionOption[];
  questionIds?: number[];
}

export interface ReadingPassageContent {
  setId: string;
  passage: number;
  title: string;
  bodyHtml: string;
  /** 纯文本正文；有则优先于把 HTML 当录入源 */
  bodyText?: string;
  durationMinutes: number;
  questions: import('./question').QuestionDto[];
  questionGroups?: IeltsQuestionGroup[];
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

export type JijingNodeType = 'folder' | 'file' | 'article';
export type JijingPreviewType = 'pdf' | 'image' | 'office' | 'article' | 'unsupported';

export interface JijingBreadcrumb {
  id: number;
  name: string;
}

export interface JijingNode {
  id: number;
  parentId: number;
  nodeType: JijingNodeType;
  name: string;
  examType?: string;
  ext?: string | null;
  mimeType?: string | null;
  ossId?: number | null;
  fileSize?: number | null;
  viewCount: number;
  sortOrder?: number;
  status?: string;
  isFavorite?: boolean;
  updatedAt?: string;
  createdAt?: string;
  contentHtml?: string | null;
  breadcrumbs?: JijingBreadcrumb[];
}

export interface JijingFolderTreeNode {
  id: number;
  parentId: number;
  name: string;
  nodeType: 'folder';
  status?: string;
  children: JijingFolderTreeNode[];
}

export interface JijingNodeList {
  parentId: number;
  breadcrumbs: JijingBreadcrumb[];
  rows: JijingNode[];
  total: number;
}

export interface JijingPreview extends JijingNode {
  previewType: JijingPreviewType;
  previewUrl?: string | null;
  downloadUrl?: string | null;
  contentHtml?: string | null;
}

/** @deprecated 机经已改为目录库，保留别名以免旧 mock 立刻炸掉 */
export type JijingListItem = JijingNode & {
  jijingId?: string;
  title?: string;
  subject?: IeltsSubject;
  examDate?: string;
  year?: number;
  summary?: string;
};

/** @deprecated */
export interface JijingDetail extends JijingListItem {
  contentHtml?: string | null;
  tags?: string[];
  relatedSetIds?: string[];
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
