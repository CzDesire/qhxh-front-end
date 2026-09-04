import { useQuery } from '@tanstack/react-query';
import { featureFlags, ieltsPath } from '@qhxh/config';
import type { IeltsSetDetail } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { getSetDetail } from '../../../mocks/ielts-data';
import { unwrapApiData } from '../utils/apiResult';
import { normalizeSetDetail } from '../utils/score';

function allowMockFallback(): boolean {
  return Boolean(import.meta.env.DEV && featureFlags.ieltsMockFallback);
}

export function useIeltsSetDetail(setId?: string) {
  return useQuery({
    queryKey: ['ielts', 'set', setId],
    enabled: Boolean(setId),
    queryFn: async (): Promise<IeltsSetDetail> => {
      try {
        const res = await apiClient.get(ieltsPath('sets', String(setId)));
        const data = unwrapApiData<IeltsSetDetail>(res);
        if (data?.setId) return normalizeSetDetail(data);
      } catch (err) {
        if (!allowMockFallback()) throw err;
      }
      if (allowMockFallback()) {
        const fallback = getSetDetail(String(setId));
        if (fallback) return fallback;
      }
      throw new Error('套题不存在');
    },
  });
}
