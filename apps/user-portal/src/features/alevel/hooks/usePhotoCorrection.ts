import { useMutation, useQuery } from '@tanstack/react-query';
import type { AlevelPhotoCorrectionResult, AlevelPhotoHistoryItem, AlevelSubject } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import {
  createPhotoCorrection,
  MOCK_PHOTO_HISTORY,
  MOCK_PHOTO_RESULTS,
} from '../../../mocks/alevel-data';
import { unwrapApiData } from '../utils/apiResult';

export function usePhotoHistory() {
  return useQuery({
    queryKey: ['alevel', 'photo-history'],
    queryFn: async (): Promise<AlevelPhotoHistoryItem[]> => {
      try {
        const res = await apiClient.get('/alevel/photo-history');
        const data = unwrapApiData<AlevelPhotoHistoryItem[]>(res);
        if (Array.isArray(data) && data.length > 0) return data;
        return MOCK_PHOTO_HISTORY;
      } catch {
        return MOCK_PHOTO_HISTORY;
      }
    },
    staleTime: 60 * 1000,
    retry: 1,
  });
}

export function usePhotoResult(id?: string) {
  return useQuery({
    queryKey: ['alevel', 'photo-result', id],
    queryFn: async (): Promise<AlevelPhotoCorrectionResult> => {
      try {
        const res = await apiClient.get(`/alevel/ai-correction/${id}/result`);
        const data = unwrapApiData<AlevelPhotoCorrectionResult>(res);
        if (data?.id) return data;
      } catch {
        // fall through
      }
      const fallback = id ? MOCK_PHOTO_RESULTS[id] : undefined;
      if (!fallback) throw new Error('批改记录不存在');
      return fallback;
    },
    enabled: Boolean(id),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useSubmitPhotoCorrection() {
  return useMutation({
    mutationFn: async (payload: { imageUrl: string; subject?: AlevelSubject }) => {
      try {
        const res = await apiClient.post('/alevel/ai-correction', {
          oss_url: payload.imageUrl,
          subject: payload.subject,
        });
        const data = unwrapApiData<{ id: string; status: string }>(res);
        if (data?.id) return data;
      } catch {
        // fall through to local mock
      }
      const result = createPhotoCorrection({
        imageUrl: payload.imageUrl,
        subject: payload.subject,
      });
      return { id: result.id, status: result.status };
    },
  });
}

export function usePhotoFeedback(id: string) {
  return useMutation({
    mutationFn: async (payload: { helpful: boolean; comment?: string }) => {
      try {
        const res = await apiClient.post(`/alevel/ai-correction/${id}/feedback`, payload);
        return unwrapApiData<{ success: boolean }>(res);
      } catch {
        return { success: true };
      }
    },
  });
}
