export type CourseCategory = 'open' | 'recorded' | 'ielts' | 'alevel' | 'jijing' | 'materials';
export type CourseFormat = 'open' | 'recorded' | 'practice' | 'material' | 'live';
export type CourseLevel = '入门' | '进阶' | '冲刺';
export type CourseStatus = 'published' | 'draft' | 'archived';

export interface CourseDto {
  id: number;
  title: string;
  coverUrl?: string;
  description?: string;
  teacherId?: number;
  teacherName?: string;
  teacherTitle?: string;
  isPublic: boolean;
  createdAt: string;
  /** 目录分类，对齐用户端 CourseCatalogItem */
  category?: CourseCategory;
  format?: CourseFormat;
  subject?: string;
  durationLabel?: string;
  lessonCount?: number;
  tags?: string[];
  level?: CourseLevel;
  isFree?: boolean;
  isPopular?: boolean;
  isNew?: boolean;
  href?: string;
  status?: CourseStatus;
  videoUrl?: string;
  classinUrl?: string;
  liveStartAt?: string;
  liveEndAt?: string;
  students?: number;
  rating?: number;
  ratingCount?: number;
}

export interface MaterialDto {
  id: number;
  title: string;
  fileUrl: string;
  fileType: 'pdf' | 'audio' | 'video' | 'image';
  size: number;
  downloadCount: number;
  subject?: string;
  /** 上线状态：true 上线 */
  status?: boolean;
}

export interface CarouselDto {
  id: number;
  title: string;
  subtitle?: string;
  imageUrl: string;
  linkUrl?: string;
  buttonText?: string;
  sortOrder: number;
  isEnabled: boolean;
}

export interface TeacherDto {
  id: number;
  name: string;
  avatar?: string;
  title?: string;
  introduction?: string;
  subjects?: string[];
  displayOrder?: number;
}

export interface ScoreBoardCaseDto {
  id: number;
  studentName: string;
  beforeScore: number;
  afterScore: number;
  examType: 'ielts' | 'alevel';
  subject?: string;
  testDate?: string;
  comment?: string;
  description?: string;
}

export interface TestimonialDto {
  id: number;
  nickname: string;
  avatar?: string;
  rating: number;
  content: string;
  courseName?: string;
  sortOrder?: number;
  isEnabled?: boolean;
}

export type ScheduleStatus = 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';

export interface ScheduleDto {
  id: number;
  title: string;
  startTime: string;
  endTime: string;
  teacherId?: number;
  teacherName?: string;
  studentId?: number;
  studentName?: string;
  classId?: number;
  location?: string;
  classinUrl?: string;
  status?: ScheduleStatus;
  subject?: string;
  remark?: string;
}

/** 管理员端全局参数 */
export interface GlobalParamDto {
  id: number;
  key: string;
  value: string;
  type: 'string' | 'number' | 'boolean' | 'json';
  group: string;
  description?: string;
  updatedAt?: string;
}

/** 操作日志 */
export interface AdminLogDto {
  id: number;
  operatorId: number;
  operatorName: string;
  action: string;
  targetType: string;
  targetId: string;
  detail?: string;
  ip?: string;
  createdAt: string;
}

/** 科目节点 */
export interface SubjectNodeDto {
  id: number;
  code: string;
  name: string;
  parentId?: number | null;
  sortOrder: number;
  children?: SubjectNodeDto[];
}

/** 知识点节点 */
export interface KnowledgePointDto {
  id: number;
  name: string;
  subjectCode: string;
  parentId?: number | null;
  questionCount: number;
  sortOrder: number;
  children?: KnowledgePointDto[];
}

/** AI 话题 */
export interface AiTopicDto {
  id: number;
  title: string;
  subject: string;
  difficulty: number;
  description?: string;
  isEnabled: boolean;
}

/** 会员权益（轨道 A） */
export interface MembershipDto {
  userId: number;
  serviceType: 'ielts' | 'alevel' | 'all';
  isActive: boolean;
  expiresAt?: string;
  permissions?: string[];
}

/** 课时包（轨道 B） */
export interface HoursPackageDto {
  userId: number;
  serviceType: 'ielts' | 'alevel' | 'all';
  totalHours: number;
  remainingHours: number;
  expiresAt?: string;
}

export interface HoursLogDto {
  id: number;
  userId: number;
  delta: number;
  reason: string;
  operatorName: string;
  createdAt: string;
}

/** 管理员用户详情 */
export interface AdminUserDetailDto {
  userId: number;
  userName: string;
  nickName?: string;
  email?: string;
  phonenumber?: string;
  avatar?: string;
  roles: string[];
  permissions: string[];
  status: 'active' | 'disabled';
  createdAt?: string;
  membership?: MembershipDto;
  hours?: HoursPackageDto;
  stats?: {
    practiceCount: number;
    aiCount: number;
    wordCount: number;
  };
}

/** 雅思套题管理元信息（对齐 /api/v1/admin/ielts-sets） */
export interface IeltsSetAdminMeta {
  id: number;
  /** 业务编号，通常等于 setNo */
  setId?: string;
  setNo?: string;
  title?: string;
  description?: string;
  coverUrl?: string;
  sortOrder?: number;
  status?: string;
  date?: string;
  weekday?: string;
  examType?: string;
  region?: string;
  difficulty?: 1 | 2 | 3 | 4 | 5;
  isFree: boolean | number;
  hasListening?: boolean;
  hasReading?: boolean;
  hasWriting?: boolean;
  hasSpeaking?: boolean;
}
