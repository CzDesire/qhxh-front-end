import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import type { WordBookDto } from '@qhxh/types';

export function useWordBooks() {
  return useQuery<WordBookDto[]>({
    queryKey: ['vocabulary', 'books'],
    queryFn: async () => {
      const res = await apiClient.get('/vocabulary/books');
      return res.data.rows;
    },
  });
}
