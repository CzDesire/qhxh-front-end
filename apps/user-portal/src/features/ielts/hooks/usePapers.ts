import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';

export function usePapers(module: string) {
  return useQuery({
    queryKey: ['ielts', 'papers', module],
    queryFn: async () => {
      const res = await apiClient.get('/ielts/papers', { params: { module } });
      return res.data.rows;
    },
  });
}
