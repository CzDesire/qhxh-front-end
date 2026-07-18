import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import type { WrongQuestionDetail, WrongQuestionStats, WrongQuestionSummary } from '@qhxh/types';
import { unwrapApiData } from '../utils/apiResult';

export function useWrongQuestionStats() {
  return useQuery({
    queryKey: ['ielts', 'wrong-stats'],
    queryFn: async () => {
      const res = await apiClient.get('/wrong-questions/stats');
      return unwrapApiData<WrongQuestionStats>(res);
    },
  });
}

export function useWrongQuestions(params: {
  subject?: string;
  status?: string;
  sort?: string;
}) {
  return useQuery({
    queryKey: ['ielts', 'wrong-questions', params],
    queryFn: async () => {
      const res = await apiClient.get('/wrong-questions', { params });
      return unwrapApiData<{ rows: WrongQuestionSummary[]; total: number }>(res);
    },
  });
}

export function useWrongQuestionDetail(wqId?: string) {
  return useQuery({
    queryKey: ['ielts', 'wrong-question', wqId],
    enabled: Boolean(wqId),
    queryFn: async () => {
      const res = await apiClient.get(`/wrong-questions/${wqId}`);
      return unwrapApiData<WrongQuestionDetail>(res);
    },
  });
}

export function useMasterWrongQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ wqId, mastered }: { wqId: string; mastered: boolean }) => {
      const res = await apiClient.post(`/wrong-questions/${wqId}/master`, { mastered });
      return unwrapApiData(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ielts', 'wrong-questions'] });
      qc.invalidateQueries({ queryKey: ['ielts', 'wrong-stats'] });
    },
  });
}

export function useRetryWrongQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ wqId, answer }: { wqId: string; answer: unknown }) => {
      const res = await apiClient.post(`/wrong-questions/${wqId}/retry`, { answer });
      return unwrapApiData<{ correct: boolean; explanation?: string }>(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ielts', 'wrong-questions'] });
      qc.invalidateQueries({ queryKey: ['ielts', 'wrong-stats'] });
    },
  });
}
