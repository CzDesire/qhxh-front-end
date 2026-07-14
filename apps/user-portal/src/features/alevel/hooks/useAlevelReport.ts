import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import type { AlevelReportDto } from '@qhxh/types';

export function useAlevelReport(recordId: number) {
  return useQuery<AlevelReportDto>({
    queryKey: ['alevel', 'report', recordId],
    queryFn: async () => {
      const res = await apiClient.get(`/alevel/report/${recordId}`);
      return res.data;
    },
  });
}
