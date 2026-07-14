import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import type { PracticeReportDto } from '@qhxh/types';

export function useReport(recordId: number) {
  return useQuery<PracticeReportDto>({
    queryKey: ['ielts', 'report', recordId],
    queryFn: async () => {
      const res = await apiClient.get(`/ielts/report/${recordId}`);
      return res.data;
    },
  });
}
