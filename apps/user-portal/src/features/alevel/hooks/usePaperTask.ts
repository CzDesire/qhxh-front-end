import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { alevelPath } from '@qhxh/config';
import type {
  AlevelDownloadLink,
  AlevelPaperDto,
  AlevelPaperTaskAttempt,
  AlevelSubmissionAsset,
} from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

function normalizeAttempt(raw: Record<string, unknown>): AlevelPaperTaskAttempt {
  return {
    id: Number(raw.id ?? raw.practiceId ?? raw.recordId),
    practiceId: Number(raw.practiceId ?? raw.id),
    recordId: Number(raw.recordId ?? raw.id),
    paperId: Number(raw.paperId),
    mode: (raw.mode as AlevelPaperTaskAttempt['mode']) || 'paper_task',
    status: String(raw.status ?? 'in_progress'),
    durationSeconds: raw.durationSeconds != null ? Number(raw.durationSeconds) : null,
    selfScore: raw.selfScore != null ? Number(raw.selfScore) : null,
    score:
      raw.score != null
        ? Number(raw.score)
        : raw.scoreTotal != null
          ? Number(raw.scoreTotal)
          : null,
    totalScore: raw.totalScore != null ? Number(raw.totalScore) : null,
    msUnlocked: Boolean(raw.msUnlocked),
    msUnlockedAt: raw.msUnlockedAt != null ? String(raw.msUnlockedAt) : null,
    startedAt: raw.startedAt != null ? String(raw.startedAt) : undefined,
    submittedAt: raw.submittedAt != null ? String(raw.submittedAt) : null,
    createdAt: raw.createdAt != null ? String(raw.createdAt) : undefined,
    assets: Array.isArray(raw.assets) ? (raw.assets as AlevelSubmissionAsset[]) : [],
    title: raw.title != null ? String(raw.title) : undefined,
    subject: raw.subject as AlevelPaperTaskAttempt['subject'],
    hasQuestionPaper: Boolean(raw.hasQuestionPaper),
    hasMarkScheme: Boolean(raw.hasMarkScheme),
    primaryMode: raw.primaryMode as AlevelPaperTaskAttempt['primaryMode'],
    taskProfile: (raw.taskProfile as AlevelPaperTaskAttempt['taskProfile']) ?? null,
    judgeStatus: raw.judgeStatus != null ? String(raw.judgeStatus) : 'not_requested',
    aiFeedback: raw.aiFeedback != null ? String(raw.aiFeedback) : null,
  };
}

export function usePaperTaskMeta(paperId: number | undefined) {
  return useQuery({
    queryKey: ['alevel', 'paper-task-meta', paperId],
    enabled: !!paperId && Number.isFinite(paperId),
    queryFn: async (): Promise<Partial<AlevelPaperDto>> => {
      const res = await apiClient.get(alevelPath('papers', paperId!, 'task-meta'));
      return unwrapApiData(res) as Partial<AlevelPaperDto>;
    },
    staleTime: 60_000,
    retry: 1,
  });
}

export function usePaperPractice(practiceId: number | undefined | null) {
  return useQuery({
    queryKey: ['alevel', 'practice', practiceId],
    enabled: !!practiceId && Number.isFinite(practiceId),
    queryFn: async (): Promise<AlevelPaperTaskAttempt> => {
      const res = await apiClient.get(alevelPath('practices', practiceId!));
      return normalizeAttempt(unwrapApiData(res) as Record<string, unknown>);
    },
    staleTime: 10_000,
  });
}

export function useStartPaperTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (paperId: number) => {
      const res = await apiClient.post(alevelPath('practices'), { paperId, mode: 'paper_task' });
      const data = unwrapApiData(res) as { id?: number };
      return Number(data.id);
    },
    onSuccess: (_id, paperId) => {
      void qc.invalidateQueries({ queryKey: ['alevel', 'paper-task-meta', paperId] });
    },
  });
}

export function useSavePaperAssets(practiceId: number | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (assets: AlevelSubmissionAsset[]) => {
      if (!practiceId) throw new Error('任务未开始');
      const res = await apiClient.put(alevelPath('practices', practiceId, 'assets'), { assets });
      return normalizeAttempt(unwrapApiData(res) as Record<string, unknown>);
    },
    onSuccess: (data) => {
      void qc.invalidateQueries({ queryKey: ['alevel', 'practice', data.id] });
    },
  });
}

export function useSubmitPaperTask(practiceId: number | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { durationSeconds?: number; selfScore?: number | null }) => {
      if (!practiceId) throw new Error('任务未开始');
      const res = await apiClient.post(
        alevelPath('practices', practiceId, 'submit-paper-task'),
        payload,
      );
      return normalizeAttempt(unwrapApiData(res) as Record<string, unknown>);
    },
    onSuccess: (data) => {
      void qc.invalidateQueries({ queryKey: ['alevel', 'practice', data.id] });
      void qc.invalidateQueries({ queryKey: ['alevel', 'paper-task-meta', data.paperId] });
      void qc.invalidateQueries({ queryKey: ['alevel', 'reports'] });
    },
  });
}

export async function downloadPaperFile(
  paperId: number,
  kind: 'question-paper' | 'mark-scheme',
): Promise<AlevelDownloadLink> {
  const res = await apiClient.get(alevelPath('papers', paperId, 'download', kind));
  return unwrapApiData(res) as AlevelDownloadLink;
}

export function openDownloadLink(link: AlevelDownloadLink) {
  const a = document.createElement('a');
  a.href = link.downloadUrl;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  if (link.fileName) a.download = link.fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
