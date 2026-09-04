import { useMutation } from '@tanstack/react-query';
import { alevelPath } from '@qhxh/config';
import { useNavigate } from 'react-router-dom';
import type { AlevelPaperSubmitRequest, AlevelPaperSubmitResult } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

/**
 * 套题交卷编排：后端客观规则分 + 主观 AI 研判。
 * 不再整卷拼 prompt 直连 gradeWithAI（PRD §5.3 / §8.4）。
 */
export function useAIGrading() {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: async (payload: AlevelPaperSubmitRequest) => {
      const res = await apiClient.post(alevelPath('submit'), payload);
      const data = unwrapApiData<AlevelPaperSubmitResult>(res);
      if (data?.recordId != null) return data.recordId;
      if (data?.practiceId != null) return data.practiceId;
      throw new Error('交卷失败');
    },
    onSuccess: (recordId) => navigate(`/alevel/report/${recordId}`),
  });
}
