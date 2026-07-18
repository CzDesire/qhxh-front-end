import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../../lib/api';
import type {
  PracticeDraftPayload,
  PracticeSubmitPayload,
  PracticeSubmitResult,
} from '@qhxh/types';
import { unwrapApiData } from '../utils/apiResult';

export function useSaveDraft() {
  return useMutation({
    mutationFn: async (payload: PracticeDraftPayload) => {
      const res = await apiClient.post('/practice/draft', payload);
      return unwrapApiData(res);
    },
  });
}

export function useSubmitPractice() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: PracticeSubmitPayload) => {
      const res = await apiClient.post('/practice/submit', payload);
      return unwrapApiData<PracticeSubmitResult>(res);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['ielts'] });
      if (data?.recordId) {
        navigate(`/ielts/practice/report/${data.recordId}`);
      }
    },
  });
}
