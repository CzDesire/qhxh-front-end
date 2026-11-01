import type { IeltsBankType } from './ielts';

export type CourseCategory = 'open' | 'recorded' | 'ielts' | 'alevel' | 'jijing' | 'materials';
export type CourseFormat = 'open' | 'recorded' | 'practice' | 'material' | 'live';
export type CourseLevel = '入门' | '进阶' | '冲刺';
export type CourseStatus = 'published' | 'draft' | 'archived';

/** 考试科目（上传必填，用户端主筛选） */
export type CourseExamType = 'ielts' | 'alevel' | 'other';
/** 内容形态（上传必填，用户端第二筛选） */
export type CourseContentForm = 'open' | 'lecture' | 'skill' | 'mock';

export const COURSE_EXAM_TYPE_OPTIONS: { value: CourseExamType; label: string }[] = [
  { value: 'ielts', label: '雅思' },
  { value: 'alevel', label: 'A-Level' },
  { value: 'other', label: '其他' },
];

export const COURSE_CONTENT_FORM_OPTIONS: { value: CourseContentForm; label: string }[] = [
  { value: 'open', label: '公开课' },
  { value: 'lecture', label: '精讲' },
  { value: 'skill', label: '技巧课' },
  { value: 'mock', label: '模考讲解' },
];

export const COURSE_EXAM_TYPE_LABEL: Record<CourseExamType, string> = {
  ielts: '雅思',
  alevel: 'A-Level',
  other: '其他',
};

export const COURSE_CONTENT_FORM_LABEL: Record<CourseContentForm, string> = {
  open: '公开课',
  lecture: '精讲',
  skill: '技巧课',
  mock: '模考讲解',
};

export interface CourseCollectionRef {
  id: number;
  title: string;
  coverUrl?: string | null;
  episode?: number;
  episodeCount?: number;
}

export interface CourseCollectionDto {
  id: number;
  title: string;
  coverUrl?: string | null;
  description?: string | null;
  sortOrder?: number;
  status?: CourseStatus | string;
  isPublic?: boolean;
  episodeCount?: number;
  /** 用户端合集卡叠图，最多 3 张 */
  previewCovers?: string[];
  /** 合集第一集，供跳转播放页 */
  firstCourseId?: number | null;
  items?: CourseCollectionItemDto[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CourseCollectionItemDto {
  courseId: number;
  sortOrder?: number;
  episode?: number;
  title?: string;
  coverUrl?: string | null;
  hasVideo?: boolean;
  examType?: CourseExamType | string;
  contentForm?: CourseContentForm | string;
  videoDuration?: number | null;
  needPaid?: number;
  isFree?: boolean;
  progressSeconds?: number;
  completed?: boolean;
}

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
  /** @deprecated 旧目录分类，不再写入 */
  category?: CourseCategory;
  /** @deprecated 旧形态字段，不再写入 */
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
  /** recorded | live */
  courseType?: string;
  examType?: CourseExamType;
  contentForm?: CourseContentForm;
  collections?: CourseCollectionRef[];
  collectionIds?: number[];
  needPaid?: number;
  trialSeconds?: number;
  hasVideo?: boolean;
  videoUrl?: string;
  /** 视频时长（秒），上传后由浏览器元数据回填 */
  videoDuration?: number;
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

/** 用户端 /hero 底部「预约咨询」弹窗（微信二维码 + 文案） */
export interface ConsultDto {
  id?: number | null;
  title: string;
  description: string;
  /** 已签名可展示的图片地址（公开读取） */
  qrImageUrl: string;
  /** 管理端回填：OSS 稳定引用，保存时回传，避免把签名 URL 入库 */
  qrImageUrlStable?: string;
  wechatId: string;
  updatedAt?: string | null;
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

export type ScheduleStatus = 'scheduled' | 'completed' | 'cancelled' | 'rescheduled' | 'done';

export interface ScheduleStudentLite {
  id: number;
  name?: string;
}

export interface ScheduleDto {
  id: number;
  title: string;
  startTime: string;
  endTime: string;
  teacherId?: number;
  teacherName?: string;
  /** 兼容：第一位学员 */
  studentId?: number;
  studentName?: string;
  studentIds?: number[];
  students?: ScheduleStudentLite[];
  classId?: number;
  location?: string;
  classinUrl?: string;
  status?: ScheduleStatus;
  subject?: string;
  remark?: string;
  hoursCost?: number;
  forceBooked?: boolean;
  forceReason?: string;
}

export interface TeacherAvailRuleDto {
  id?: number;
  teacherId?: number;
  weekday: number;
  startTod: string;
  endTod: string;
  timezone?: string;
  status?: 'active' | 'inactive';
}

export interface TeacherAvailExceptionDto {
  id?: number;
  teacherId?: number;
  date: string;
  kind: 'block' | 'extra';
  startTod?: string | null;
  endTod?: string | null;
  reason?: string;
}

export interface TimeWindowDto {
  startTime: string;
  endTime: string;
}

export interface TeacherAvailPreviewDto {
  teacherId: number;
  timezone: string;
  rules: TeacherAvailRuleDto[];
  exceptions: TeacherAvailExceptionDto[];
  freeWindows: TimeWindowDto[];
  booked: ScheduleDto[];
  /** 未公布周规则时为 false，默认全不可约 */
  published?: boolean;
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
  examType?: string | null;
  parentId?: number | null;
  sortOrder: number;
  status?: string;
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

/** 雅思听力管理端题目类型（入库值，用户端会 map 成 QuestionType） */
export type IeltsListeningAdminQType = 'fill' | 'choice' | 'matching' | 'multi';

export interface IeltsListeningAdminOption {
  key: string;
  label: string;
}

/** 阅读题组（Q1–Q5 共用标题/说明/选项） */
export interface IeltsQuestionGroupAdmin {
  title?: string;
  instruction?: string;
  qType?: string;
  from?: number;
  to?: number;
  options?: IeltsListeningAdminOption[];
}

export interface IeltsListeningQuestionAdmin {
  id?: number;
  qType?: string;
  type?: string;
  stem?: string;
  text?: string;
  optionsJson?: string | IeltsListeningAdminOption[];
  options?: IeltsListeningAdminOption[];
  answerJson?: string | unknown;
  answer?: unknown;
  score?: number;
  sortOrder?: number;
  explanation?: string | null;
}

/** 管理端 GET/PUT /api/v1/admin/ielts-sets/:id/listening/:part */
export interface IeltsListeningPartAdmin {
  setId: number;
  setNo?: string;
  part: number;
  exists?: boolean;
  sectionId?: number;
  title?: string;
  audioUrl?: string | null;
  audioPlayUrl?: string | null;
  audioUrlFallback?: string | null;
  audioFallbackPlayUrl?: string | null;
  durationSeconds?: number;
  transferMinutes?: number;
  audioOffset?: number;
  layout?: string;
  instruction?: string | null;
  bodyHtml?: string | null;
  optionBank?: IeltsListeningAdminOption[] | null;
  images?: string[];
  imagePlayUrls?: string[];
  contentJson?: Record<string, unknown>;
  questions?: IeltsListeningQuestionAdmin[];
}

/** 管理端 GET/PUT /api/v1/admin/ielts-sets/:id/reading/:passage */
export interface IeltsReadingPassageAdmin {
  setId: number;
  setNo?: string;
  passage: number;
  exists?: boolean;
  sectionId?: number;
  title?: string;
  bodyHtml?: string | null;
  bodyText?: string | null;
  durationMinutes?: number;
  questionGroups?: IeltsQuestionGroupAdmin[];
  contentJson?: Record<string, unknown>;
  questions?: IeltsListeningQuestionAdmin[];
}

/** 管理端 GET/PUT /api/v1/admin/ielts-sets/:id/writing/:task */
export interface IeltsWritingTaskAdmin {
  setId: number;
  setNo?: string;
  task: number;
  exists?: boolean;
  sectionId?: number;
  title?: string;
  description?: string | null;
  chartImageUrl?: string | null;
  /** 预览用签名地址（若后端返回） */
  chartImagePlayUrl?: string | null;
  wordCountMin?: number;
  durationMinutes?: number;
  contentJson?: Record<string, unknown>;
  questions?: IeltsListeningQuestionAdmin[];
}

export interface IeltsSpeakingCueCardAdmin {
  topic?: string;
  prompts?: string[];
}

/** 管理端 GET/PUT /api/v1/admin/ielts-sets/:id/speaking/:part */
export interface IeltsSpeakingPartAdmin {
  setId: number;
  setNo?: string;
  part: number;
  exists?: boolean;
  sectionId?: number;
  title?: string;
  durationMinutes?: number;
  prepareSeconds?: number;
  cueCard?: IeltsSpeakingCueCardAdmin | null;
  contentJson?: Record<string, unknown>;
  questions?: IeltsListeningQuestionAdmin[];
}

/** 雅思套题管理元信息（对齐 /api/v1/admin/ielts-sets） */
export interface IeltsSetAdminMeta {
  id: number;
  /** 业务编号，通常等于 setNo */
  setId?: string;
  setNo?: string;
  /** 所属目录：listening|speaking|reading|writing|set */
  bankType?: IeltsBankType;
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
