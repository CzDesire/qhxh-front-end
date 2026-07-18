import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import type {
  AIChatMessage,
  AIReviewRecommendation,
  AISessionDetail,
  AISessionSummary,
  AITopic,
} from '@qhxh/types';
import { unwrapApiData } from '../utils/apiResult';

export function useAITopics() {
  return useQuery({
    queryKey: ['ielts', 'ai-topics'],
    queryFn: async () => {
      const res = await apiClient.get('/ai/topics');
      return unwrapApiData<AITopic[]>(res);
    },
  });
}

export function useAISessions() {
  return useQuery({
    queryKey: ['ielts', 'ai-sessions'],
    queryFn: async () => {
      const res = await apiClient.get('/ai/sessions');
      return unwrapApiData<{ rows: AISessionSummary[]; total: number }>(res);
    },
  });
}

export function useAISessionDetail(sessionId?: string) {
  return useQuery({
    queryKey: ['ielts', 'ai-session', sessionId],
    enabled: Boolean(sessionId),
    queryFn: async () => {
      const res = await apiClient.get(`/ai/sessions/${sessionId}`);
      return unwrapApiData<AISessionDetail>(res);
    },
  });
}

export function useAIChat() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { sessionId?: string; topicId?: string; message: string }) => {
      const res = await apiClient.post('/ai/chat', payload);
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
      const res = await apiClient.get('/ai/review-recommendations');
      return unwrapApiData<AIReviewRecommendation[]>(res);
    },
  });
}

export function useRefreshAIReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/ai/review-recommendations/refresh');
      return unwrapApiData<AIReviewRecommendation[]>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ielts', 'ai-review'] }),
  });
}
