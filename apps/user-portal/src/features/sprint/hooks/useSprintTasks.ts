import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SprintCreatePayload } from '@qhxh/types';
import {
  cancelSprintTask,
  createSprintTask,
  downloadSprintFile,
  fetchMyTeachers,
  fetchSprintTask,
  fetchSprintTasks,
  uploadSprintFile,
} from '../api/sprintApi';

export function useMyTeachers() {
  return useQuery({
    queryKey: ['sprint-teachers'],
    queryFn: fetchMyTeachers,
  });
}

export function useSprintTasks(params?: { status?: string; pageNum?: number; pageSize?: number }) {
  return useQuery({
    queryKey: ['sprint-tasks', params],
    queryFn: () => fetchSprintTasks(params),
  });
}

export function useSprintTask(id: number | undefined) {
  return useQuery({
    queryKey: ['sprint-tasks', id],
    queryFn: () => fetchSprintTask(id!),
    enabled: Boolean(id),
  });
}

export function useSprintMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['sprint-tasks'] });
  };

  const create = useMutation({
    mutationFn: (payload: SprintCreatePayload) => createSprintTask(payload),
    onSuccess: invalidate,
  });

  const cancel = useMutation({
    mutationFn: (id: number) => cancelSprintTask(id),
    onSuccess: invalidate,
  });

  return { create, cancel, uploadSprintFile, downloadSprintFile };
}
