/**
 * 管理员端本地 Mock 数据。
 * 后端接口不可用时降级使用，保证页面可演示。
 */
import type {
  AdminLogDto,
  AdminUserDetailDto,
  AiTopicDto,
  AlevelPaperListItem,
  CarouselDto,
  CourseDto,
  GlobalParamDto,
  IeltsSetAdminMeta,
  KnowledgePointDto,
  MaterialDto,
  ScheduleDto,
  SubjectNodeDto,
  TeacherDto,
  TestimonialDto,
  WordBookDto,
  WordDto,
} from '@qhxh/types';
import type { JijingDetail } from '@qhxh/types';

export const MOCK_CAROUSEL: CarouselDto[] = [
  {
    id: 1,
    title: '启汇曦和 · 雅思冲刺营',
    subtitle: '四科全能 · 真题精练',
    imageUrl: 'https://picsum.photos/seed/carousel1/800/400',
    linkUrl: '/ielts',
    buttonText: '开始练习',
    sortOrder: 1,
    isEnabled: true,
  },
  {
    id: 2,
    title: 'A-Level 暑期特训',
    subtitle: '数学 / 物理 / 经济',
    imageUrl: 'https://picsum.photos/seed/carousel2/800/400',
    linkUrl: '/alevel',
    buttonText: '了解详情',
    sortOrder: 2,
    isEnabled: false,
  },
];

export const MOCK_TEACHERS: TeacherDto[] = [
  {
    id: 1,
    name: '王雅思',
    avatar: 'https://picsum.photos/seed/t1/100',
    title: '雅思听力 / 口语主讲',
    introduction: '剑桥雅思满分经验，10 年教学',
    subjects: ['IELTS 听力', 'IELTS 口语'],
    displayOrder: 1,
  },
  {
    id: 2,
    name: '李数理',
    avatar: 'https://picsum.photos/seed/t2/100',
    title: 'A-Level Math 主讲',
    introduction: '牛津数学背景，擅长难点拆解',
    subjects: ['A-Level Math'],
    displayOrder: 2,
  },
];

export const MOCK_TESTIMONIALS: TestimonialDto[] = [
  {
    id: 1,
    nickname: '小雨',
    rating: 5,
    content: '三个月从 5.5 到 7.0，老师非常负责！',
    courseName: '雅思 1 对 1',
    sortOrder: 1,
    isEnabled: true,
  },
  {
    id: 2,
    nickname: 'Alex',
    rating: 5,
    content: 'A-Level 数学从 C 到 A*，讲义很清晰。',
    courseName: 'A-Level Math',
    sortOrder: 2,
    isEnabled: true,
  },
];

export const MOCK_COURSES: CourseDto[] = [
  {
    id: 1,
    title: '雅思听力精听训练营',
    coverUrl: 'https://picsum.photos/seed/c1/400/240',
    description: '系统精听方法 + 真题精练',
    teacherName: '王雅思',
    teacherTitle: '雅思听力主讲',
    isPublic: true,
    createdAt: '2026-01-01T00:00:00Z',
    examType: 'ielts',
    contentForm: 'lecture',
    category: 'ielts',
    format: 'recorded',
    subject: '雅思听力',
    durationLabel: '12 课时',
    lessonCount: 12,
    tags: ['听力', '精听'],
    level: '进阶',
    isFree: false,
    isPopular: true,
    status: 'published',
    students: 1280,
    rating: 4.9,
    ratingCount: 320,
    href: '/courses/1',
  },
];

export const MOCK_MATERIALS: MaterialDto[] = [
  {
    id: 1,
    title: '雅思听力机经笔记',
    fileUrl: 'https://example.com/files/note.pdf',
    fileType: 'pdf',
    size: 2_400_000,
    downloadCount: 560,
    subject: '雅思听力',
    status: true,
  },
];

export const MOCK_IELTS_SETS: IeltsSetAdminMeta[] = [
  {
    id: 1,
    setId: '2024-01-13',
    date: '2024-01-13',
    weekday: '周六',
    examType: 'Academic',
    region: '大陆',
    difficulty: 3,
    isFree: true,
    bankType: 'set',
    hasListening: true,
    hasReading: true,
    hasWriting: true,
    hasSpeaking: false,
  },
  {
    id: 2,
    setId: '2024-03-09',
    date: '2024-03-09',
    weekday: '周六',
    examType: 'Academic',
    region: '大陆',
    difficulty: 4,
    isFree: false,
    bankType: 'set',
    hasListening: true,
    hasReading: true,
    hasWriting: true,
    hasSpeaking: true,
  },
];

export const MOCK_ALEVEL_PAPERS: AlevelPaperListItem[] = [
  {
    id: 1,
    title: 'Math P1 2023 Summer',
    subject: 'math',
    year: 2023,
    season: 'summer',
    paperNumber: 'P1',
    allowsImageAnswer: true,
    durationSeconds: 5400,
    totalScore: 100,
    difficulty: 3,
    isFree: true,
    practiced: false,
    questionCount: 10,
    knowledgePoints: ['代数', '函数'],
  },
  {
    id: 2,
    title: 'Physics P2 2024 Winter',
    subject: 'physics',
    year: 2024,
    season: 'winter',
    paperNumber: 'P2',
    allowsImageAnswer: true,
    durationSeconds: 7200,
    totalScore: 80,
    difficulty: 4,
    isFree: false,
    practiced: false,
    questionCount: 8,
    knowledgePoints: ['力学', '电路'],
  },
];

export const MOCK_JIJING: JijingDetail[] = [
  {
    id: 1,
    parentId: 0,
    nodeType: 'article',
    name: '2024 年 1 月口语机经',
    jijingId: 'jj-2024-01',
    title: '2024 年 1 月口语机经',
    subject: 'speaking',
    examDate: '2024-01-15',
    year: 2024,
    summary: 'Part1 高频话题汇总',
    isFavorite: false,
    viewCount: 2300,
    contentHtml: '<p>本月口语机经覆盖家乡、工作、学习等话题。</p>',
    tags: ['口语', 'Part1'],
    relatedSetIds: ['2024-01-13'],
  },
];

export const MOCK_WORD_BOOKS: WordBookDto[] = [
  {
    id: 1,
    name: '雅思核心词汇 4000',
    wordCount: 4000,
    coverUrl: 'https://picsum.photos/seed/wb1/200',
    category: '核心',
    description: '高频核心词',
  },
];

export const MOCK_WORDS: Record<number, WordDto[]> = {
  1: [
    {
      id: 1,
      word: 'abandon',
      phonetic: '/əˈbændən/',
      definition: 'v. 放弃；抛弃',
      example: 'They abandoned the project.',
    },
    {
      id: 2,
      word: 'academic',
      phonetic: '/ˌækəˈdemɪk/',
      definition: 'adj. 学术的',
      example: 'academic performance',
    },
  ],
};

export const MOCK_USERS: AdminUserDetailDto[] = [
  {
    userId: 1001,
    userName: 'student01',
    nickName: '小雨',
    email: 'xiaoyu@example.com',
    phonenumber: '138****0001',
    avatar: 'https://picsum.photos/seed/u1/80',
    roles: ['paid_user'],
    permissions: ['ielts:practice:start'],
    status: 'active',
    createdAt: '2025-06-01T08:00:00Z',
    membership: {
      userId: 1001,
      serviceType: 'all',
      isActive: true,
      expiresAt: '2026-12-31',
    },
    hours: {
      userId: 1001,
      serviceType: 'ielts',
      totalHours: 40,
      remainingHours: 12,
      expiresAt: '2026-12-31',
    },
    stats: { practiceCount: 86, aiCount: 24, wordCount: 1200 },
  },
  {
    userId: 1002,
    userName: 'free_user',
    nickName: '访客甲',
    email: 'free@example.com',
    roles: ['user'],
    permissions: [],
    status: 'active',
    createdAt: '2026-01-10T10:00:00Z',
    membership: { userId: 1002, serviceType: 'ielts', isActive: false },
    hours: { userId: 1002, serviceType: 'ielts', totalHours: 0, remainingHours: 0 },
    stats: { practiceCount: 3, aiCount: 0, wordCount: 50 },
  },
  {
    userId: 2001,
    userName: 'teacher_wang',
    nickName: '王雅思',
    roles: ['teacher'],
    permissions: [],
    status: 'active',
    createdAt: '2024-01-01T00:00:00Z',
  },
];

export const MOCK_SCHEDULE: ScheduleDto[] = [
  {
    id: 1,
    title: '雅思口语 1v1',
    startTime: '2026-07-16T10:00:00+08:00',
    endTime: '2026-07-16T11:00:00+08:00',
    teacherId: 1,
    teacherName: '王雅思',
    studentId: 1001,
    studentName: '小雨',
    location: '线上 ClassIn',
    classinUrl: 'https://classin.example.com/room/1',
    status: 'scheduled',
    subject: 'IELTS 口语',
  },
];

export const MOCK_SUBJECTS: SubjectNodeDto[] = [
  {
    id: 1,
    code: 'ielts',
    name: '雅思',
    examType: 'ielts',
    parentId: null,
    sortOrder: 1,
    children: [
      { id: 11, code: 'ielts-listening', name: '听力', parentId: 1, sortOrder: 1 },
      { id: 12, code: 'ielts-reading', name: '阅读', parentId: 1, sortOrder: 2 },
      { id: 13, code: 'ielts-writing', name: '写作', parentId: 1, sortOrder: 3 },
      { id: 14, code: 'ielts-speaking', name: '口语', parentId: 1, sortOrder: 4 },
    ],
  },
  {
    id: 2,
    code: 'alevel',
    name: 'A-Level',
    examType: 'alevel',
    parentId: null,
    sortOrder: 2,
    children: [
      { id: 21, code: 'alevel-math', name: '数学', parentId: 2, sortOrder: 1 },
      { id: 22, code: 'alevel-physics', name: '物理', parentId: 2, sortOrder: 2 },
      { id: 23, code: 'alevel-chemistry', name: '化学', parentId: 2, sortOrder: 3 },
      { id: 24, code: 'alevel-biology', name: '生物', parentId: 2, sortOrder: 4 },
      { id: 25, code: 'alevel-economics', name: '经济', parentId: 2, sortOrder: 5 },
    ],
  },
];

export const MOCK_KNOWLEDGE: KnowledgePointDto[] = [
  {
    id: 1,
    name: '代数',
    subjectCode: 'alevel-math',
    parentId: null,
    questionCount: 48,
    sortOrder: 1,
    children: [
      {
        id: 11,
        name: '二次函数',
        subjectCode: 'alevel-math',
        parentId: 1,
        questionCount: 12,
        sortOrder: 1,
      },
    ],
  },
  {
    id: 2,
    name: '定位词',
    subjectCode: 'ielts-listening',
    parentId: null,
    questionCount: 36,
    sortOrder: 1,
  },
];

export const MOCK_GLOBAL_PARAMS: GlobalParamDto[] = [
  {
    id: 1,
    key: 'system.maintenance_mode',
    value: 'false',
    type: 'boolean',
    group: '系统开关',
    description: '维护模式',
  },
  {
    id: 2,
    key: 'system.allow_registration',
    value: 'true',
    type: 'boolean',
    group: '系统开关',
    description: '允许注册',
  },
  {
    id: 3,
    key: 'feature.enable_paid_gate',
    value: 'false',
    type: 'boolean',
    group: '系统开关',
    description: '付费门控',
  },
  {
    id: 4,
    key: 'system.allow_ai_practice',
    value: 'true',
    type: 'boolean',
    group: '系统开关',
    description: '允许 AI 练习',
  },
  {
    id: 5,
    key: 'system.max_upload_size',
    value: '50',
    type: 'number',
    group: '上传配置',
    description: '上传上限 MB',
  },
];

export const MOCK_LOGS: AdminLogDto[] = [
  {
    id: 1,
    operatorId: 1,
    operatorName: 'admin',
    action: 'UPDATE',
    targetType: 'Carousel',
    targetId: '1',
    detail: '{"title":"启汇曦和 · 雅思冲刺营"}',
    ip: '127.0.0.1',
    createdAt: '2026-07-15T09:00:00Z',
  },
  {
    id: 2,
    operatorId: 1,
    operatorName: 'admin',
    action: 'GRANT_MEMBERSHIP',
    targetType: 'Membership',
    targetId: '1001',
    detail: '{"serviceType":"all","expiresAt":"2026-12-31"}',
    ip: '127.0.0.1',
    createdAt: '2026-07-14T14:20:00Z',
  },
];

export const MOCK_AI_TOPICS: AiTopicDto[] = [
  {
    id: 1,
    title: '描述一座城市',
    subject: 'speaking',
    difficulty: 2,
    description: '口语 AI 练习话题',
    isEnabled: true,
  },
];

type MutableRow = { id: number } & Record<string, unknown>;

const STORE: Record<string, MutableRow[]> = {
  carousel: MOCK_CAROUSEL.map((x) => ({ ...x })),
  carousels: MOCK_CAROUSEL.map((x) => ({ ...x })),
  teachers: MOCK_TEACHERS.map((x) => ({ ...x })),
  testimonials: MOCK_TESTIMONIALS.map((x) => ({ ...x })),
  courses: MOCK_COURSES.map((x) => ({ ...x })),
  materials: MOCK_MATERIALS.map((x) => ({ ...x })),
  'ielts-sets': MOCK_IELTS_SETS.map((x) => ({ ...x })),
  'alevel-papers': MOCK_ALEVEL_PAPERS.map((x) => ({ ...x })),
  jijing: MOCK_JIJING.map((x, i) => ({ ...x, id: i + 1 })),
  'word-books': MOCK_WORD_BOOKS.map((x) => ({ ...x })),
  users: MOCK_USERS.map((x) => ({ ...x, id: x.userId })),
  schedule: MOCK_SCHEDULE.map((x) => ({ ...x })),
  schedules: MOCK_SCHEDULE.map((x) => ({ ...x })),
  subjects: MOCK_SUBJECTS.map((x) => ({ ...x })),
  'knowledge-points': MOCK_KNOWLEDGE.map((x) => ({ ...x })),
  'global-params': MOCK_GLOBAL_PARAMS.map((x) => ({ ...x })),
  logs: MOCK_LOGS.map((x) => ({ ...x })),
  'ai-topics': MOCK_AI_TOPICS.map((x) => ({ ...x })),
};

export function getMockList<T>(resource: string): T[] {
  return (STORE[resource] || []).map((row) => ({ ...row })) as T[];
}

export function getMockById<T>(resource: string, id: number): T | undefined {
  const row = (STORE[resource] || []).find((item) => item.id === id);
  return row ? ({ ...row } as T) : undefined;
}

export function createMock<T extends Record<string, unknown>>(
  resource: string,
  payload: Partial<T>,
): T {
  const list = STORE[resource] || (STORE[resource] = []);
  const nextId = list.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
  const row = { ...payload, id: nextId } as MutableRow;
  list.push(row);
  exclusiveEnableHero(resource, nextId, row.isEnabled === true);
  return { ...row } as unknown as T;
}

export function updateMock<T extends Record<string, unknown>>(
  resource: string,
  id: number,
  payload: Partial<T>,
): T | undefined {
  const list = STORE[resource] || [];
  const idx = list.findIndex((item) => item.id === id);
  if (idx < 0) return undefined;
  list[idx] = { ...list[idx], ...payload, id };
  exclusiveEnableHero(resource, id, list[idx].isEnabled === true);
  return { ...list[idx] } as unknown as T;
}

function exclusiveEnableHero(resource: string, id: number, enabled: boolean) {
  if (!enabled || (resource !== 'carousels' && resource !== 'carousel')) return;
  for (const key of ['carousels', 'carousel']) {
    const list = STORE[key];
    if (!list) continue;
    for (const item of list) {
      if (item.id !== id) item.isEnabled = false;
    }
  }
}

export function deleteMock(resource: string, id: number): boolean {
  const list = STORE[resource] || [];
  const idx = list.findIndex((item) => item.id === id);
  if (idx < 0) return false;
  list.splice(idx, 1);
  return true;
}

export function getMockWords(bookId: number): WordDto[] {
  return (MOCK_WORDS[bookId] || []).map((w) => ({ ...w }));
}
