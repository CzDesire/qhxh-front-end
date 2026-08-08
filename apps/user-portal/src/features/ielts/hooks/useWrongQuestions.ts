import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ieltsPath } from '@qhxh/config';
import type { WrongQuestionDetail, WrongQuestionStats, WrongQuestionSummary } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

export function useWrongQuestionStats() {
  return useQuery({
    queryKey: ['ielts', 'wrong-stats'],
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('wrong-questions', 'stats'));
      return unwrapApiData<WrongQuestionStats>(res);
    },
  });
}

export function useWrongQuestions(params: { subject?: string; status?: string; sort?: string }) {
  return useQuery({
    queryKey: ['ielts', 'wrong-questions', params],
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('wrong-questions'), { params });
      return unwrapApiData<{ rows: WrongQuestionSummary[]; total: number }>(res);
    },
  });
}

export function useWrongQuestionDetail(wqId?: string) {
  return useQuery({
    queryKey: ['ielts', 'wrong-question', wqId],
    enabled: Boolean(wqId),
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('wrong-questions', String(wqId)));
      return unwrapApiData<WrongQuestionDetail>(res);
    },
  });
}

/** POST .../start-review — unmastered→reviewing（幂等） */
export function useStartWrongQuestionReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (wqId: string) => {
      const res = await apiClient.post(ieltsPath('wrong-questions', wqId, 'start-review'));
      return unwrapApiData(res);
    },
    onSuccess: (_data, wqId) => {
      qc.invalidateQueries({ queryKey: ['ielts', 'wrong-questions'] });
      qc.invalidateQueries({ queryKey: ['ielts', 'wrong-stats'] });
      qc.invalidateQueries({ queryKey: ['ielts', 'wrong-question', wqId] });
    },
  });
}

export function useMasterWrongQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ wqId, mastered }: { wqId: string; mastered: boolean }) => {
      const res = await apiClient.post(ieltsPath('wrong-questions', wqId, 'master'), {
        mastered,
      });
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
      const res = await apiClient.post(ieltsPath('wrong-questions', wqId, 'retry'), { answer });
      return unwrapApiData<{ correct: boolean; explanation?: string }>(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ielts', 'wrong-questions'] });
      qc.invalidateQueries({ queryKey: ['ielts', 'wrong-stats'] });
    },
  });
}
