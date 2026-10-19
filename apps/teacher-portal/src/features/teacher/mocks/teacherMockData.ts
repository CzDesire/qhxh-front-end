import type {
  ClassNoteDto,
  CourseLiteDto,
  HomeworkDto,
  HomeworkSubmissionDto,
  PptFileDto,
  ScheduleDto,
  StudentProgressDto,
  TeacherAvailExceptionDto,
  TeacherAvailPreviewDto,
  TeacherAvailRuleDto,
  TeacherDashboardDto,
  TeacherStudentDto,
} from '@qhxh/types';

function hoursFromNow(h: number) {
  return new Date(Date.now() + h * 3600_000).toISOString();
}

function daysFromNow(d: number) {
  return new Date(Date.now() + d * 86400_000).toISOString();
}

/** 固定演示教师 id=9，2 名学员，3 条课表，2 份作业，3 条提交 */
export const MOCK_STUDENTS: TeacherStudentDto[] = [
  {
    id: 101,
    name: '张三',
    subject: 'IELTS',
    lastActiveAt: hoursFromNow(-5),
  },
  {
    id: 102,
    name: '李四',
    subject: 'A-Level',
    lastActiveAt: hoursFromNow(-28),
  },
];

export const MOCK_SCHEDULES: ScheduleDto[] = [
  {
    id: 1,
    title: '雅思口语 1v1',
    startTime: hoursFromNow(0.2),
    endTime: hoursFromNow(1.2),
    teacherId: 9,
    teacherName: '李老师',
    studentId: 101,
    studentName: '张三',
    subject: 'IELTS',
    location: '线上',
    classinUrl: 'https://www.classin.com/demo/room/1',
    status: 'scheduled',
    remark: '本周重点：Part 2 话题卡',
  },
  {
    id: 2,
    title: 'A-Level 数学 1v1',
    startTime: daysFromNow(1),
    endTime: hoursFromNow(24 + 1),
    teacherId: 9,
    teacherName: '李老师',
    studentId: 102,
    studentName: '李四',
    subject: 'A-Level',
    location: '线上',
    classinUrl: 'https://www.classin.com/demo/room/2',
    status: 'scheduled',
  },
  {
    id: 3,
    title: '雅思写作复盘',
    startTime: hoursFromNow(-48),
    endTime: hoursFromNow(-47),
    teacherId: 9,
    teacherName: '李老师',
    studentId: 101,
    studentName: '张三',
    subject: 'IELTS',
    location: '线下 · 前海中心',
    status: 'completed',
    remark: '已完成 Task 2 结构讲解',
  },
];

export let MOCK_AVAIL_RULES: TeacherAvailRuleDto[] = [];

export let MOCK_AVAIL_EXCEPTIONS: TeacherAvailExceptionDto[] = [];
let exceptionSeq = 1;

export function replaceMockAvailRules(rules: TeacherAvailRuleDto[]): TeacherAvailRuleDto[] {
  MOCK_AVAIL_RULES = rules.map((r, i) => ({
    ...r,
    id: i + 1,
    timezone: 'Asia/Shanghai',
    status: 'active',
  }));
  return MOCK_AVAIL_RULES;
}

export function addMockAvailException(
  payload: Omit<TeacherAvailExceptionDto, 'id'>,
): TeacherAvailExceptionDto {
  const row: TeacherAvailExceptionDto = { ...payload, id: exceptionSeq++ };
  MOCK_AVAIL_EXCEPTIONS = [...MOCK_AVAIL_EXCEPTIONS, row];
  return row;
}

export function deleteMockAvailException(id: number) {
  MOCK_AVAIL_EXCEPTIONS = MOCK_AVAIL_EXCEPTIONS.filter((e) => e.id !== id);
}

export function buildMockAvailPreview(from?: string, to?: string): TeacherAvailPreviewDto {
  return {
    teacherId: 9,
    timezone: 'Asia/Shanghai',
    rules: MOCK_AVAIL_RULES,
    exceptions: MOCK_AVAIL_EXCEPTIONS.filter((e) => {
      if (from && e.date < from) return false;
      if (to && e.date > to) return false;
      return true;
    }),
    freeWindows: [],
    booked: MOCK_SCHEDULES,
  };
}

let homeworkSeq = 3;
const submissionSeq = 4;
let noteSeq = 3;

export let MOCK_HOMEWORK: HomeworkDto[] = [
  {
    id: 1,
    title: '雅思写作 Task 2',
    description: '完成剑18 Test1 Task2，字数不少于 250。',
    subject: 'IELTS',
    courseId: 12,
    courseName: '雅思写作冲刺',
    attachmentUrls: [],
    dueAt: daysFromNow(5),
    status: 'published',
    assignedStudentIds: [101, 102],
    assignedStudentCount: 2,
    submissionCount: 2,
    gradedCount: 1,
    createdAt: daysFromNow(-3),
  },
  {
    id: 2,
    title: 'A-Level 微积分周练',
    description: '完成 P1 微积分练习卷 1–8 题。',
    subject: 'A-Level',
    courseId: 15,
    courseName: 'A-Level 数学',
    attachmentUrls: [],
    dueAt: daysFromNow(7),
    status: 'published',
    assignedStudentIds: [102],
    assignedStudentCount: 1,
    submissionCount: 1,
    gradedCount: 0,
    createdAt: daysFromNow(-1),
  },
];

export let MOCK_SUBMISSIONS: HomeworkSubmissionDto[] = [
  {
    id: 1,
    homeworkId: 1,
    homeworkTitle: '雅思写作 Task 2',
    subject: 'IELTS',
    studentId: 101,
    studentName: '张三',
    submittedAt: hoursFromNow(-20),
    dueAt: daysFromNow(5),
    status: 'submitted',
    content:
      'Some people believe that universities should focus more on practical skills rather than pure academic knowledge. Discuss both views and give your own opinion.\n\nIn my view, a balance between theory and practice is essential...',
    attachmentUrls: [],
    score: null,
    comment: null,
    isLate: false,
    homeworkDescription: '完成剑18 Test1 Task2，字数不少于 250。',
  },
  {
    id: 2,
    homeworkId: 1,
    homeworkTitle: '雅思写作 Task 2',
    subject: 'IELTS',
    studentId: 102,
    studentName: '李四',
    submittedAt: hoursFromNow(-30),
    dueAt: daysFromNow(5),
    status: 'graded',
    content: 'Universities play a crucial role in preparing students for future careers...',
    attachmentUrls: [],
    score: 78,
    maxScore: 100,
    comment: '论点清晰，衔接可加强，注意段落主题句。',
    isLate: false,
    homeworkDescription: '完成剑18 Test1 Task2，字数不少于 250。',
  },
  {
    id: 3,
    homeworkId: 2,
    homeworkTitle: 'A-Level 微积分周练',
    subject: 'A-Level',
    studentId: 102,
    studentName: '李四',
    submittedAt: hoursFromNow(-6),
    dueAt: daysFromNow(7),
    status: 'submitted',
    content: '1) dy/dx = 3x^2 - 4\n2) ∫(2x+1)dx = x^2 + x + C\n...',
    attachmentUrls: [],
    score: null,
    comment: null,
    isLate: false,
    homeworkDescription: '完成 P1 微积分练习卷 1–8 题。',
  },
];

export const MOCK_PROGRESS: StudentProgressDto[] = [
  {
    studentId: 101,
    studentName: '张三',
    practiceCount: 42,
    accuracy: 0.88,
    lastActiveAt: hoursFromNow(-5),
    status: 'excellent',
  },
  {
    studentId: 102,
    studentName: '李四',
    practiceCount: 18,
    accuracy: 0.55,
    lastActiveAt: hoursFromNow(-28),
    status: 'needs_attention',
  },
];

export const MOCK_COURSES: CourseLiteDto[] = [
  {
    id: 12,
    title: '雅思写作冲刺',
    subject: 'IELTS',
    studentCount: 2,
  },
  {
    id: 15,
    title: 'A-Level 数学',
    subject: 'A-Level',
    studentCount: 1,
  },
];

export const MOCK_PPTS: Record<number, PptFileDto[]> = {
  12: [
    {
      id: 1,
      fileName: '写作结构与论点展开.pdf',
      fileUrl: 'https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf',
      totalPages: 14,
    },
  ],
  15: [
    {
      id: 2,
      fileName: '微积分导论.pdf',
      fileUrl: 'https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf',
      totalPages: 10,
    },
  ],
};

export let MOCK_NOTES: ClassNoteDto[] = [
  {
    id: 1,
    courseId: 12,
    courseName: '雅思写作冲刺',
    title: 'Task 2 结构模板',
    content: '开头改写题干 → 明确立场 → 分论点两段 → 结论重申。',
    wordCount: 28,
    createdAt: daysFromNow(-2),
    updatedAt: daysFromNow(-1),
  },
  {
    id: 2,
    courseId: 15,
    courseName: 'A-Level 数学',
    title: '链式法则笔记',
    content: '复合函数求导：dy/dx = dy/du · du/dx。课堂例题 3、5。',
    wordCount: 32,
    createdAt: daysFromNow(-4),
    updatedAt: daysFromNow(-4),
  },
];

export function buildMockDashboard(): TeacherDashboardDto {
  const now = Date.now();
  const weekStart = now - 3 * 86400_000;
  const weekEnd = now + 4 * 86400_000;
  const weeklyLessons = MOCK_SCHEDULES.filter((s) => {
    const t = new Date(s.startTime).getTime();
    return t >= weekStart && t <= weekEnd;
  }).length;

  const pending = MOCK_SUBMISSIONS.filter((s) => s.status === 'submitted' || s.status === 'late');

  const sevenDaysAgo = now - 7 * 86400_000;
  const sevenDaysLater = now + 7 * 86400_000;
  const nearSchedules = MOCK_SCHEDULES.filter((s) => {
    const t = new Date(s.startTime).getTime();
    return t >= sevenDaysAgo && t <= sevenDaysLater;
  }).sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  return {
    weeklyLessons,
    pendingGrading: pending.length,
    activeHomework: MOCK_HOMEWORK.filter((h) => h.status === 'published').length,
    activeStudents: MOCK_STUDENTS.length,
    // 近 7 日课表（含今日）；字段名沿用 PRD todaySchedules
    todaySchedules: nearSchedules,
    recentSubmissions: pending.map((s) => ({
      submissionId: s.id,
      studentName: s.studentName,
      homeworkTitle: s.homeworkTitle || '',
      submittedAt: s.submittedAt || '',
    })),
  };
}

export function createMockHomework(payload: {
  title: string;
  description: string;
  subject?: string;
  hwType?: 'general' | 'ielts_set';
  setId?: number | null;
  courseId?: number;
  attachmentUrls?: string[];
  dueAt: string;
  assignedStudentIds: number[];
  status: 'draft' | 'published';
}): HomeworkDto {
  const id = homeworkSeq++;
  const course = MOCK_COURSES.find((c) => c.id === payload.courseId);
  const item: HomeworkDto = {
    id,
    title: payload.title,
    description: payload.description,
    subject: payload.subject,
    hwType: payload.hwType ?? 'general',
    setId: payload.setId ?? null,
    courseId: payload.courseId,
    courseName: course?.title,
    attachmentUrls: payload.attachmentUrls || [],
    dueAt: payload.dueAt,
    status: payload.status,
    assignedStudentIds: payload.assignedStudentIds,
    assignedStudentCount: payload.assignedStudentIds.length,
    submissionCount: 0,
    gradedCount: 0,
    createdAt: new Date().toISOString(),
  };
  MOCK_HOMEWORK = [item, ...MOCK_HOMEWORK];
  return item;
}

export function updateMockHomework(
  id: number,
  payload: Partial<HomeworkDto>,
): HomeworkDto | undefined {
  const idx = MOCK_HOMEWORK.findIndex((h) => h.id === id);
  if (idx < 0) return undefined;
  const next = {
    ...MOCK_HOMEWORK[idx],
    ...payload,
    id,
    assignedStudentCount:
      payload.assignedStudentIds?.length ?? MOCK_HOMEWORK[idx].assignedStudentCount,
    updatedAt: new Date().toISOString(),
  };
  MOCK_HOMEWORK = [...MOCK_HOMEWORK.slice(0, idx), next, ...MOCK_HOMEWORK.slice(idx + 1)];
  return next;
}

export function deleteMockHomework(id: number) {
  MOCK_HOMEWORK = MOCK_HOMEWORK.filter((h) => h.id !== id);
  MOCK_SUBMISSIONS = MOCK_SUBMISSIONS.filter((s) => s.homeworkId !== id);
}

export function gradeMockSubmission(
  id: number,
  payload: { score: number; maxScore?: number; comment: string; status: 'draft' | 'graded' },
) {
  const idx = MOCK_SUBMISSIONS.findIndex((s) => s.id === id);
  if (idx < 0) return undefined;
  const prev = MOCK_SUBMISSIONS[idx];
  const next: HomeworkSubmissionDto = {
    ...prev,
    score: payload.score,
    maxScore: payload.maxScore ?? 100,
    comment: payload.comment,
    status: payload.status === 'graded' ? 'graded' : prev.status,
  };
  MOCK_SUBMISSIONS = [...MOCK_SUBMISSIONS.slice(0, idx), next, ...MOCK_SUBMISSIONS.slice(idx + 1)];

  if (payload.status === 'graded') {
    const hw = MOCK_HOMEWORK.find((h) => h.id === prev.homeworkId);
    if (hw) {
      const gradedCount = MOCK_SUBMISSIONS.filter(
        (s) => s.homeworkId === hw.id && s.status === 'graded',
      ).length;
      updateMockHomework(hw.id, { gradedCount });
    }
  }
  return next;
}

export function saveMockNote(payload: {
  id?: number;
  courseId: number;
  title: string;
  content: string;
}): ClassNoteDto {
  const course = MOCK_COURSES.find((c) => c.id === payload.courseId);
  const now = new Date().toISOString();
  if (payload.id) {
    const idx = MOCK_NOTES.findIndex((n) => n.id === payload.id);
    if (idx >= 0) {
      const next: ClassNoteDto = {
        ...MOCK_NOTES[idx],
        title: payload.title,
        content: payload.content,
        courseId: payload.courseId,
        courseName: course?.title,
        wordCount: payload.content.length,
        updatedAt: now,
      };
      MOCK_NOTES = [...MOCK_NOTES.slice(0, idx), next, ...MOCK_NOTES.slice(idx + 1)];
      return next;
    }
  }
  const created: ClassNoteDto = {
    id: noteSeq++,
    courseId: payload.courseId,
    courseName: course?.title,
    title: payload.title,
    content: payload.content,
    wordCount: payload.content.length,
    createdAt: now,
    updatedAt: now,
  };
  MOCK_NOTES = [created, ...MOCK_NOTES];
  return created;
}

export function deleteMockNote(id: number) {
  MOCK_NOTES = MOCK_NOTES.filter((n) => n.id !== id);
}

// silence unused in case of future create submission
void submissionSeq;
