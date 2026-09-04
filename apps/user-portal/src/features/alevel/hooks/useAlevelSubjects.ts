import { useQuery } from '@tanstack/react-query';
import { alevelPath } from '@qhxh/config';
import type { AlevelSubjectMeta } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

/** 科目列表只展示管理端已上架试卷聚合出的科目，空列表表示尚未上传。 */
export function useAlevelSubjects() {
  return useQuery({
    queryKey: ['alevel', 'subjects'],
    queryFn: async (): Promise<AlevelSubjectMeta[]> => {
      const res = await apiClient.get(alevelPath('subjects'));
      const data = unwrapApiData<AlevelSubjectMeta[]>(res);
      return Array.isArray(data) ? data : [];
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
