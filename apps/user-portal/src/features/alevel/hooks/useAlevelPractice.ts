import { useCallback, useEffect, useMemo, useState } from 'react';
import { alevelPath } from '@qhxh/config';
import { useQuery } from '@tanstack/react-query';
import type { AlevelPaperDto } from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { getAlevelPaper } from '../../../mocks/alevel-data';
import { unwrapApiData } from '../utils/apiResult';

function draftKey(paperId: number) {
  return `alevel_draft_${paperId}`;
}

/** 将后端 paperDetail 规范化为前端 AlevelPaperDto */
function normalizePaper(raw: Record<string, unknown>): AlevelPaperDto | null {
  if (!raw || raw.id == null) return null;
  const questions = Array.isArray(raw.questions) ? raw.questions : [];
  return {
    id: Number(raw.id),
    title: String(raw.title ?? ''),
    subject: (raw.subject as AlevelPaperDto['subject']) ?? 'math',
    year: Number(raw.year ?? new Date().getFullYear()),
    season: (raw.season as AlevelPaperDto['season']) ?? 'summer',
    paperNumber: String(raw.paperNumber ?? ''),
    allowsImageAnswer: Boolean(raw.allowsImageAnswer ?? true),
    questions: questions as AlevelPaperDto['questions'],
    durationSeconds: Number(raw.durationSeconds ?? 5400),
    totalScore: Number(raw.totalScore ?? 0),
    difficulty: Number(raw.difficulty ?? 3),
    isFree: Boolean(raw.isFree),
    questionCount: Number(raw.questionCount ?? questions.length),
    knowledgePoints: Array.isArray(raw.knowledgePoints) ? (raw.knowledgePoints as string[]) : [],
  };
}

export function useAlevelPractice(paperId: number) {
  const {
    data: paper,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['alevel', 'paper', paperId],
    queryFn: async (): Promise<AlevelPaperDto> => {
      try {
        const res = await apiClient.get(alevelPath('papers', paperId));
        const data = unwrapApiData<Record<string, unknown>>(res);
        if (data && !data.locked) {
          const normalized = normalizePaper(data);
          if (normalized?.questions?.length) return normalized;
        }
      } catch {
        // fall through
      }
      const fallback = getAlevelPaper(paperId);
      if (!fallback) throw new Error('套题不存在');
      return fallback;
    },
    enabled: Number.isFinite(paperId) && paperId > 0,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const [answers, setAnswers] = useState<Record<number, unknown>>({});
  const [answerImages, setAnswerImagesState] = useState<Record<number, string[]>>({});
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!paperId) return;
    try {
      const raw = localStorage.getItem(draftKey(paperId));
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        answers?: Record<number, unknown>;
        answerImages?: Record<number, string[]>;
        flagged?: number[];
        currentIndex?: number;
      };
      if (parsed.answers) setAnswers(parsed.answers);
      if (parsed.answerImages) setAnswerImagesState(parsed.answerImages);
      if (parsed.flagged) setFlagged(new Set(parsed.flagged));
      if (typeof parsed.currentIndex === 'number') setCurrentIndex(parsed.currentIndex);
    } catch {
      // ignore corrupt draft
    }
  }, [paperId]);

  useEffect(() => {
    if (!paperId) return;
    const timer = window.setTimeout(() => {
      localStorage.setItem(
        draftKey(paperId),
        JSON.stringify({
          answers,
          answerImages,
          flagged: Array.from(flagged),
          currentIndex,
        }),
      );
    }, 500);
    return () => window.clearTimeout(timer);
  }, [paperId, answers, answerImages, flagged, currentIndex]);

  const setAnswer = useCallback((questionId: number, value: unknown) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }, []);

  const setAnswerImages = useCallback((questionId: number, urls: string[]) => {
    setAnswerImagesState((prev) => ({ ...prev, [questionId]: urls }));
  }, []);

  const toggleFlag = useCallback((questionId: number) => {
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  }, []);

  const clearDraft = useCallback(() => {
    localStorage.removeItem(draftKey(paperId));
  }, [paperId]);

  const questions = useMemo(() => paper?.questions ?? [], [paper?.questions]);
  const currentQuestion = questions[currentIndex] ?? questions[0];

  const progress = useMemo(() => {
    const total = questions.length;
    const answered = questions.filter((q) => {
      const a = answers[q.id];
      if (a == null || a === '') return false;
      if (Array.isArray(a) && a.length === 0) return false;
      return true;
    }).length;
    return { total, answered, flagged: flagged.size };
  }, [questions, answers, flagged]);

  return {
    paper,
    isLoading,
    error,
    answers,
    setAnswer,
    answerImages,
    setAnswerImages,
    flagged,
    toggleFlag,
    currentIndex,
    setCurrentIndex,
    currentQuestion,
    progress,
    clearDraft,
  };
}
