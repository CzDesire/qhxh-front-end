import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import type { PaperDto } from '@qhxh/types';

export function usePractice(paperId: number) {
  const { data: paper, isLoading } = useQuery<PaperDto>({
    queryKey: ['ielts', 'paper', paperId],
    queryFn: async () => {
      const res = await apiClient.get(`/ielts/papers/${paperId}`);
      return res.data;
    },
  });

  const [answers, setAnswers] = useState<Record<number, unknown>>({});
  const setAnswer = (questionId: number, value: unknown) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  return { paper, isLoading, answers, setAnswer };
}
