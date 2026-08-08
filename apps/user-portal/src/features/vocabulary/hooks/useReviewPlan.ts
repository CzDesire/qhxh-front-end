import { useQuery } from '@tanstack/react-query';
import { ieltsPath } from '@qhxh/config';
import type { WordDto, WordMasteryDto } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../../ielts/utils/apiResult';

/** GET /api/v1/ielts/vocabulary/review-plan */
export function useReviewPlan() {
  return useQuery<(WordDto & WordMasteryDto)[]>({
    queryKey: ['vocabulary', 'review'],
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('vocabulary', 'review-plan'));
      const data = unwrapApiData<
        { rows?: (WordDto & WordMasteryDto)[] } | (WordDto & WordMasteryDto)[]
      >(res);
      if (Array.isArray(data)) return data;
      return data?.rows ?? [];
    },
  });
}
