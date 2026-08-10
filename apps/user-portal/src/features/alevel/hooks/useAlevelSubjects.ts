import { useQuery } from '@tanstack/react-query';
import { alevelPath } from '@qhxh/config';
import type { AlevelSubjectMeta } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { MOCK_ALEVEL_SUBJECTS } from '../../../mocks/alevel-data';
import { unwrapApiData } from '../utils/apiResult';

/**
 * 后端未就绪或返回空列表时，回退本地 mock（与首页/雅思真题策略一致）。
 */
export function useAlevelSubjects() {
  return useQuery({
    queryKey: ['alevel', 'subjects'],
    queryFn: async (): Promise<AlevelSubjectMeta[]> => {
      try {
        const res = await apiClient.get(alevelPath('subjects'));
        const data = unwrapApiData<AlevelSubjectMeta[]>(res);
        if (Array.isArray(data) && data.length > 0) return data;
        return MOCK_ALEVEL_SUBJECTS;
      } catch {
        return MOCK_ALEVEL_SUBJECTS;
      }
    },
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });
}
