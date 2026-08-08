import { useQuery } from '@tanstack/react-query';
import { featureFlags, ieltsPath } from '@qhxh/config';
import type { WordBookDto } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../../ielts/utils/apiResult';

const FALLBACK_BOOKS: WordBookDto[] = [
  { id: 1, name: '雅思核心词汇 5000', wordCount: 5000 },
  { id: 2, name: '剑桥雅思高频词', wordCount: 1200 },
  { id: 3, name: '学术场景词汇', wordCount: 800 },
];

function allowVocabFallback(): boolean {
  return Boolean(import.meta.env.DEV && featureFlags.vocabFallback);
}

/** GET /api/v1/ielts/word-books — 无 DEV flag 时不静默 FALLBACK */
export function useWordBooks() {
  return useQuery<WordBookDto[]>({
    queryKey: ['vocabulary', 'books'],
    queryFn: async () => {
      try {
        const res = await apiClient.get(ieltsPath('word-books'));
        const data = unwrapApiData<{ rows?: WordBookDto[] } | WordBookDto[]>(res);
        if (Array.isArray(data)) return data;
        const rows = data?.rows;
        if (rows?.length) return rows;
        if (allowVocabFallback()) return FALLBACK_BOOKS;
        return rows ?? [];
      } catch (err) {
        if (allowVocabFallback()) return FALLBACK_BOOKS;
        throw err;
      }
    },
    ...(allowVocabFallback() ? { initialData: FALLBACK_BOOKS } : {}),
  });
}
