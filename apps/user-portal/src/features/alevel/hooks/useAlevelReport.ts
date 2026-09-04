import { useQuery } from '@tanstack/react-query';
import { alevelPath } from '@qhxh/config';
import type { AlevelReportDto } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

function normalizeReport(data: Record<string, unknown>): AlevelReportDto {
  const corrections = Array.isArray(data.corrections)
    ? data.corrections.map((c: Record<string, unknown>) => {
        let kps: string[] | undefined;
        if (Array.isArray(c.knowledgePoints)) {
          kps = c.knowledgePoints.map((k: unknown) => {
            if (typeof k === 'string') return k;
            if (k && typeof k === 'object' && 'kpName' in k) {
              return String((k as { kpName: string }).kpName);
            }
            return String(k);
          });
        }
        return {
          questionId: Number(c.questionId),
          score: Number(c.score ?? 0),
          maxScore: c.maxScore != null ? Number(c.maxScore) : undefined,
          comment: String(c.comment ?? ''),
          knowledgePoints: kps,
        };
      })
    : [];
  return {
    recordId: Number(data.recordId ?? data.practiceId),
    paperId: Number(data.paperId ?? 0),
    title: String(data.title ?? 'A-Level 练习报告'),
    subject: data.subject as AlevelReportDto['subject'],
    score: Number(data.score ?? data.selfScore ?? 0),
    totalScore: Number(data.totalScore ?? 0),
    aiFeedback: String(data.aiFeedback ?? ''),
    requestId: String(data.requestId ?? `report-${data.recordId}`),
    manualReview: Boolean(data.manualReview),
    createdAt: data.createdAt ? String(data.createdAt) : undefined,
    corrections,
    knowledgeStats: data.knowledgeStats as AlevelReportDto['knowledgeStats'],
    mode: data.mode != null ? String(data.mode) : undefined,
    status: data.status != null ? String(data.status) : undefined,
    durationSeconds: data.durationSeconds != null ? Number(data.durationSeconds) : null,
    judgeStatus: data.judgeStatus != null ? String(data.judgeStatus) : undefined,
    msUnlocked: data.msUnlocked != null ? Boolean(data.msUnlocked) : undefined,
    assets: Array.isArray(data.assets) ? (data.assets as AlevelReportDto['assets']) : undefined,
    taskProfile: (data.taskProfile as AlevelReportDto['taskProfile']) ?? null,
    selfScore: data.selfScore != null ? Number(data.selfScore) : null,
  };
}

export function useAlevelReport(recordId: number) {
  return useQuery({
    queryKey: ['alevel', 'report', recordId],
    queryFn: async (): Promise<AlevelReportDto> => {
      const res = await apiClient.get(alevelPath('report', recordId));
      const data = unwrapApiData<Record<string, unknown>>(res);
      if (data?.recordId == null && data?.practiceId == null) {
        throw new Error('报告不存在');
      }
      return normalizeReport(data);
    },
    enabled: Number.isFinite(recordId) && recordId > 0,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useAlevelReports() {
  return useQuery({
    queryKey: ['alevel', 'reports'],
    queryFn: async (): Promise<{ rows: AlevelReportDto[]; total: number }> => {
      const res = await apiClient.get(alevelPath('reports'));
      const data = unwrapApiData<{ rows: AlevelReportDto[]; total: number } | AlevelReportDto[]>(
        res,
      );
      if (Array.isArray(data)) {
        return { rows: data, total: data.length };
      }
      const rows = Array.isArray(data?.rows) ? data.rows : [];
      return { rows, total: Number(data?.total ?? rows.length) };
    },
    staleTime: 2 * 60 * 1000,
    retry: 1,
  });
}
