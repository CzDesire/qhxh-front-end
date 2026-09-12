import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ieltsPath } from '@qhxh/config';
import type { WordDto, StudyRate } from '@qhxh/types';
import { BusinessError, UnauthorizedError } from '@qhxh/api';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../../ielts/utils/apiResult';

/** 后端可能返回 definition 或 meaning，统一成 WordDto */
function normalizeWord(raw: Record<string, unknown>): WordDto | null {
  const id = Number(raw.id ?? raw.wordId);
  const word = String(raw.word ?? '').trim();
  if (!Number.isFinite(id) || id <= 0 || !word) return null;
  const definition = String(raw.definition ?? raw.meaning ?? '').trim();
  return {
    id,
    word,
    phonetic: raw.phonetic != null ? String(raw.phonetic) : undefined,
    definition: definition || word,
    example: raw.example != null ? String(raw.example) : undefined,
    exampleZh: raw.exampleZh != null ? String(raw.exampleZh) : undefined,
    audioUrl: raw.audioUrl != null ? String(raw.audioUrl) : undefined,
    pos: raw.pos != null ? String(raw.pos) : undefined,
    collocations: raw.collocations != null ? String(raw.collocations) : undefined,
    synonyms: raw.synonyms != null ? String(raw.synonyms) : undefined,
    topic: raw.topic != null ? String(raw.topic) : undefined,
    band: raw.band != null ? String(raw.band) : undefined,
  };
}

function normalizeWordList(payload: unknown): WordDto[] {
  const data = unwrapApiData<unknown>(payload);
  let rows: unknown[] = [];
  if (Array.isArray(data)) rows = data;
  else if (data && typeof data === 'object') {
    const o = data as { rows?: unknown[]; list?: unknown[] };
    if (Array.isArray(o.rows)) rows = o.rows;
    else if (Array.isArray(o.list)) rows = o.list;
  }
  return rows
    .map((r) => (r && typeof r === 'object' ? normalizeWord(r as Record<string, unknown>) : null))
    .filter((w): w is WordDto => Boolean(w));
}

export type StudySessionErrorKind = 'auth' | 'forbidden' | 'empty' | 'network' | null;

export function useStudySession(bookId: number, mode: 'new' | 'review' = 'new') {
  const qc = useQueryClient();
  const [index, setIndex] = useState(0);

  const query = useQuery<WordDto[]>({
    queryKey: ['vocabulary', 'study', bookId, mode],
    queryFn: async () => {
      // 1) 优先队列（登录后个性化 due+new）
      try {
        const queueRes = await apiClient.get(ieltsPath('vocabulary', 'queue'), {
          params: { bookId },
        });
        const fromQueue = normalizeWordList(queueRes);
        if (fromQueue.length) return fromQueue;
      } catch (e) {
        // 未登录 / 无权限时回落词表
        if (!(e instanceof UnauthorizedError || e instanceof BusinessError)) {
          // keep trying books words
        }
      }

      // 2) 全量词表（现已公开只读）
      const res = await apiClient.get(ieltsPath('word-books', bookId, 'words'));
      const list = normalizeWordList(res);
      if (mode === 'review') {
        // 复习模式无 due 时返回空，由 UI 引导
        return list;
      }
      return list;
    },
    enabled: Number.isFinite(bookId) && bookId > 0,
    retry: 1,
  });

  const rate = useMutation({
    mutationFn: async (payload: { wordId: number; level: StudyRate }) => {
      const res = await apiClient.post(ieltsPath('vocabulary', 'review'), {
        wordId: payload.wordId,
        feedback: payload.level,
      });
      return unwrapApiData(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vocabulary', 'review'] });
      qc.invalidateQueries({ queryKey: ['vocabulary', 'stats'] });
      qc.invalidateQueries({ queryKey: ['vocabulary', 'study'] });
    },
  });

  const words = query.data ?? [];
  const currentWord = words[index];
  const hasNext = index < words.length - 1;

  const handleRate = async (level: StudyRate) => {
    if (!currentWord) return;
    await rate.mutateAsync({ wordId: currentWord.id, level });
    if (hasNext) {
      setIndex((i) => i + 1);
    } else {
      // 学完最后一词：推进到末尾外，触发完成态
      setIndex(words.length);
    }
  };

  let errorKind: StudySessionErrorKind = null;
  if (query.isError) {
    const err = query.error;
    if (err instanceof UnauthorizedError) errorKind = 'auth';
    else if (err instanceof BusinessError && err.code === 403) errorKind = 'forbidden';
    else errorKind = 'network';
  } else if (!query.isLoading && words.length === 0) {
    errorKind = 'empty';
  }

  const finished = !query.isLoading && words.length > 0 && index >= words.length;

  return {
    words,
    currentWord: finished ? undefined : currentWord,
    isLoading: query.isLoading,
    isError: query.isError,
    errorKind: finished ? null : errorKind,
    finished,
    hasNext,
    handleRate,
    isRating: rate.isPending,
    rateError: rate.error,
    progress: words.length > 0 ? (Math.min(index + 1, words.length) / words.length) * 100 : 0,
    total: words.length,
    index: Math.min(index, Math.max(words.length - 1, 0)),
    refetch: query.refetch,
  };
}
