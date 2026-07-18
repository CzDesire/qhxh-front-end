import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import type { IeltsSetDetail } from '@qhxh/types';
import { getSetDetail } from '../../../mocks/ielts-data';
import { unwrapApiData } from '../utils/apiResult';

export function useIeltsSetDetail(setId?: string) {
  return useQuery({
    queryKey: ['ielts', 'set', setId],
    enabled: Boolean(setId),
    queryFn: async (): Promise<IeltsSetDetail> => {
      try {
        const res = await apiClient.get(`/question-banks/${setId}`);
        const data = unwrapApiData<IeltsSetDetail>(res);
        if (data?.setId) return data;
      } catch {
        // fall through to local mock
      }
      const fallback = getSetDetail(String(setId));
      if (!fallback) {
        throw new Error('套题不存在');
      }
      return fallback;
    },
  });
}
