import { useMutation, useQuery } from '@tanstack/react-query';
import { alevelPath } from '@qhxh/config';
import type {
  AlevelPhotoCorrectionResult,
  AlevelPhotoHistoryItem,
  AlevelSubject,
} from '@qhxh/types';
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
        const res = await apiClient.get(alevelPath('photo-history'));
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

function normalizePhotoResult(
  raw: Record<string, unknown>,
  id: string,
): AlevelPhotoCorrectionResult {
  const knowledgePoints = Array.isArray(raw.knowledgePoints)
    ? raw.knowledgePoints.map((k) => {
        if (typeof k === 'string') return k;
        if (k && typeof k === 'object' && 'kpName' in (k as object)) {
          return String((k as { kpName: string }).kpName);
        }
        return String(k);
      })
    : [];
  const steps = Array.isArray(raw.steps)
    ? raw.steps.map((s) => {
        if (typeof s === 'string') return s;
        if (s && typeof s === 'object' && 'description' in (s as object)) {
          return String((s as { description: string }).description);
        }
        return String(s);
      })
    : [];
  const breakdown = Array.isArray(raw.breakdown)
    ? raw.breakdown.map((b: Record<string, unknown>) => ({
        point: String(b.point ?? b.criterion ?? ''),
        score: Number(b.score ?? 0),
        maxScore: Number(b.maxScore ?? 0),
        status: (b.status as 'correct' | 'partial' | 'wrong') ?? 'partial',
      }))
    : [];

  const statusRaw = String(raw.status ?? 'completed');
  const status: AlevelPhotoCorrectionResult['status'] =
    statusRaw === 'manual_review' || statusRaw === 'need_review'
      ? 'manual_review'
      : statusRaw === 'processing' || statusRaw === 'pending'
        ? 'processing'
        : 'completed';

  return {
    id: String(raw.id ?? raw.correctionId ?? id),
    imageUrl: String(raw.imageUrl ?? ''),
    subject: raw.subject as AlevelSubject | undefined,
    status,
    recognizedText: raw.recognizedText ? String(raw.recognizedText) : undefined,
    score: Number(raw.score ?? 0),
    maxScore: Number(raw.maxScore ?? 10),
    feedback: String(raw.feedback ?? raw.overallComment ?? ''),
    breakdown,
    knowledgePoints,
    difficulty: Number(raw.difficulty ?? raw.difficultyEstimate ?? 3),
    referenceAnswer: String(raw.referenceAnswer ?? ''),
    steps,
    requestId: String(raw.requestId ?? ''),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  };
}

export function usePhotoResult(id?: string) {
  return useQuery({
    queryKey: ['alevel', 'photo-result', id],
    queryFn: async (): Promise<AlevelPhotoCorrectionResult> => {
      try {
        const res = await apiClient.get(alevelPath('ai-correction', id!, 'result'));
        const data = unwrapApiData<Record<string, unknown>>(res);
        if (data && (data.id || data.correctionId || data.score != null)) {
          return normalizePhotoResult(data, id!);
        }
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
        const res = await apiClient.post(alevelPath('ai-correction'), {
          ossUrl: payload.imageUrl,
          oss_url: payload.imageUrl,
          subject: payload.subject,
          scene: 'photo_correction',
        });
        const data = unwrapApiData<{ id: string; status: string; correctionId?: string }>(res);
        if (data?.id || data?.correctionId) {
          return { id: String(data.id ?? data.correctionId), status: data.status };
        }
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
        const res = await apiClient.post(alevelPath('ai-correction', id, 'feedback'), {
          isAccurate: payload.helpful,
          feedbackText: payload.comment,
        });
        return unwrapApiData<{ success: boolean }>(res);
      } catch {
        return { success: true };
      }
    },
  });
}
