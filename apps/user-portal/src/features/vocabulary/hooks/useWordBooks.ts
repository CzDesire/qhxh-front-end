import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import type { WordBookDto } from '@qhxh/types';

const FALLBACK_BOOKS: WordBookDto[] = [
  { id: 1, name: '雅思核心词汇 5000', wordCount: 5000 },
  { id: 2, name: '剑桥雅思高频词', wordCount: 1200 },
  { id: 3, name: '学术场景词汇', wordCount: 800 },
];

export function useWordBooks() {
  return useQuery<WordBookDto[]>({
    queryKey: ['vocabulary', 'books'],
    queryFn: async () => {
      try {
        const res = await apiClient.get('/vocabulary/books');
        const payload = (res as { data?: { rows?: WordBookDto[] }; rows?: WordBookDto[] }) ?? {};
        const rows = payload.data?.rows ?? payload.rows;
        return rows?.length ? rows : FALLBACK_BOOKS;
      } catch {
        return FALLBACK_BOOKS;
      }
    },
    initialData: FALLBACK_BOOKS,
  });
}
