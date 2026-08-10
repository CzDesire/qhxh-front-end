import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { alevelPath } from '@qhxh/config';
import type { AgentsAdviceContent, PaperReviewBundle } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

export function usePaperReview(practiceId: number | undefined | null) {
  return useQuery({
    queryKey: ['alevel', 'practice-review', practiceId],
    enabled: !!practiceId && Number.isFinite(practiceId),
    queryFn: async (): Promise<PaperReviewBundle> => {
      const res = await apiClient.get(alevelPath('practices', practiceId!, 'review'));
      return unwrapApiData(res) as PaperReviewBundle;
    },
    staleTime: 15_000,
    retry: 1,
  });
}

export function useAgentsJudgeStatus(practiceId: number | undefined | null) {
  return useQuery({
    queryKey: ['alevel', 'agents-judge', practiceId],
    enabled: !!practiceId && Number.isFinite(practiceId),
    queryFn: async () => {
      const res = await apiClient.get(alevelPath('practices', practiceId!, 'agents-judge'));
      return unwrapApiData(res) as {
        practiceId: number;
        practiceStatus?: string;
        scoreTotal?: number;
        maxScoreTotal?: number;
        agentsJudge?: PaperReviewBundle['agentsJudge'];
      };
    },
    staleTime: 10_000,
  });
}

export function useRunAgentsJudge(practiceId: number | undefined | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body?: { useMock?: boolean; studentText?: string; force?: boolean }) => {
      if (!practiceId) throw new Error('任务未开始');
      const res = await apiClient.post(
        alevelPath('practices', practiceId, 'agents-judge'),
        body ?? {},
        { timeout: 600_000 },
      );
      return unwrapApiData(res) as {
        jobId?: string;
        status?: string;
        totalScore?: number;
        maxScore?: number;
        mock?: boolean;
        warnings?: string[];
        results?: unknown[];
      };
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['alevel', 'practice', practiceId] });
      void qc.invalidateQueries({ queryKey: ['alevel', 'agents-judge', practiceId] });
      void qc.invalidateQueries({ queryKey: ['alevel', 'practice-review', practiceId] });
    },
  });
}

export function useRunAgentsAdvice(practiceId: number | undefined | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body?: { useMock?: boolean }) => {
      if (!practiceId) throw new Error('任务未开始');
      const res = await apiClient.post(
        alevelPath('practices', practiceId, 'agents-advice'),
        body ?? {},
        { timeout: 180_000 },
      );
      return unwrapApiData(res) as {
        jobId?: string;
        status?: string;
        advice?: AgentsAdviceContent;
        mock?: boolean;
      };
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['alevel', 'practice', practiceId] });
      void qc.invalidateQueries({ queryKey: ['alevel', 'practice-review', practiceId] });
      void qc.invalidateQueries({ queryKey: ['alevel', 'agents-advice', practiceId] });
    },
  });
}

export function useAgentsAdvice(practiceId: number | undefined | null) {
  return useQuery({
    queryKey: ['alevel', 'agents-advice', practiceId],
    enabled: !!practiceId && Number.isFinite(practiceId),
    queryFn: async () => {
      const res = await apiClient.get(alevelPath('practices', practiceId!, 'agents-advice'));
      return unwrapApiData(res) as {
        practiceId: number;
        agentsAdvice?: PaperReviewBundle['agentsAdvice'];
      };
    },
    staleTime: 15_000,
  });
}
