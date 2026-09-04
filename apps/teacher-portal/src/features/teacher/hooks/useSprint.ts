import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SprintAnswerPayload } from '@qhxh/types';
import {
  answerSprintTask,
  claimSprintTask,
  downloadSprintFile,
  fetchSprintTask,
  fetchSprintTasks,
  uploadSprintFile,
} from '../api/teacherApi';

export function useSprintList(params?: { status?: string; pageNum?: number; pageSize?: number }) {
  return useQuery({
    queryKey: ['teacher', 'sprint', params],
    queryFn: () => fetchSprintTasks(params),
  });
}

export function useSprintDetail(id: number | undefined) {
  return useQuery({
    queryKey: ['teacher', 'sprint', id],
    queryFn: () => fetchSprintTask(id!),
    enabled: Boolean(id),
  });
}

export function useSprintMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['teacher', 'sprint'] });
    qc.invalidateQueries({ queryKey: ['teacher', 'dashboard'] });
  };

  const claim = useMutation({
    mutationFn: (id: number) => claimSprintTask(id),
    onSuccess: invalidate,
  });

  const answer = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: SprintAnswerPayload }) =>
      answerSprintTask(id, payload),
    onSuccess: invalidate,
  });

  return { claim, answer, uploadSprintFile, downloadSprintFile };
}
