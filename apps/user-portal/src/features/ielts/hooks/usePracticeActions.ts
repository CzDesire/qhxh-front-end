import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ieltsPath } from '@qhxh/config';
import type {
  PracticeDraftPayload,
  PracticeSubmitPayload,
  PracticeSubmitResult,
} from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

/** 兼容 draft 别名：POST /api/v1/ielts/practice/draft */
export function useSaveDraft() {
  return useMutation({
    mutationFn: async (payload: PracticeDraftPayload) => {
      const res = await apiClient.post(ieltsPath('practice', 'draft'), payload);
      return unwrapApiData(res);
    },
  });
}

/** 兼容 submit 别名：POST /api/v1/ielts/practice/submit → PracticeSubmitResult */
export function useSubmitPractice() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: PracticeSubmitPayload) => {
      const res = await apiClient.post(ieltsPath('practice', 'submit'), payload);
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
