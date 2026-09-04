import { useQuery } from '@tanstack/react-query';
import { featureFlags, ieltsPath } from '@qhxh/config';
import type { IeltsSetListItem, PracticeStats, QuestionBankFilters } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { filterSets, MOCK_PRACTICE_STATS, MOCK_SETS } from '../../../mocks/ielts-data';
import { unwrapApiData } from '../utils/apiResult';
import { asNumber, normalizeSetListItem } from '../utils/score';

export interface SetListQuery {
  year?: string;
  month?: string;
  subject?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

type SetListResult = {
  rows: IeltsSetListItem[];
  total: number;
  pageNum: number;
  pageSize: number;
};

function allowMockFallback(): boolean {
  return Boolean(import.meta.env.DEV && featureFlags.ieltsMockFallback);
}

function fallbackSetList(query: SetListQuery): SetListResult {
  return filterSets({
    year: query.year,
    month: query.month,
    subject: query.subject,
    keyword: query.keyword,
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 20,
  });
}

function fallbackFilters(): QuestionBankFilters {
  const years = Array.from(new Set(MOCK_SETS.map((s) => Number(s.date.slice(0, 4))))).sort(
    (a, b) => b - a,
  );
  return { years, months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] };
}

/**
 * 套题列表。路径：GET /api/v1/ielts/sets
 * 仅当 DEV + VITE_IELTS_MOCK_FALLBACK=true 时接口失败才回退本地 mock。
 */
export function useIeltsSets(query: SetListQuery) {
  return useQuery({
    queryKey: ['ielts', 'sets', query],
    queryFn: async (): Promise<SetListResult> => {
      try {
        const res = await apiClient.get(ieltsPath('sets'), { params: query });
        const data = unwrapApiData<SetListResult>(res);
        if (data?.rows) {
          return { ...data, rows: data.rows.map(normalizeSetListItem) };
        }
        if (allowMockFallback()) return fallbackSetList(query);
        return { rows: [], total: 0, pageNum: query.page ?? 1, pageSize: query.pageSize ?? 20 };
      } catch (err) {
        if (allowMockFallback()) return fallbackSetList(query);
        throw err;
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useIeltsFilters() {
  return useQuery({
    queryKey: ['ielts', 'filters'],
    queryFn: async (): Promise<QuestionBankFilters> => {
      try {
        const res = await apiClient.get(ieltsPath('sets', 'filters'));
        const data = unwrapApiData<QuestionBankFilters>(res);
        if (data?.years) return data;
        if (allowMockFallback()) return fallbackFilters();
        return { years: [], months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] };
      } catch (err) {
        if (allowMockFallback()) return fallbackFilters();
        throw err;
      }
    },
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}

export function usePracticeStats(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['ielts', 'practice-stats'],
    enabled: options?.enabled ?? true,
    queryFn: async (): Promise<PracticeStats> => {
      try {
        const res = await apiClient.get(ieltsPath('practice', 'stats'));
        const data = unwrapApiData<PracticeStats>(res);
        if (data && typeof data.totalSets === 'number') {
          return {
            ...data,
            averageScore: asNumber(data.averageScore) ?? undefined,
          };
        }
        if (allowMockFallback()) return MOCK_PRACTICE_STATS;
        return {
          totalSets: 0,
          weekPracticeCount: 0,
          streakDays: 0,
        };
      } catch (err) {
        if (allowMockFallback()) return MOCK_PRACTICE_STATS;
        throw err;
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
