import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import type {
  ListeningPartContent,
  ReadingPassageContent,
  SpeakingPartContent,
  WritingTaskContent,
} from '@qhxh/types';
import { unwrapApiData } from '../utils/apiResult';

export function useListeningPart(setId?: string, part = 1) {
  return useQuery({
    queryKey: ['ielts', 'listening', setId, part],
    enabled: Boolean(setId),
    queryFn: async () => {
      const res = await apiClient.get(`/question-banks/${setId}/listening`, { params: { part } });
      return unwrapApiData<ListeningPartContent>(res);
    },
  });
}

export function useReadingPassage(setId?: string, passage = 1) {
  return useQuery({
    queryKey: ['ielts', 'reading', setId, passage],
    enabled: Boolean(setId),
    queryFn: async () => {
      const res = await apiClient.get(`/question-banks/${setId}/reading`, {
        params: { passage },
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
      const res = await apiClient.get(`/question-banks/${setId}/writing`, { params: { task } });
      return unwrapApiData<WritingTaskContent>(res);
    },
  });
}

export function useSpeakingPart(setId?: string, part = 1) {
  return useQuery({
    queryKey: ['ielts', 'speaking', setId, part],
    enabled: Boolean(setId),
    queryFn: async () => {
      const res = await apiClient.get(`/question-banks/${setId}/speaking`, { params: { part } });
      return unwrapApiData<SpeakingPartContent>(res);
    },
  });
}
