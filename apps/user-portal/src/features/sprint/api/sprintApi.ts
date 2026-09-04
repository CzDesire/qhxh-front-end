import { apiClient, apiGet, apiPost } from '@qhxh/api';
import type {
  Pagination,
  SprintAnswerDto,
  SprintCreatePayload,
  SprintDownloadDto,
  SprintTaskDto,
  SprintTeacherOptionDto,
  SprintUploadResultDto,
} from '@qhxh/types';

export function fetchMyTeachers() {
  return apiGet<{ rows: SprintTeacherOptionDto[]; total: number }>('/api/v1/me/teachers');
}

export function fetchSprintTasks(params?: {
  status?: string;
  pageNum?: number;
  pageSize?: number;
}) {
  return apiGet<Pagination<SprintTaskDto>>('/api/v1/sprint-tasks', { params });
}

export function fetchSprintTask(id: number) {
  return apiGet<SprintTaskDto>(`/api/v1/sprint-tasks/${id}`);
}

export async function uploadSprintFile(file: File): Promise<SprintUploadResultDto> {
  const form = new FormData();
  form.append('file', file);
  return (await apiClient.post('/api/v1/sprint-tasks/files', form, {
    timeout: 120_000,
  })) as SprintUploadResultDto;
}

export function createSprintTask(payload: SprintCreatePayload) {
  return apiPost<SprintTaskDto>('/api/v1/sprint-tasks', payload);
}

export function cancelSprintTask(id: number) {
  return apiPost<SprintTaskDto>(`/api/v1/sprint-tasks/${id}/cancel`);
}

export function downloadSprintFile(taskId: number, fileId: number) {
  return apiGet<SprintDownloadDto>(`/api/v1/sprint-tasks/${taskId}/files/${fileId}/download`);
}

export type { SprintAnswerDto };
