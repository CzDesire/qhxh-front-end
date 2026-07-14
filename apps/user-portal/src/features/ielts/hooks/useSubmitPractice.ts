import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../../lib/api';

export function useSubmitPractice() {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: async (payload: {
      paperId: number;
      answers: Record<number, unknown>;
      durationSeconds: number;
    }) => {
      const res = await apiClient.post('/ielts/submit', payload);
      return res.data;
    },
    onSuccess: (data) => {
      navigate(`/ielts/report/${data.recordId}`);
    },
  });
}
