import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { alevelPath } from '@qhxh/config';
import type {
  AlevelWrongQuestionDetail,
  AlevelWrongQuestionStats,
  AlevelWrongQuestionSummary,
} from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

export function useAlevelWrongStats() {
  return useQuery({
    queryKey: ['alevel', 'wrong-stats'],
    queryFn: async () => {
      const res = await apiClient.get(alevelPath('wrong-questions', 'stats'));
      return unwrapApiData<AlevelWrongQuestionStats>(res);
    },
  });
}

export function useAlevelWrongQuestions(params: {
  subject?: string;
  status?: string;
  questionId?: string;
}) {
  return useQuery({
    queryKey: ['alevel', 'wrong-questions', params],
    queryFn: async () => {
      const res = await apiClient.get(alevelPath('wrong-questions'), { params });
      return unwrapApiData<{ rows: AlevelWrongQuestionSummary[]; total: number }>(res);
    },
  });
}

export function useAlevelWrongQuestionDetail(wqId?: string) {
  return useQuery({
    queryKey: ['alevel', 'wrong-question', wqId],
    enabled: Boolean(wqId),
    queryFn: async () => {
      const res = await apiClient.get(alevelPath('wrong-questions', String(wqId)));
      return unwrapApiData<AlevelWrongQuestionDetail>(res);
    },
  });
}

export function useStartAlevelWrongReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (wqId: string) => {
      const res = await apiClient.post(alevelPath('wrong-questions', wqId, 'start-review'));
      return unwrapApiData(res);
    },
    onSuccess: (_data, wqId) => {
      qc.invalidateQueries({ queryKey: ['alevel', 'wrong-questions'] });
      qc.invalidateQueries({ queryKey: ['alevel', 'wrong-stats'] });
      qc.invalidateQueries({ queryKey: ['alevel', 'wrong-question', wqId] });
    },
  });
}

export function useMasterAlevelWrongQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ wqId, mastered }: { wqId: string; mastered: boolean }) => {
      const res = await apiClient.post(alevelPath('wrong-questions', wqId, 'master'), { mastered });
      return unwrapApiData(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alevel', 'wrong-questions'] });
      qc.invalidateQueries({ queryKey: ['alevel', 'wrong-stats'] });
    },
  });
}

export function useRetryAlevelWrongQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ wqId, userAnswer }: { wqId: string; userAnswer: unknown }) => {
      const res = await apiClient.post(alevelPath('wrong-questions', wqId, 'retry'), {
        userAnswer,
      });
      return unwrapApiData<{
        correct: boolean;
        message?: string;
        explanation?: string;
        mastered?: boolean;
        remainToMaster?: number;
      }>(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alevel', 'wrong-questions'] });
      qc.invalidateQueries({ queryKey: ['alevel', 'wrong-stats'] });
    },
  });
}
