import { useMutation } from '@tanstack/react-query';
import { alevelPath } from '@qhxh/config';
import { useNavigate } from 'react-router-dom';
import type { AlevelPaperSubmitRequest, AlevelPaperSubmitResult } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { buildAlevelReportFromSubmit, MOCK_ALEVEL_REPORTS } from '../../../mocks/alevel-data';
import { unwrapApiData } from '../utils/apiResult';

/**
 * 套题交卷编排：后端客观规则分 + 主观 AI 研判。
 * 不再整卷拼 prompt 直连 gradeWithAI（PRD §5.3 / §8.4）。
 */
export function useAIGrading() {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: async (payload: AlevelPaperSubmitRequest) => {
      try {
        const res = await apiClient.post(alevelPath('submit'), payload);
        const data = unwrapApiData<AlevelPaperSubmitResult>(res);
        if (data?.recordId != null) return data.recordId;
        if (data?.practiceId != null) return data.practiceId;
      } catch {
        // fall through to local mock report
      }

      const report = buildAlevelReportFromSubmit({
        paperId: payload.paperId,
        result: {
          score: 0,
          maxScore: 100,
          feedback: '交卷已记录（本地兜底）。连接后端后将返回真实研判报告。',
          corrections: [],
          requestId: `local-${Date.now()}`,
        },
      });
      MOCK_ALEVEL_REPORTS.unshift(report);
      return report.recordId;
    },
    onSuccess: (recordId) => navigate(`/alevel/report/${recordId}`),
  });
}
