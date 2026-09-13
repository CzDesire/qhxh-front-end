import { useQuery } from '@tanstack/react-query';
import type { MeWrongQuestionRow, MeWrongQuestionStats } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../../alevel/utils/apiResult';

export function useMeWrongStats() {
  return useQuery({
    queryKey: ['me', 'wrong-stats'],
    queryFn: async () => {
      const res = await apiClient.get('/api/v1/me/wrong-questions/stats');
      return unwrapApiData<MeWrongQuestionStats>(res);
    },
  });
}

export function useMeWrongQuestions(params: { examType?: string; status?: string }) {
  return useQuery({
    queryKey: ['me', 'wrong-questions', params],
    queryFn: async () => {
      const res = await apiClient.get('/api/v1/me/wrong-questions', { params });
      return unwrapApiData<{ rows: MeWrongQuestionRow[]; total: number }>(res);
    },
  });
}
