import { useQuery } from '@tanstack/react-query';
import type { AlevelRecentActivity } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';
import { useAuth } from '@qhxh/auth';
import { MOCK_ALEVEL_RECENT } from '../../../mocks/alevel-data';

export function useAlevelRecentActivity() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['alevel', 'recent-activity'],
    queryFn: async (): Promise<AlevelRecentActivity[]> => {
      try {
        const res = await apiClient.get('/alevel/recent-activity');
        const data = unwrapApiData<AlevelRecentActivity[]>(res);
        if (Array.isArray(data) && data.length > 0) return data;
        return MOCK_ALEVEL_RECENT;
      } catch {
        return MOCK_ALEVEL_RECENT;
      }
    },
    enabled: isAuthenticated,
    staleTime: 2 * 60 * 1000,
    retry: 1,
  });
}
