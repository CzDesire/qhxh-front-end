import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import type { WordDto, WordMasteryDto } from '@qhxh/types';

export function useReviewPlan() {
  return useQuery<(WordDto & WordMasteryDto)[]>({
    queryKey: ['vocabulary', 'review'],
    queryFn: async () => {
      const res = await apiClient.get('/vocabulary/review');
      return res.data.rows;
    },
  });
}
