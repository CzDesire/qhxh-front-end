import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';

export function useContentCrud<T extends { id: number }>(resource: string) {
  const qc = useQueryClient();
  const key = ['admin', resource];

  const list = useQuery<T[]>({
    queryKey: key,
    queryFn: async () => {
      const res = await apiClient.get(`/admin/${resource}/list`);
      return res.data.rows as T[];
    },
  });

  const create = useMutation({
    mutationFn: (payload: Partial<T>) => apiClient.post(`/admin/${resource}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<T> }) =>
      apiClient.put(`/admin/${resource}/${id}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  const remove = useMutation({
    mutationFn: (id: number) => apiClient.delete(`/admin/${resource}/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  return { list, create, update, remove };
}
