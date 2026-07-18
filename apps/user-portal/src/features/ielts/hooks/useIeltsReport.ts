import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import type { IeltsPracticeReport, LearningReportOverview } from '@qhxh/types';
import { unwrapApiData } from '../utils/apiResult';

export function useIeltsReport(recordId?: string | number) {
  return useQuery({
    queryKey: ['ielts', 'report', recordId],
    enabled: recordId != null && recordId !== '',
    queryFn: async () => {
      const res = await apiClient.get(`/practice/report/${recordId}`);
      return unwrapApiData<IeltsPracticeReport>(res);
    },
  });
}

export function useLearningReport(period = '30d') {
  return useQuery({
    queryKey: ['ielts', 'learning-report', period],
    queryFn: async () => {
      const res = await apiClient.get('/learning-report', { params: { period } });
      return unwrapApiData<LearningReportOverview>(res);
    },
  });
}
