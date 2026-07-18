import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { GradePayload } from '@qhxh/types';
import {
  fetchCompletedGrading,
  fetchGradingDetail,
  fetchPendingGrading,
  submitGrade,
} from '../api/teacherApi';

export function usePendingGrading(params?: { page?: number; pageSize?: number; search?: string }) {
  return useQuery({
    queryKey: ['teacher', 'grading', 'pending', params],
    queryFn: () => fetchPendingGrading(params),
  });
}

export function useCompletedGrading(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
}) {
  return useQuery({
    queryKey: ['teacher', 'grading', 'completed', params],
    queryFn: () => fetchCompletedGrading(params),
  });
}

export function useGradingDetail(id: number | undefined) {
  return useQuery({
    queryKey: ['teacher', 'grading', 'submissions', id],
    queryFn: () => fetchGradingDetail(id!),
    enabled: Boolean(id),
  });
}

export function useSubmitGrade() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: GradePayload }) =>
      submitGrade(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teacher', 'grading'] });
      qc.invalidateQueries({ queryKey: ['teacher', 'homework'] });
      qc.invalidateQueries({ queryKey: ['teacher', 'dashboard'] });
    },
  });
}
