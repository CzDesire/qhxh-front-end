import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { HomeworkFormPayload } from '@qhxh/types';
import {
  createHomework,
  deleteHomework,
  fetchHomeworkById,
  fetchHomeworkList,
  fetchHomeworkSubmissions,
  updateHomework,
} from '../api/teacherApi';

export function useHomeworkList(params?: {
  page?: number;
  pageSize?: number;
  status?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: ['teacher', 'homework', params],
    queryFn: () => fetchHomeworkList(params),
  });
}

export function useHomeworkDetail(id: number | undefined) {
  return useQuery({
    queryKey: ['teacher', 'homework', id],
    queryFn: () => fetchHomeworkById(id!),
    enabled: Boolean(id),
  });
}

export function useHomeworkSubmissions(homeworkId: number | undefined) {
  return useQuery({
    queryKey: ['teacher', 'homework', homeworkId, 'submissions'],
    queryFn: () => fetchHomeworkSubmissions(homeworkId!),
    enabled: Boolean(homeworkId),
  });
}

export function useHomeworkMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['teacher', 'homework'] });
    qc.invalidateQueries({ queryKey: ['teacher', 'dashboard'] });
  };

  const create = useMutation({
    mutationFn: (payload: HomeworkFormPayload) => createHomework(payload),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<HomeworkFormPayload> }) =>
      updateHomework(id, payload),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: number) => deleteHomework(id),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}
