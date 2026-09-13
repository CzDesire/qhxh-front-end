import { apiClient, apiGet, apiPost } from '@qhxh/api';
import type { ScheduleDto } from '@qhxh/types';

export interface TeachResourceFileDto {
  id: number;
  originalName: string;
  contentType?: string;
  fileSize?: number;
}

export interface TeachResourceDto {
  id: number;
  kind: 'lesson_plan' | 'material';
  title: string;
  content?: string;
  subject?: string;
  slotId?: number;
  slotTitle?: string;
  teacherId: number;
  teacherName?: string;
  status: 'draft' | 'published';
  files: TeachResourceFileDto[];
  studentIds?: number[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ClassroomHomeworkDto {
  id: number;
  title: string;
  content?: string;
  subject?: string;
  dueAt?: string;
  status: string;
  teacherId: number;
  teacherName?: string;
  submission?: {
    id: number;
    status: string;
    content?: string;
    fileUrl?: string;
    gradeScore?: number | null;
    gradeComment?: string | null;
    submittedAt?: string;
    gradedAt?: string;
  } | null;
}

export interface ClassroomUploadResult {
  ossId: string;
  url: string;
  fileName: string;
  contentType?: string;
  fileSize?: number;
}

export interface ClassroomDownloadDto {
  fileName: string;
  fileUrl: string;
}

export function fetchMySchedule() {
  return apiGet<ScheduleDto[]>('/api/v1/me/schedule');
}

export function fetchMyLessonPlans() {
  return apiGet<TeachResourceDto[]>('/api/v1/me/lesson-plans');
}

export function fetchMyClassMaterials() {
  return apiGet<TeachResourceDto[]>('/api/v1/me/class-materials');
}

export function fetchMyTeachResource(id: number) {
  return apiGet<TeachResourceDto>(`/api/v1/me/teach-resources/${id}`);
}

export function downloadTeachResourceFile(resourceId: number, fileId: number) {
  return apiGet<ClassroomDownloadDto>(
    `/api/v1/me/teach-resources/${resourceId}/files/${fileId}/download`,
  );
}

export function fetchMyHomeworks() {
  return apiGet<ClassroomHomeworkDto[]>('/api/v1/me/homeworks');
}

export function fetchMyHomework(id: number) {
  return apiGet<ClassroomHomeworkDto>(`/api/v1/me/homeworks/${id}`);
}

export async function uploadHomeworkFile(file: File): Promise<ClassroomUploadResult> {
  const form = new FormData();
  form.append('file', file);
  return (await apiClient.post('/api/v1/me/homework-files', form, {
    timeout: 120_000,
  })) as ClassroomUploadResult;
}

export function submitHomework(
  id: number,
  payload: { content?: string; fileId?: string; fileUrl?: string },
) {
  return apiPost<ClassroomHomeworkDto>(`/api/v1/me/homeworks/${id}/submit`, payload);
}
