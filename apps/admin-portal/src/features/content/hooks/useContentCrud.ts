import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import {
  createMock,
  deleteMock,
  getMockById,
  getMockList,
  updateMock,
} from '../mocks/adminMockData';

/**
 * 通用内容 CRUD。
 * 优先请求 `/admin/{resource}`，失败时降级本地 Mock，便于无后端时演示。
 */
export function useContentCrud<T extends { id: number }>(resource: string) {
  const qc = useQueryClient();
  const key = ['admin', resource];

  const list = useQuery<T[]>({
    queryKey: key,
    queryFn: async () => {
      try {
        const res = await apiClient.get(`/admin/${resource}/list`);
        const rows = (res.data?.rows ?? res.data?.data ?? res.data) as T[];
        if (Array.isArray(rows)) return rows;
      } catch {
        // fall through to mock
      }
      return getMockList<T>(resource);
    },
  });

  const create = useMutation({
    mutationFn: async (payload: Partial<T>) => {
      try {
        return await apiClient.post(`/admin/${resource}`, payload);
      } catch {
        return { data: createMock<T>(resource, payload) };
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  const update = useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: Partial<T> }) => {
      try {
        return await apiClient.put(`/admin/${resource}/${id}`, payload);
      } catch {
        return { data: updateMock<T>(resource, id, payload) };
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  const remove = useMutation({
    mutationFn: async (id: number) => {
      try {
        return await apiClient.delete(`/admin/${resource}/${id}`);
      } catch {
        deleteMock(resource, id);
        return { data: true };
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  return { list, create, update, remove };
}

export function useContentDetail<T extends { id: number }>(resource: string, id?: number) {
  return useQuery<T | undefined>({
    queryKey: ['admin', resource, id],
    enabled: Boolean(id),
    queryFn: async () => {
      try {
        const res = await apiClient.get(`/admin/${resource}/${id}`);
        return (res.data?.data ?? res.data) as T;
      } catch {
        return getMockById<T>(resource, id!);
      }
    },
  });
}
