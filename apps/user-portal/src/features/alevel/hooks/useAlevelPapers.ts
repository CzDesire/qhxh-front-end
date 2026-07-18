import { useQuery } from '@tanstack/react-query';
import type { AlevelPaperListItem } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { filterAlevelPapers } from '../../../mocks/alevel-data';
import { unwrapApiData } from '../utils/apiResult';

export interface AlevelPaperQuery {
  subject?: string;
  year?: string;
  season?: string;
  keyword?: string;
  freeOnly?: boolean;
  page?: number;
  pageSize?: number;
}

type PaperListResult = {
  rows: AlevelPaperListItem[];
  total: number;
  page: number;
  pageSize: number;
};

function fallbackPapers(query: AlevelPaperQuery): PaperListResult {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  const filtered = filterAlevelPapers({
    subject: query.subject,
    year: query.year,
    season: query.season,
    keyword: query.keyword,
    freeOnly: query.freeOnly,
  });
  const start = (page - 1) * pageSize;
  return {
    rows: filtered.slice(start, start + pageSize),
    total: filtered.length,
    page,
    pageSize,
  };
}

export function useAlevelPapers(query: AlevelPaperQuery = {}) {
  return useQuery({
    queryKey: ['alevel', 'papers', query],
    queryFn: async (): Promise<PaperListResult> => {
      try {
        const res = await apiClient.get('/alevel/papers', { params: query });
        const data = unwrapApiData<PaperListResult>(res);
        if (data?.rows?.length) return data;
        return fallbackPapers(query);
      } catch {
        return fallbackPapers(query);
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
