import { useQuery } from '@tanstack/react-query';
import { alevelPath } from '@qhxh/config';
import type { AlevelKnowledgeNode } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

export function useAlevelKnowledgePoints(subject: string) {
  return useQuery({
    queryKey: ['alevel', 'knowledge-points', subject],
    queryFn: async (): Promise<AlevelKnowledgeNode[]> => {
      const res = await apiClient.get(alevelPath('knowledge-points'), { params: { subject } });
      const data = unwrapApiData<AlevelKnowledgeNode[]>(res);
      return Array.isArray(data) ? data : [];
    },
    enabled: Boolean(subject),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}
