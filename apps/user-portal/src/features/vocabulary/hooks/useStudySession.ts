import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import type { WordDto, StudyRate } from '@qhxh/types';

export function useStudySession(bookId: number) {
  const qc = useQueryClient();
  const [index, setIndex] = useState(0);

  const { data: words = [], isLoading } = useQuery<WordDto[]>({
    queryKey: ['vocabulary', 'study', bookId],
    queryFn: async () => {
      const res = await apiClient.get(`/vocabulary/books/${bookId}/words`);
      return res.data.rows;
    },
  });

  const rate = useMutation({
    mutationFn: async (payload: { wordId: number; level: StudyRate }) => {
      const res = await apiClient.post('/vocabulary/mastery', payload);
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['vocabulary', 'review'] }),
  });

  const currentWord = words[index];
  const hasNext = index < words.length - 1;

  const handleRate = async (level: StudyRate) => {
    if (!currentWord) return;
    await rate.mutateAsync({ wordId: currentWord.id, level });
    if (hasNext) setIndex((i) => i + 1);
  };

  return {
    currentWord,
    isLoading,
    hasNext,
    handleRate,
    progress: words.length > 0 ? ((index + 1) / words.length) * 100 : 0,
  };
}
