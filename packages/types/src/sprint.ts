export type SprintTaskStatus = 'pending_teacher' | 'in_progress' | 'answered' | 'cancelled';

export interface SprintFileMetaDto {
  id: number;
  fileName: string;
  fileSize: number;
  contentType: string;
}

export interface SprintUploadResultDto {
  ossId: string;
  url: string;
  fileName: string;
  contentType: string;
  fileSize: number;
}

export interface SprintFileBindDto {
  ossId: string;
  url: string;
  fileName: string;
  contentType: string;
  fileSize: number;
}

export interface SprintAnswerDto {
  version: number;
  remark?: string;
  /** yyyy-MM-dd HH:mm:ss */
  answeredAt: string;
  files: SprintFileMetaDto[];
}

export interface SprintTaskDto {
  id: number;
  title: string;
  status: SprintTaskStatus;
  teacherId: number;
  teacherName?: string;
  teacherAvatarUrl?: string;
  teacherTitle?: string;
  studentId: number;
  studentName?: string;
  studentAvatarUrl?: string;
  remark?: string;
  subject?: string;
  studentFiles: SprintFileMetaDto[];
  currentAnswer: SprintAnswerDto | null;
  /** 仅教师详情 */
  answerHistory?: SprintAnswerDto[];
  currentAnswerVersion?: number;
  fileCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface SprintTeacherOptionDto {
  teacherId: number;
  displayName: string;
  avatarUrl?: string;
  title?: string;
  intro?: string;
  subjects: string[];
}

export interface SprintDownloadDto {
  downloadUrl: string;
  expiresIn: number;
  fileName: string;
  contentType?: string;
}

export interface SprintCreatePayload {
  title: string;
  teacherId: number;
  remark?: string;
  subject?: string;
  files: SprintFileBindDto[];
}

export interface SprintAnswerPayload {
  remark?: string;
  files: SprintFileBindDto[];
}
