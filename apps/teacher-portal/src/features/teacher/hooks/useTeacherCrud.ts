import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';

export function useTeacherCrud<T extends { id: number }>(resource: string) {
  const qc = useQueryClient();
  const key = ['teacher', resource];

  const list = useQuery<T[]>({
    queryKey: key,
    queryFn: async () => {
      const res = await apiClient.get(`/teacher/${resource}/list`);
      return res.data.rows as T[];
    },
  });

  const create = useMutation({
    mutationFn: (payload: Partial<T>) => apiClient.post(`/teacher/${resource}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<T> }) =>
      apiClient.put(`/teacher/${resource}/${id}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  const remove = useMutation({
    mutationFn: (id: number) => apiClient.delete(`/teacher/${resource}/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  return { list, create, update, remove };
}
