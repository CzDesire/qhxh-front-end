import { useQuery } from '@tanstack/react-query';
import { alevelPath } from '@qhxh/config';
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
    primaryMode: (raw.primaryMode as AlevelPaperListItem['primaryMode']) || 'paper_task',
    examBoard: raw.examBoard != null ? String(raw.examBoard) : undefined,
    hasQuestionPaper: Boolean(raw.hasQuestionPaper),
    hasMarkScheme: Boolean(raw.hasMarkScheme),
    locked: Boolean(raw.locked),
  };
}

export function useAlevelPapers(query: AlevelPaperQuery = {}) {
  return useQuery({
    queryKey: ['alevel', 'papers', query],
    queryFn: async (): Promise<PaperListResult> => {
      const page = query.page ?? 1;
      const pageSize = query.pageSize ?? 20;
      try {
        const res = await apiClient.get(alevelPath('papers'), { params: query });
        const data = unwrapApiData<PaperListResult | Record<string, unknown>[]>(res);
        // 后端直接返回数组（含空数组：勿回退 mock，否则生产会显示假卷 id→「已下架」）
        if (Array.isArray(data)) {
          let rows = data.map((r) => normalizeListItem(r as Record<string, unknown>));
          if (query.subject) rows = rows.filter((r) => r.subject === query.subject);
          if (query.freeOnly) rows = rows.filter((r) => r.isFree);
          if (query.keyword) {
            const kw = query.keyword.toLowerCase();
            rows = rows.filter((r) => r.title.toLowerCase().includes(kw));
          }
          const start = (page - 1) * pageSize;
          return {
            rows: rows.slice(start, start + pageSize),
            total: rows.length,
            page,
            pageSize,
          };
        }
        if (data && !Array.isArray(data) && Array.isArray((data as PaperListResult).rows)) {
          return data as PaperListResult;
        }
        // 非预期结构：开发可 mock，生产返回空
        if (import.meta.env.DEV) return fallbackPapers(query);
        return { rows: [], total: 0, page, pageSize };
      } catch {
        if (import.meta.env.DEV) return fallbackPapers(query);
        throw new Error('加载真题列表失败');
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
