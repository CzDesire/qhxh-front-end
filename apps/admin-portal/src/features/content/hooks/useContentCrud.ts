import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../lib/api';
import {
  createMock,
  deleteMock,
  getMockById,
  getMockList,
  updateMock,
} from '../mocks/adminMockData';

/**
 * 管理端内容 API 前缀（绝对 path，与 materials/user 一致）。
 * 拦截器已 unwrap R 的 data 字段，queryFn 收到的是业务 payload。
 */
export function adminPath(...parts: (string | number)[]) {
  return `/api/v1/admin/${parts.map(String).join('/')}`;
}

/**
 * 前端历史 resource 名 → 后端真实 path（兼容别名已在后端挂载，此处统一规范路径）
 */
const RESOURCE_ALIASES: Record<string, string> = {
  carousel: 'carousels',
  schedule: 'schedules',
};

export function resolveAdminResource(resource: string): string {
  return RESOURCE_ALIASES[resource] || resource;
}

function unwrapList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === 'object') {
    const p = payload as { rows?: T[]; data?: T[] };
    if (Array.isArray(p.rows)) return p.rows;
    if (Array.isArray(p.data)) return p.data;
  }
  return [];
}

/** 仅当显式开启 VITE_ADMIN_CONTENT_MOCK=true 时才允许 mock 降级（避免误以为已入库） */
function allowContentMock(): boolean {
  return import.meta.env.DEV && import.meta.env.VITE_ADMIN_CONTENT_MOCK === 'true';
}

/**
 * 通用内容 CRUD。
 * 优先请求 `/api/v1/admin/{resource}`；仅 DEV + VITE_ADMIN_CONTENT_MOCK=true 时降级 Mock。
 */
export function useContentCrud<T extends { id: number }>(
  resource: string,
  options?: { pageSize?: number },
) {
  const qc = useQueryClient();
  const apiResource = resolveAdminResource(resource);
  const key = ['admin', apiResource];
  const pageSize = options?.pageSize ?? 200;

  const list = useQuery<T[]>({
    queryKey: key,
    queryFn: async () => {
      try {
        const res = await apiClient.get(adminPath(apiResource), {
          params: { pageNum: 1, pageSize },
        });
        const rows = unwrapList<T>(res);
        if (
          rows.length ||
          Array.isArray(res) ||
          (res &&
            typeof res === 'object' &&
            ('rows' in (res as object) || 'total' in (res as object)))
        ) {
          return rows;
        }
        // 空列表也是成功响应，不要 mock 顶替
        return rows;
      } catch (err) {
        if (allowContentMock()) {
          return getMockList<T>(resource);
        }
        throw err;
      }
    },
  });

  const create = useMutation({
    mutationFn: async (payload: Partial<T>) => {
      try {
        return await apiClient.post(adminPath(apiResource), payload);
      } catch (err) {
        if (allowContentMock()) {
          return createMock<T>(resource, payload);
        }
        throw err;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  const update = useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: Partial<T> }) => {
      try {
        return await apiClient.put(adminPath(apiResource, id), payload);
      } catch (err) {
        if (allowContentMock()) {
          return updateMock<T>(resource, id, payload);
        }
        throw err;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  const remove = useMutation({
    mutationFn: async (id: number) => {
      try {
        return await apiClient.delete(adminPath(apiResource, id));
      } catch (err) {
        if (allowContentMock()) {
          deleteMock(resource, id);
          return true;
        }
        throw err;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  return { list, create, update, remove };
}

export function useContentDetail<T extends { id: number }>(resource: string, id?: number) {
  const apiResource = resolveAdminResource(resource);
  return useQuery<T | undefined>({
    queryKey: ['admin', apiResource, id],
    enabled: Boolean(id),
    queryFn: async () => {
      try {
        // 多数资源无独立 GET /:id，从列表投影
        const res = await apiClient.get(adminPath(apiResource), {
          params: { pageNum: 1, pageSize: 200 },
        });
        const rows = unwrapList<T>(res);
        return rows.find((r) => Number(r.id) === Number(id));
      } catch (err) {
        if (allowContentMock()) {
          return getMockById<T>(resource, id!);
        }
        throw err;
      }
    },
  });
}

/** 词书单词列表 */
export function useWordList(bookId?: number) {
  return useQuery({
    queryKey: ['admin', 'word-books', bookId, 'words'],
    enabled: Boolean(bookId),
    queryFn: async () => {
      const res = await apiClient.get(adminPath('word-books', bookId!, 'words'));
      return unwrapList<{
        id: number;
        bookId?: number;
        word: string;
        phonetic?: string;
        meaning?: string;
        definition?: string;
        example?: string;
        exampleZh?: string;
        audioUrl?: string;
        pos?: string;
        topic?: string;
        band?: string;
        collocations?: string;
        synonyms?: string;
        sortOrder?: number;
      }>(res).map((w) => ({
        ...w,
        definition: w.definition ?? w.meaning ?? '',
      }));
    },
  });
}

export function useWordMutations(bookId?: number) {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'word-books', bookId, 'words'] });
    qc.invalidateQueries({ queryKey: ['admin', 'word-books'] });
  };

  const addWord = useMutation({
    mutationFn: async (payload: {
      word: string;
      phonetic?: string;
      meaning: string;
      example?: string;
      pos?: string;
      audioUrl?: string;
    }) => apiClient.post(adminPath('word-books', bookId!, 'words'), payload),
    onSuccess: invalidate,
  });

  const removeWord = useMutation({
    mutationFn: async (wordId: number) =>
      apiClient.delete(adminPath('word-books', bookId!, 'words', wordId)),
    onSuccess: invalidate,
  });

  const importCsv = useMutation({
    mutationFn: async (csv: string) =>
      apiClient.post(adminPath('word-books', bookId!, 'words', 'import'), { csv }),
    onSuccess: invalidate,
  });

  const fetchTemplate = useMutation({
    mutationFn: async () => {
      const res = await apiClient.get(adminPath('word-books', 'import-template'));
      return res as { filename?: string; csv?: string };
    },
  });

  return { addWord, removeWord, importCsv, fetchTemplate };
}
