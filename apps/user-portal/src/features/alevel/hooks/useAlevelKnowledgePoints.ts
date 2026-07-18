import { useQuery } from '@tanstack/react-query';
import type { AlevelKnowledgeNode, AlevelSubject } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { MOCK_ALEVEL_KNOWLEDGE } from '../../../mocks/alevel-data';
import { unwrapApiData } from '../utils/apiResult';

export function useAlevelKnowledgePoints(subject: AlevelSubject) {
  return useQuery({
    queryKey: ['alevel', 'knowledge-points', subject],
    queryFn: async (): Promise<AlevelKnowledgeNode[]> => {
      try {
        const res = await apiClient.get('/alevel/knowledge-points', { params: { subject } });
        const data = unwrapApiData<AlevelKnowledgeNode[]>(res);
        if (Array.isArray(data) && data.length > 0) return data;
        return MOCK_ALEVEL_KNOWLEDGE[subject] ?? [];
      } catch {
        return MOCK_ALEVEL_KNOWLEDGE[subject] ?? [];
      }
    },
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}
