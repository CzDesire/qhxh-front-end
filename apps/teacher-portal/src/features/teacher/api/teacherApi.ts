import { apiDelete, apiGet, apiPost, apiPut } from '@qhxh/api';
import type {
  ClassNoteDto,
  CourseLiteDto,
  GradePayload,
  GradingDetailDto,
  HomeworkDto,
  HomeworkFormPayload,
  HomeworkSubmissionDto,
  PptFileDto,
  RowsResult,
  ScheduleDto,
  StudentProgressDto,
  TeacherDashboardDto,
  TeacherStudentDto,
} from '@qhxh/types';
import {
  MOCK_COURSES,
  MOCK_HOMEWORK,
  MOCK_NOTES,
  MOCK_PPTS,
  MOCK_PROGRESS,
  MOCK_SCHEDULES,
  MOCK_STUDENTS,
  MOCK_SUBMISSIONS,
  buildMockDashboard,
  createMockHomework,
  deleteMockHomework,
  deleteMockNote,
  gradeMockSubmission,
  saveMockNote,
  updateMockHomework,
} from '../mocks/teacherMockData';
import { deriveHomeworkStatus } from '../utils/format';

/** 开发默认走 mock；联调时设置 VITE_TEACHER_MOCK=false */
function useMock() {
  return import.meta.env.VITE_TEACHER_MOCK !== 'false';
}

async function withFallback<T>(apiFn: () => Promise<T>, mockFn: () => T | Promise<T>): Promise<T> {
  if (useMock()) return mockFn();
  try {
    return await apiFn();
  } catch (err) {
    if (import.meta.env.DEV) {
      console.warn('[teacherApi] fallback to mock', err);
      return mockFn();
    }
    throw err;
  }
}

function asRows<T>(rows: T[]): RowsResult<T> {
  return { rows, total: rows.length };
}

// ── Dashboard ──────────────────────────────────────────────

export function fetchDashboard() {
  return withFallback(
    () => apiGet<TeacherDashboardDto>('/api/v1/teacher/dashboard'),
    () => buildMockDashboard(),
  );
}

// ── Schedule ───────────────────────────────────────────────

export function fetchSchedules(params?: { from?: string; to?: string; status?: string }) {
  return withFallback(
    () =>
      apiGet<RowsResult<ScheduleDto>>('/api/v1/teacher/schedule', { params }).then(
        (r) => r ?? asRows([]),
      ),
    () => {
      let rows = [...MOCK_SCHEDULES];
      if (params?.from) {
        const from = new Date(params.from).getTime();
        rows = rows.filter((s) => new Date(s.startTime).getTime() >= from);
      }
      if (params?.to) {
        const to = new Date(params.to).getTime();
        rows = rows.filter((s) => new Date(s.startTime).getTime() <= to);
      }
      if (params?.status) {
        rows = rows.filter((s) => s.status === params.status);
      }
      return asRows(rows);
    },
  );
}

export function fetchScheduleById(id: number) {
  return withFallback(
    () => apiGet<ScheduleDto>(`/api/v1/teacher/schedule/${id}`),
    () => {
      const item = MOCK_SCHEDULES.find((s) => s.id === id);
      if (!item) throw new Error('课次不存在');
      return item;
    },
  );
}

// ── Students / Progress ────────────────────────────────────

export function fetchStudents() {
  return withFallback(
    () =>
      apiGet<RowsResult<TeacherStudentDto> | TeacherStudentDto[]>(
        '/api/v1/teacher/students',
      ).then((r) => {
        if (Array.isArray(r)) return r;
        return r?.rows ?? [];
      }),
    () => MOCK_STUDENTS,
  );
}

export function fetchStudentProgress(timeRange: string = '30d') {
  return withFallback(
    () =>
      apiGet<RowsResult<StudentProgressDto> | StudentProgressDto[]>(
        '/api/v1/teacher/students/progress',
        { params: { timeRange } },
      ).then((r) => {
        if (Array.isArray(r)) return r;
        return r?.rows ?? [];
      }),
    () => MOCK_PROGRESS,
  );
}

// ── Homework ───────────────────────────────────────────────

export function fetchHomeworkList(params?: {
  page?: number;
  pageSize?: number;
  status?: string;
  search?: string;
}) {
  return withFallback(
    () =>
      apiGet<RowsResult<HomeworkDto>>('/api/v1/teacher/homework', { params }).then(
        (r) => r ?? asRows([]),
      ),
    () => {
      let rows = MOCK_HOMEWORK.map((h) => ({
        ...h,
        status: deriveHomeworkStatus(h.status, h.dueAt),
      }));
      if (params?.status && params.status !== 'all') {
        rows = rows.filter((h) => h.status === params.status);
      }
      if (params?.search) {
        const q = params.search.toLowerCase();
        rows = rows.filter(
          (h) =>
            h.title.toLowerCase().includes(q) ||
            (h.subject || '').toLowerCase().includes(q),
        );
      }
      return asRows(rows);
    },
  );
}

export function fetchHomeworkById(id: number) {
  return withFallback(
    () => apiGet<HomeworkDto>(`/api/v1/teacher/homework/${id}`),
    () => {
      const item = MOCK_HOMEWORK.find((h) => h.id === id);
      if (!item) throw new Error('作业不存在');
      return { ...item, status: deriveHomeworkStatus(item.status, item.dueAt) };
    },
  );
}

export function createHomework(payload: HomeworkFormPayload) {
  return withFallback(
    () => apiPost<HomeworkDto>('/api/v1/teacher/homework', payload),
    () => createMockHomework(payload),
  );
}

export function updateHomework(id: number, payload: Partial<HomeworkFormPayload>) {
  return withFallback(
    () => apiPut<HomeworkDto>(`/api/v1/teacher/homework/${id}`, payload),
    () => {
      const item = updateMockHomework(id, payload as Partial<HomeworkDto>);
      if (!item) throw new Error('作业不存在');
      return item;
    },
  );
}

export function deleteHomework(id: number) {
  return withFallback(
    () => apiDelete<void>(`/api/v1/teacher/homework/${id}`),
    () => {
      deleteMockHomework(id);
    },
  );
}

export function fetchHomeworkSubmissions(homeworkId: number) {
  return withFallback(
    () =>
      apiGet<RowsResult<HomeworkSubmissionDto> | HomeworkSubmissionDto[]>(
        `/api/v1/teacher/homework/${homeworkId}/submissions`,
      ).then((r) => {
        if (Array.isArray(r)) return r;
        return r?.rows ?? [];
      }),
    () => {
      const hw = MOCK_HOMEWORK.find((h) => h.id === homeworkId);
      if (!hw) return [];
      const existing = MOCK_SUBMISSIONS.filter((s) => s.homeworkId === homeworkId);
      const byStudent = new Map(existing.map((s) => [s.studentId, s]));
      return hw.assignedStudentIds.map((sid) => {
        const found = byStudent.get(sid);
        if (found) return found;
        const student = MOCK_STUDENTS.find((st) => st.id === sid);
        return {
          id: -sid,
          homeworkId,
          homeworkTitle: hw.title,
          studentId: sid,
          studentName: student?.name || `学员 ${sid}`,
          status: 'not_submitted' as const,
          dueAt: hw.dueAt,
        };
      });
    },
  );
}

// ── Grading ────────────────────────────────────────────────

export function fetchPendingGrading(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
}) {
  return withFallback(
    () =>
      apiGet<RowsResult<HomeworkSubmissionDto>>('/api/v1/teacher/grading/pending', {
        params,
      }).then((r) => r ?? asRows([])),
    () => {
      let rows = MOCK_SUBMISSIONS.filter(
        (s) => s.status === 'submitted' || s.status === 'late',
      );
      if (params?.search) {
        const q = params.search.toLowerCase();
        rows = rows.filter(
          (s) =>
            s.studentName.toLowerCase().includes(q) ||
            (s.homeworkTitle || '').toLowerCase().includes(q),
        );
      }
      return asRows(rows);
    },
  );
}

export function fetchCompletedGrading(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
}) {
  return withFallback(
    () =>
      apiGet<RowsResult<HomeworkSubmissionDto>>('/api/v1/teacher/grading/completed', {
        params,
      }).then((r) => r ?? asRows([])),
    () => {
      let rows = MOCK_SUBMISSIONS.filter((s) => s.status === 'graded');
      if (params?.search) {
        const q = params.search.toLowerCase();
        rows = rows.filter(
          (s) =>
            s.studentName.toLowerCase().includes(q) ||
            (s.homeworkTitle || '').toLowerCase().includes(q),
        );
      }
      return asRows(rows);
    },
  );
}

export function fetchGradingDetail(id: number) {
  return withFallback(
    () => apiGet<GradingDetailDto>(`/api/v1/teacher/grading/submissions/${id}`),
    () => {
      const item = MOCK_SUBMISSIONS.find((s) => s.id === id);
      if (!item) throw new Error('提交不存在');
      const pending = MOCK_SUBMISSIONS.filter(
        (s) => s.status === 'submitted' || s.status === 'late' || s.status === 'graded',
      );
      const idx = pending.findIndex((s) => s.id === id);
      return {
        ...item,
        siblings: {
          prevId: idx > 0 ? pending[idx - 1].id : null,
          nextId: idx >= 0 && idx < pending.length - 1 ? pending[idx + 1].id : null,
        },
      };
    },
  );
}

export function submitGrade(id: number, payload: GradePayload) {
  return withFallback(
    () => apiPost<HomeworkSubmissionDto>(`/api/v1/teacher/grading/submissions/${id}/grade`, payload),
    () => {
      const item = gradeMockSubmission(id, payload);
      if (!item) throw new Error('提交不存在');
      return item;
    },
  );
}

// ── Courses / PPT / Notes ──────────────────────────────────

export function fetchCourses() {
  return withFallback(
    () =>
      apiGet<RowsResult<CourseLiteDto> | CourseLiteDto[]>('/api/v1/teacher/courses').then(
        (r) => {
          if (Array.isArray(r)) return r;
          return r?.rows ?? [];
        },
      ),
    () => MOCK_COURSES,
  );
}

export function fetchCoursePpt(courseId: number) {
  return withFallback(
    () =>
      apiGet<RowsResult<PptFileDto> | PptFileDto[]>(
        `/api/v1/teacher/courses/${courseId}/ppt`,
      ).then((r) => {
        if (Array.isArray(r)) return r;
        return r?.rows ?? [];
      }),
    () => MOCK_PPTS[courseId] || [],
  );
}

export function fetchCourseNotes(courseId: number) {
  return withFallback(
    () =>
      apiGet<RowsResult<ClassNoteDto> | ClassNoteDto[]>(
        `/api/v1/teacher/courses/${courseId}/notes`,
      ).then((r) => {
        if (Array.isArray(r)) return r;
        return r?.rows ?? [];
      }),
    () => MOCK_NOTES.filter((n) => n.courseId === courseId),
  );
}

export function fetchAllNotes() {
  return withFallback(
    async () => {
      const courses = await fetchCourses();
      const lists = await Promise.all(courses.map((c) => fetchCourseNotes(c.id)));
      return lists.flat().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    () => [...MOCK_NOTES].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  );
}

export function fetchNoteById(id: number) {
  return withFallback(
    () => apiGet<ClassNoteDto>(`/api/v1/teacher/notes/${id}`),
    () => {
      const item = MOCK_NOTES.find((n) => n.id === id);
      if (!item) throw new Error('笔记不存在');
      return item;
    },
  );
}

export function saveNote(payload: {
  id?: number;
  courseId: number;
  title: string;
  content: string;
}) {
  return withFallback(
    () => apiPost<ClassNoteDto>('/api/v1/teacher/notes', payload),
    () => saveMockNote(payload),
  );
}

export function removeNote(id: number) {
  return withFallback(
    () => apiDelete<void>(`/api/v1/teacher/notes/${id}`),
    () => {
      deleteMockNote(id);
    },
  );
}
