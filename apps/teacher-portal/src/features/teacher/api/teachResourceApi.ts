import { apiClient, apiDelete, apiGet, apiPost, apiPut } from '@qhxh/api';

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
  status: 'draft' | 'published';
  teacherId: number;
  teacherName?: string;
  studentIds: number[];
  files: TeachResourceFileDto[];
  createdAt?: string;
  updatedAt?: string;
}

export interface TeachResourcePayload {
  kind: 'lesson_plan' | 'material';
  title: string;
  content?: string;
  subject?: string;
  slotId?: number;
  status: 'draft' | 'published';
  studentIds: number[];
  fileIds: string[];
}

const BASE = '/api/v1/teacher/teach-resources';

export function fetchTeachResources(kind: 'lesson_plan' | 'material') {
  return apiGet<TeachResourceDto[]>(BASE, { params: { kind } });
}

export function fetchTeachResource(id: number) {
  return apiGet<TeachResourceDto>(`${BASE}/${id}`);
}

export function createTeachResource(payload: TeachResourcePayload) {
  return apiPost<TeachResourceDto>(BASE, payload);
}

export function updateTeachResource(id: number, payload: Partial<TeachResourcePayload>) {
  return apiPut<TeachResourceDto>(`${BASE}/${id}`, payload);
}

export function deleteTeachResource(id: number) {
  return apiDelete<void>(`${BASE}/${id}`);
}

export async function uploadTeachFile(file: File) {
  const form = new FormData();
  form.append('file', file);
  return (await apiClient.post(`${BASE}/files`, form, { timeout: 120_000 })) as {
    ossId: string;
    fileName: string;
  };
}
