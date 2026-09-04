import { useQuery } from '@tanstack/react-query';
import { alevelPath } from '@qhxh/config';
import type { AlevelRecentActivity } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';
import { useAuth } from '@qhxh/auth';

export function useAlevelRecentActivity() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['alevel', 'recent-activity'],
    queryFn: async (): Promise<AlevelRecentActivity[]> => {
      const res = await apiClient.get(alevelPath('recent-activity'));
      const data = unwrapApiData<AlevelRecentActivity[]>(res);
      return Array.isArray(data) ? data : [];
    },
    enabled: isAuthenticated,
    staleTime: 2 * 60 * 1000,
    retry: 1,
  });
}
