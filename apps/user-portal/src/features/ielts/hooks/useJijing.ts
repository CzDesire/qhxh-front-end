import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ieltsPath } from '@qhxh/config';
import type { JijingFolderTreeNode, JijingNodeList, JijingPreview, JijingNode } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

export function useJijingTree() {
  return useQuery({
    queryKey: ['ielts', 'jijing', 'tree'],
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('jijing', 'tree'));
      return unwrapApiData<JijingFolderTreeNode[]>(res);
    },
  });
}

export function useJijingNodes(parentId: number, search?: string) {
  const q = search?.trim() || '';
  return useQuery({
    queryKey: ['ielts', 'jijing', 'nodes', parentId, q],
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('jijing', 'nodes'), {
        params: q ? { q } : { parentId },
      });
      return unwrapApiData<JijingNodeList>(res);
    },
  });
}

export function useJijingNode(id?: string | number) {
  return useQuery({
    queryKey: ['ielts', 'jijing', 'node', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('jijing', 'nodes', String(id)));
      return unwrapApiData<JijingNode>(res);
    },
  });
}

export function useJijingPreview(id?: string | number) {
  return useQuery({
    queryKey: ['ielts', 'jijing', 'preview', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('jijing', 'nodes', String(id), 'preview'));
      return unwrapApiData<JijingPreview>(res);
    },
  });
}

export function useToggleJijingFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string | number) => {
      const res = await apiClient.post(ieltsPath('jijing', 'nodes', String(id), 'favorite'));
      return unwrapApiData<{ isFavorite: boolean }>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ielts', 'jijing'] }),
  });
}
