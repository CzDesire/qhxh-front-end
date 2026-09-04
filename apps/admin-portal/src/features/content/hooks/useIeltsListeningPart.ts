import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { IeltsListeningPartAdmin } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { adminPath } from './useContentCrud';

export function listeningPartKey(setId?: number, part?: number) {
  return ['admin', 'ielts-sets', setId, 'listening', part] as const;
}

export function useIeltsListeningPart(setId?: number, part?: number) {
  const qc = useQueryClient();
  const enabled = Boolean(setId && part && part >= 1 && part <= 4);

  const query = useQuery({
    queryKey: listeningPartKey(setId, part),
    enabled,
    queryFn: async () => {
      const res = await apiClient.get(adminPath('ielts-sets', setId!, 'listening', part!));
      return res as unknown as IeltsListeningPartAdmin;
    },
  });

  const save = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await apiClient.put(adminPath('ielts-sets', setId!, 'listening', part!), payload);
      return res as unknown as IeltsListeningPartAdmin;
    },
    onSuccess: (data) => {
      qc.setQueryData(listeningPartKey(setId, part), data);
      void qc.invalidateQueries({ queryKey: ['admin', 'ielts-sets'] });
    },
  });

  const applyAudio = useMutation({
    mutationFn: async (payload: { audioUrl: string; audioUrlFallback?: string }) => {
      const parts = [1, 2, 3, 4];
      const results: IeltsListeningPartAdmin[] = [];
      const body: Record<string, unknown> = { audioUrl: payload.audioUrl };
      if (payload.audioUrlFallback) {
        body.audioUrlFallback = payload.audioUrlFallback;
      }
      for (const p of parts) {
        const res = (await apiClient.put(
          adminPath('ielts-sets', setId!, 'listening', p),
          body,
        )) as unknown as IeltsListeningPartAdmin;
        results.push(res);
      }
      return results;
    },
    onSuccess: (results) => {
      results.forEach((row) => {
        // 不覆盖当前 Part 的 query，避免冲掉未保存的卷面/题目草稿
        if (row?.part && row.part !== part) {
          qc.setQueryData(listeningPartKey(setId, row.part), row);
        }
      });
      void qc.invalidateQueries({ queryKey: ['admin', 'ielts-sets'] });
    },
  });

  return { query, save, applyAudio };
}
