/** 教师端 DTO — 与 PRD-Module-06 对齐 */

export type HomeworkStatus = 'draft' | 'published' | 'expired' | 'withdrawn';
export type HomeworkType = 'general' | 'ielts_set';

export interface HomeworkDto {
  id: number;
  title: string;
  description: string;
  subject?: string;
  hwType?: HomeworkType;
  setId?: number | null;
  courseId?: number;
  courseName?: string;
  attachmentUrls: string[];
  dueAt: string;
  status: HomeworkStatus;
  assignedStudentIds: number[];
  assignedStudentCount: number;
  submissionCount: number;
  gradedCount: number;
  createdAt: string;
  updatedAt?: string;
}

export type SubmissionStatus = 'not_submitted' | 'submitted' | 'graded' | 'late' | 'returned';

export interface HomeworkSubmissionDto {
  id: number;
  homeworkId: number;
  homeworkTitle?: string;
  subject?: string;
  studentId: number;
  studentName: string;
  studentAvatar?: string;
  submittedAt?: string;
  dueAt?: string;
  status: SubmissionStatus;
  content?: string;
  attachmentUrls?: string[];
  score?: number | null;
  maxScore?: number | null;
  comment?: string | null;
  isLate?: boolean;
  homeworkDescription?: string;
}

export interface GradePayload {
  score: number;
  maxScore?: number;
  comment: string;
  status: 'draft' | 'graded';
}

export interface GradingDetailDto extends HomeworkSubmissionDto {
  siblings?: {
    prevId?: number | null;
    nextId?: number | null;
  };
}

export interface TeacherStudentDto {
  id: number;
  name: string;
  avatar?: string;
  subject?: string;
  lastActiveAt?: string;
}

export type ProgressStatus = 'excellent' | 'good' | 'needs_attention' | 'no_data';

export interface StudentProgressDto {
  studentId: number;
  studentName: string;
  studentAvatar?: string;
  practiceCount: number;
  accuracy: number; // 0–1
  lastActiveAt?: string;
  status: ProgressStatus;
}

export interface TeacherDashboardDto {
  weeklyLessons: number;
  pendingGrading: number;
  pendingSprintTasks?: number;
  activeHomework?: number;
  activeStudents: number;
  todaySchedules: import('./domain').ScheduleDto[];
  recentSubmissions: Array<{
    submissionId: number;
    studentName: string;
    homeworkTitle: string;
    submittedAt: string;
  }>;
}

export interface ClassNoteDto {
  id: number;
  courseId: number;
  courseName?: string;
  title: string;
  content: string;
  template?: string;
  wordCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CourseLiteDto {
  id: number;
  title: string;
  subject?: string;
  coverUrl?: string;
  studentCount?: number;
}

export interface PptFileDto {
  id: number;
  fileName: string;
  fileUrl: string;
  fileSize?: number;
  totalPages?: number;
}

export interface HomeworkFormPayload {
  title: string;
  description: string;
  subject?: string;
  hwType?: HomeworkType;
  setId?: number | null;
  courseId?: number;
  attachmentUrls?: string[];
  dueAt: string;
  assignedStudentIds: number[];
  status: 'draft' | 'published';
}

export interface RowsResult<T> {
  rows: T[];
  total: number;
}
