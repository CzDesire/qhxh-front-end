import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { gradeWithAI, type AIChatPayload } from '@qhxh/ai';
import { apiClient } from '../../../lib/api';

export function useAIGrading() {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: async (payload: AIChatPayload) => {
      const result = await gradeWithAI(payload);
      const res = await apiClient.post('/alevel/submit', {
        result,
        rawPayload: payload,
      });
      return res.data.recordId as number;
    },
    onSuccess: (recordId) => navigate(`/alevel/report/${recordId}`),
  });
}
