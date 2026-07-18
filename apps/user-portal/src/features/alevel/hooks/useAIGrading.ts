import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { gradeWithAI, type AIChatPayload } from '@qhxh/ai';
import { apiClient } from '../../../lib/api';
import {
  buildAlevelReportFromSubmit,
  MOCK_ALEVEL_REPORTS,
} from '../../../mocks/alevel-data';
import { unwrapApiData } from '../utils/apiResult';

interface SubmitPayload extends AIChatPayload {
  paperId: number;
}

export function useAIGrading() {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: async (payload: SubmitPayload) => {
      const { paperId, ...aiPayload } = payload;
      let result;
      try {
        result = await gradeWithAI(aiPayload);
      } catch {
        result = {
          score: 0,
          maxScore: 100,
          feedback: 'AI 批改服务暂不可用，已进入人工复核。',
          corrections: [],
          requestId: `fallback-${Date.now()}`,
        };
      }

      try {
        const res = await apiClient.post('/alevel/submit', {
          paperId,
          result,
          rawPayload: aiPayload,
        });
        const data = unwrapApiData<{ recordId: number }>(res);
        if (data?.recordId != null) return data.recordId;
      } catch {
        // fall through to local mock report
      }

      const report = buildAlevelReportFromSubmit({ paperId, result });
      // 写入内存 mock，便于随后 /alevel/report/:id 回退能读到
      MOCK_ALEVEL_REPORTS.unshift(report);
      return report.recordId;
    },
    onSuccess: (recordId) => navigate(`/alevel/report/${recordId}`),
  });
}
