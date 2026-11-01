import { apiClient } from '../../../lib/api';
import type {
  ScheduleDto,
  StudentAdminDto,
  StudentCreatePayload,
  TeacherAdminDto,
  TeacherApplicationApproveResult,
  TeacherApplicationDto,
  TeacherApplicationUpdatePayload,
  TeacherAvailPreviewDto,
  TeacherCreatePayload,
  TeacherStudentBindingDto,
} from '@qhxh/types';
import { adminPath } from '../../content/hooks/useContentCrud';

type PageResult<T> = { rows: T[]; total: number; pageNum?: number; pageSize?: number };

function unwrapPage<T>(payload: unknown): PageResult<T> {
  if (payload && typeof payload === 'object') {
    const p = payload as PageResult<T> & { data?: T[] };
    if (Array.isArray(p.rows)) {
      return {
        rows: p.rows,
        total: p.total ?? p.rows.length,
        pageNum: p.pageNum,
        pageSize: p.pageSize,
      };
    }
    if (Array.isArray(p.data)) {
      return { rows: p.data, total: p.data.length };
    }
  }
  if (Array.isArray(payload)) {
    return { rows: payload as T[], total: payload.length };
  }
  return { rows: [], total: 0 };
}

export async function fetchTeachers(params?: {
  q?: string;
  status?: string;
  showOnHome?: boolean;
  pageNum?: number;
  pageSize?: number;
}) {
  const res = await apiClient.get(adminPath('teachers'), { params: { pageSize: 100, ...params } });
  return unwrapPage<TeacherAdminDto>(res);
}

export async function fetchTeacher(userId: number) {
  return (await apiClient.get(adminPath('teachers', userId))) as TeacherAdminDto;
}

export async function fetchTeacherAvailability(
  teacherId: number,
  params?: { from?: string; to?: string },
) {
  return (await apiClient.get(adminPath('teachers', teacherId, 'availability'), {
    params,
  })) as TeacherAvailPreviewDto;
}

export async function fetchSchedules(params?: {
  from?: string;
  to?: string;
  teacherId?: number;
  studentId?: number;
  status?: string;
  pageNum?: number;
  pageSize?: number;
}) {
  const res = await apiClient.get(adminPath('schedules'), {
    params: { pageNum: 1, pageSize: 200, ...params },
  });
  return unwrapPage<ScheduleDto>(res);
}

export async function createSchedule(
  payload: Partial<ScheduleDto> & {
    studentIds?: number[];
    force?: boolean;
    forceReason?: string;
    hoursCost?: number;
  },
) {
  return (await apiClient.post(adminPath('schedules'), payload)) as ScheduleDto;
}

export async function createTeacher(payload: TeacherCreatePayload) {
  return (await apiClient.post(adminPath('teachers'), payload)) as TeacherAdminDto;
}

export async function updateTeacher(userId: number, payload: Partial<TeacherAdminDto>) {
  return (await apiClient.put(adminPath('teachers', userId), payload)) as TeacherAdminDto;
}

export async function updateTeacherStatus(userId: number, status: 'active' | 'inactive') {
  return apiClient.put(adminPath('teachers', userId, 'status'), { status });
}

export async function resetTeacherPassword(userId: number, password: string) {
  return apiClient.put(adminPath('teachers', userId, 'password'), { password });
}

export async function createTeacherFromUser(
  userId: number,
  payload?: Partial<TeacherCreatePayload>,
) {
  return (await apiClient.post(
    adminPath('teachers', 'from-user', userId),
    payload || {},
  )) as TeacherAdminDto;
}

export async function fetchStudents(params?: {
  q?: string;
  status?: string;
  targetExam?: string;
  pageNum?: number;
  pageSize?: number;
}) {
  const res = await apiClient.get(adminPath('students'), { params: { pageSize: 100, ...params } });
  return unwrapPage<StudentAdminDto>(res);
}

export async function fetchStudent(userId: number) {
  return (await apiClient.get(adminPath('students', userId))) as StudentAdminDto;
}

export async function createStudent(payload: StudentCreatePayload) {
  return (await apiClient.post(adminPath('students'), payload)) as StudentAdminDto;
}

export async function updateStudent(userId: number, payload: Partial<StudentAdminDto>) {
  return (await apiClient.put(adminPath('students', userId), payload)) as StudentAdminDto;
}

export async function updateStudentStatus(userId: number, status: string) {
  return apiClient.put(adminPath('students', userId, 'status'), { status });
}

export async function resetStudentPassword(userId: number, password: string) {
  return apiClient.put(adminPath('students', userId, 'password'), { password });
}

export async function createStudentFromUser(
  userId: number,
  payload?: Partial<StudentCreatePayload>,
) {
  return (await apiClient.post(
    adminPath('students', 'from-user', userId),
    payload || {},
  )) as StudentAdminDto;
}

export async function fetchBindings(params?: {
  teacherId?: number;
  studentId?: number;
  status?: string;
  pageNum?: number;
  pageSize?: number;
}) {
  const res = await apiClient.get(adminPath('teacher-students'), {
    params: { pageSize: 100, ...params },
  });
  return unwrapPage<TeacherStudentBindingDto>(res);
}

export async function createBinding(payload: {
  teacherId: number;
  studentId: number;
  relationType?: string;
  subjects?: string[] | string;
  remark?: string;
}) {
  return (await apiClient.post(adminPath('teacher-students'), payload)) as TeacherStudentBindingDto;
}

export async function updateBinding(id: number, payload: Partial<TeacherStudentBindingDto>) {
  return (await apiClient.put(
    adminPath('teacher-students', id),
    payload,
  )) as TeacherStudentBindingDto;
}

export async function updateBindingStatus(id: number, status: 'active' | 'paused' | 'ended') {
  return (await apiClient.put(adminPath('teacher-students', id, 'status'), {
    status,
  })) as TeacherStudentBindingDto;
}

export async function fetchTeacherApplications(params?: {
  status?: string;
  keyword?: string;
  pageNum?: number;
  pageSize?: number;
}) {
  const res = await apiClient.get(adminPath('teacher-applications'), {
    params: { pageNum: 1, pageSize: 10, ...params },
  });
  return unwrapPage<TeacherApplicationDto>(res);
}

export async function fetchTeacherApplication(id: number) {
  return (await apiClient.get(adminPath('teacher-applications', id))) as TeacherApplicationDto;
}

export async function updateTeacherApplication(
  id: number,
  payload: TeacherApplicationUpdatePayload,
) {
  return (await apiClient.put(
    adminPath('teacher-applications', id),
    payload,
  )) as TeacherApplicationDto;
}

export async function approveTeacherApplication(id: number) {
  return (await apiClient.post(
    adminPath('teacher-applications', id, 'approve'),
    {},
  )) as TeacherApplicationApproveResult;
}

export async function rejectTeacherApplication(id: number, reason: string) {
  return apiClient.post(adminPath('teacher-applications', id, 'reject'), { reason });
}
