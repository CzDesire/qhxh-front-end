import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import type { IeltsSetListItem, PracticeStats, QuestionBankFilters } from '@qhxh/types';
import {
  filterSets,
  MOCK_PRACTICE_STATS,
  MOCK_SETS,
} from '../../../mocks/ielts-data';
import { unwrapApiData } from '../utils/apiResult';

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
 * 后端未就绪或返回空列表时，回退到本地 mock（与首页/课程目录策略一致）。
 * 生产联调有真实数据后会优先使用接口结果。
 */
export function useIeltsSets(query: SetListQuery) {
  return useQuery({
    queryKey: ['ielts', 'sets', query],
    queryFn: async (): Promise<SetListResult> => {
      try {
        const res = await apiClient.get('/question-banks', { params: query });
        const data = unwrapApiData<SetListResult>(res);
        if (data?.rows?.length) return data;
        return fallbackSetList(query);
      } catch {
        return fallbackSetList(query);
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
        const res = await apiClient.get('/question-banks/filters');
        const data = unwrapApiData<QuestionBankFilters>(res);
        if (data?.years?.length) return data;
        return fallbackFilters();
      } catch {
        return fallbackFilters();
      }
    },
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}

export function usePracticeStats() {
  return useQuery({
    queryKey: ['ielts', 'practice-stats'],
    queryFn: async (): Promise<PracticeStats> => {
      try {
        const res = await apiClient.get('/practice/stats');
        const data = unwrapApiData<PracticeStats>(res);
        if (data && typeof data.totalSets === 'number') return data;
        return MOCK_PRACTICE_STATS;
      } catch {
        return MOCK_PRACTICE_STATS;
      }
    },
    // 与全局 5min 一致；统计非关键路径，避免频繁失效导致进页又转圈
    staleTime: 5 * 60 * 1000,
    // 失败快失败，别默认重试 3 次把「加载」拖成十几秒
    retry: 1,
  });
}
