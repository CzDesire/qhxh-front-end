import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ieltsPath } from '@qhxh/config';
import type {
  AIChatMessage,
  AIReviewRecommendation,
  AISessionDetail,
  AISessionSummary,
  AITopic,
} from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

export function useAITopics() {
  return useQuery({
    queryKey: ['ielts', 'ai-topics'],
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('ai', 'topics'));
      return unwrapApiData<AITopic[]>(res);
    },
  });
}

export function useAISessions() {
  return useQuery({
    queryKey: ['ielts', 'ai-sessions'],
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('ai', 'sessions'));
      return unwrapApiData<{ rows: AISessionSummary[]; total: number }>(res);
    },
  });
}

export function useAISessionDetail(sessionId?: string) {
  return useQuery({
    queryKey: ['ielts', 'ai-session', sessionId],
    enabled: Boolean(sessionId),
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('ai', 'sessions', String(sessionId)));
      return unwrapApiData<AISessionDetail>(res);
    },
  });
}

export function useAIChat() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { sessionId?: string; topicId?: string; message: string }) => {
      const res = await apiClient.post(ieltsPath('ai', 'chat'), payload);
      return unwrapApiData<{ sessionId: string; message: AIChatMessage }>(res);
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['ielts', 'ai-sessions'] });
      if (data?.sessionId) {
        qc.invalidateQueries({ queryKey: ['ielts', 'ai-session', data.sessionId] });
      }
    },
  });
}

export function useAIReviewRecommendations() {
  return useQuery({
    queryKey: ['ielts', 'ai-review'],
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('ai', 'review-recommendations'));
      return unwrapApiData<AIReviewRecommendation[]>(res);
    },
  });
}

export function useRefreshAIReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await apiClient.post(ieltsPath('ai', 'review-recommendations', 'refresh'));
      return unwrapApiData<AIReviewRecommendation[]>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ielts', 'ai-review'] }),
  });
}
