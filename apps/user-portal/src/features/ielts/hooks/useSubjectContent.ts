import { useQuery } from '@tanstack/react-query';
import { ieltsPath } from '@qhxh/config';
import type {
  ListeningPartContent,
  ReadingPassageContent,
  SpeakingPartContent,
  WritingTaskContent,
} from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

/** GET /api/v1/ielts/sets/{id}/content?skill=&part= */
export function useListeningPart(setId?: string, part = 1) {
  return useQuery({
    queryKey: ['ielts', 'listening', setId, part],
    enabled: Boolean(setId),
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('sets', String(setId), 'content'), {
        params: { skill: 'listening', part },
      });
      return unwrapApiData<ListeningPartContent>(res);
    },
  });
}

export function useReadingPassage(setId?: string, passage = 1) {
  return useQuery({
    queryKey: ['ielts', 'reading', setId, passage],
    enabled: Boolean(setId),
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('sets', String(setId), 'content'), {
        params: { skill: 'reading', passage },
      });
      return unwrapApiData<ReadingPassageContent>(res);
    },
  });
}

export function useWritingTask(setId?: string, task: 1 | 2 = 1) {
  return useQuery({
    queryKey: ['ielts', 'writing', setId, task],
    enabled: Boolean(setId),
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('sets', String(setId), 'content'), {
        params: { skill: 'writing', task },
      });
      return unwrapApiData<WritingTaskContent>(res);
    },
  });
}

export function useSpeakingPart(setId?: string, part = 1) {
  return useQuery({
    queryKey: ['ielts', 'speaking', setId, part],
    enabled: Boolean(setId),
    queryFn: async () => {
      const res = await apiClient.get(ieltsPath('sets', String(setId), 'content'), {
        params: { skill: 'speaking', part },
      });
      return unwrapApiData<SpeakingPartContent>(res);
    },
  });
}
