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

function normalizeListItem(raw: Record<string, unknown>): AlevelPaperListItem {
  return {
    id: Number(raw.id),
    title: String(raw.title ?? ''),
    subject: (raw.subject as AlevelPaperListItem['subject']) ?? 'math',
    year: Number(raw.year ?? 0),
    season: (raw.season as AlevelPaperListItem['season']) ?? 'summer',
    paperNumber: String(raw.paperNumber ?? ''),
    allowsImageAnswer: Boolean(raw.allowsImageAnswer ?? true),
    durationSeconds: Number(raw.durationSeconds ?? 5400),
    totalScore: Number(raw.totalScore ?? 0),
    difficulty: Number(raw.difficulty ?? 3),
    isFree: Boolean(raw.isFree),
    practiced: Boolean(raw.practiced),
    lastScore: raw.lastScore != null ? Number(raw.lastScore) : undefined,
    questionCount: Number(raw.questionCount ?? 0),
    knowledgePoints: Array.isArray(raw.knowledgePoints) ? (raw.knowledgePoints as string[]) : [],
  };
}

export function useAlevelPapers(query: AlevelPaperQuery = {}) {
  return useQuery({
    queryKey: ['alevel', 'papers', query],
    queryFn: async (): Promise<PaperListResult> => {
      try {
        const res = await apiClient.get('/alevel/papers', { params: query });
        const data = unwrapApiData<PaperListResult | Record<string, unknown>[]>(res);
        // 后端直接返回数组
        if (Array.isArray(data) && data.length > 0) {
          let rows = data.map((r) => normalizeListItem(r as Record<string, unknown>));
          if (query.subject) rows = rows.filter((r) => r.subject === query.subject);
          if (query.freeOnly) rows = rows.filter((r) => r.isFree);
          if (query.keyword) {
            const kw = query.keyword.toLowerCase();
            rows = rows.filter((r) => r.title.toLowerCase().includes(kw));
          }
          const page = query.page ?? 1;
          const pageSize = query.pageSize ?? 20;
          const start = (page - 1) * pageSize;
          return {
            rows: rows.slice(start, start + pageSize),
            total: rows.length,
            page,
            pageSize,
          };
        }
        if (
          data &&
          !Array.isArray(data) &&
          Array.isArray((data as PaperListResult).rows) &&
          (data as PaperListResult).rows.length
        ) {
          return data as PaperListResult;
        }
        return fallbackPapers(query);
      } catch {
        return fallbackPapers(query);
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
