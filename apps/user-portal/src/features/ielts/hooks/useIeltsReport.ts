import { useQuery } from '@tanstack/react-query';
import { ieltsPath } from '@qhxh/config';
import type { IeltsPracticeReport, LearningReportOverview } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';
import { normalizePracticeReport } from '../utils/score';

/** GET /api/v1/ielts/practice/report/{recordId}（alias of reports/{id}） */
export function useIeltsReport(recordId?: string | number) {
  return useQuery({
    queryKey: ['ielts', 'report', recordId],
    enabled: recordId != null && recordId !== '',
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('practice', 'report', String(recordId)));
      const data = unwrapApiData<IeltsPracticeReport>(res);
      return normalizePracticeReport(data);
    },
  });
}

/** GET /api/v1/ielts/learning-report?period= */
export function useLearningReport(period = '30d') {
  return useQuery({
    queryKey: ['ielts', 'learning-report', period],
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('learning-report'), { params: { period } });
      return unwrapApiData<LearningReportOverview>(res);
    },
  });
}
