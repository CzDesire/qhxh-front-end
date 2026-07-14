import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import type { AlevelPaperDto } from '@qhxh/types';

export function useAlevelPapers(subject?: string) {
  return useQuery<AlevelPaperDto[]>({
    queryKey: ['alevel', 'papers', subject],
    queryFn: async () => {
      const res = await apiClient.get('/alevel/papers', { params: { subject } });
      return res.data.rows;
    },
  });
}
