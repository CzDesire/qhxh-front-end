import { useQuery } from '@tanstack/react-query';
import type { AlevelReportDto } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { getAlevelReport, MOCK_ALEVEL_REPORTS } from '../../../mocks/alevel-data';
import { unwrapApiData } from '../utils/apiResult';

export function useAlevelReport(recordId: number) {
  return useQuery({
    queryKey: ['alevel', 'report', recordId],
    queryFn: async (): Promise<AlevelReportDto> => {
      try {
        const res = await apiClient.get(`/alevel/report/${recordId}`);
        const data = unwrapApiData<AlevelReportDto>(res);
        if (data?.recordId) return data;
      } catch {
        // fall through
      }
      const fallback = getAlevelReport(recordId);
      if (!fallback) throw new Error('报告不存在');
      return fallback;
    },
    enabled: Number.isFinite(recordId) && recordId > 0,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useAlevelReports() {
  return useQuery({
    queryKey: ['alevel', 'reports'],
    queryFn: async (): Promise<{ rows: AlevelReportDto[]; total: number }> => {
      try {
        const res = await apiClient.get('/alevel/reports');
        const data = unwrapApiData<{ rows: AlevelReportDto[]; total: number }>(res);
        if (data?.rows?.length) return data;
        return { rows: MOCK_ALEVEL_REPORTS, total: MOCK_ALEVEL_REPORTS.length };
      } catch {
        return { rows: MOCK_ALEVEL_REPORTS, total: MOCK_ALEVEL_REPORTS.length };
      }
    },
    staleTime: 2 * 60 * 1000,
    retry: 1,
  });
}
