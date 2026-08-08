import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ieltsPath } from '@qhxh/config';
import type { JijingDetail, JijingListItem } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

export function useJijingList(params: { subject?: string; year?: string; page?: number }) {
  return useQuery({
    queryKey: ['ielts', 'jijing', params],
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('jijing'), { params });
      return unwrapApiData<{ rows: JijingListItem[]; total: number }>(res);
    },
  });
}

export function useJijingDetail(jijingId?: string) {
  return useQuery({
    queryKey: ['ielts', 'jijing', jijingId],
    enabled: Boolean(jijingId),
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('jijing', String(jijingId)));
      return unwrapApiData<JijingDetail>(res);
    },
  });
}

export function useToggleJijingFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (jijingId: string) => {
      const res = await apiClient.post(ieltsPath('jijing', jijingId, 'favorite'));
      return unwrapApiData<{ isFavorite: boolean }>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ielts', 'jijing'] }),
  });
}
