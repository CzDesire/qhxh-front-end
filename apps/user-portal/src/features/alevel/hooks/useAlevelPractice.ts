import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import type { AlevelPaperDto } from '@qhxh/types';

export function useAlevelPractice(paperId: number) {
  const { data: paper, isLoading } = useQuery<AlevelPaperDto>({
    queryKey: ['alevel', 'paper', paperId],
    queryFn: async () => {
      const res = await apiClient.get(`/alevel/papers/${paperId}`);
      return res.data;
    },
  });

  const [answers, setAnswers] = useState<Record<number, unknown>>({});
  const setAnswer = (questionId: number, value: unknown) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  return { paper, isLoading, answers, setAnswer };
}
