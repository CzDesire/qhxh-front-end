import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BusinessError } from '@qhxh/api';
import {
  fetchAvailableExamSets,
  fetchIeltsDistribution,
  fetchTeacherAttempt,
  fetchTeacherAttempts,
  fetchTeacherInbox,
  saveTeacherNote,
  saveTeacherScore,
  type TeacherAttemptQuery,
  type TeacherScorePayload,
} from '../api/ieltsExamApi';

function isBusinessError(error: unknown) {
  return error instanceof BusinessError;
}

export function useTeacherInbox(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['teacher', 'ielts', 'inbox'],
    queryFn: fetchTeacherInbox,
    enabled: options?.enabled ?? true,
    retry: (failureCount, error) => !isBusinessError(error) && failureCount < 1,
  });
}

export function useTeacherAttempts(query: TeacherAttemptQuery | null) {
  return useQuery({
    queryKey: ['teacher', 'ielts', 'attempts', query],
    queryFn: () => fetchTeacherAttempts(query as TeacherAttemptQuery),
    enabled: Boolean(query?.studentId),
    retry: (failureCount, error) => !isBusinessError(error) && failureCount < 1,
  });
}

export function useTeacherAttempt(attemptId: string | undefined) {
  return useQuery({
    queryKey: ['teacher', 'ielts', 'attempt', attemptId],
    queryFn: () => fetchTeacherAttempt(attemptId as string),
    enabled: Boolean(attemptId),
    retry: (failureCount, error) => !isBusinessError(error) && failureCount < 1,
  });
}

export function useAvailableExamSets() {
  return useQuery({
    queryKey: ['teacher', 'ielts', 'sets', 'available'],
    queryFn: fetchAvailableExamSets,
    staleTime: 60_000,
    retry: (failureCount, error) => !isBusinessError(error) && failureCount < 1,
  });
}

export function useTeacherDistribution(setId: string | undefined) {
  return useQuery({
    queryKey: ['teacher', 'ielts', 'distribution', setId],
    queryFn: () => fetchIeltsDistribution(setId as string),
    enabled: Boolean(setId),
    retry: (failureCount, error) => !isBusinessError(error) && failureCount < 1,
  });
}

export function useTeacherNoteMutation(attemptId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => saveTeacherNote(attemptId, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['teacher', 'ielts', 'attempt', attemptId] });
      void qc.invalidateQueries({ queryKey: ['teacher', 'ielts', 'inbox'] });
    },
  });
}

export function useTeacherScoreMutation(attemptId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: TeacherScorePayload) => saveTeacherScore(attemptId, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['teacher', 'ielts', 'attempt', attemptId] });
      void qc.invalidateQueries({ queryKey: ['teacher', 'ielts', 'attempts'] });
      void qc.invalidateQueries({ queryKey: ['teacher', 'ielts', 'inbox'] });
    },
  });
}
