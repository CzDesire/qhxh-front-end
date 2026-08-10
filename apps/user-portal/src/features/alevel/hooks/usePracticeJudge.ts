import { useCallback, useRef, useState } from 'react';
import { alevelPath } from '@qhxh/config';
import { useMutation } from '@tanstack/react-query';
import type {
  AiJudgeResult,
  AlevelPaperSubmitRequest,
  AlevelPaperSubmitResult,
  AlevelQuestionKind,
  PracticeJudgeRequest,
} from '@qhxh/types';
import { apiClient } from '../../../lib/api';
import { unwrapApiData } from '../utils/apiResult';

export type QuestionJudgeState =
  | 'idle'
  | 'answering'
  | 'submitting'
  | 'scored'
  | 'explaining'
  | 'explained'
  | 'thinking'
  | 'judged'
  | 'manual_review'
  | 'error';

function mapUiTypeToKind(type?: string, alevelKind?: string): AlevelQuestionKind {
  if (
    alevelKind === 'choice' ||
    alevelKind === 'fill' ||
    alevelKind === 'essay' ||
    alevelKind === 'proof'
  ) {
    return alevelKind;
  }
  if (type === 'single_choice' || type === 'multiple_choice') return 'choice';
  if (type === 'fill_blank') return 'fill';
  if (type === 'proof') return 'proof';
  return 'essay';
}

function isObjectiveKind(kind: AlevelQuestionKind) {
  return kind === 'choice' || kind === 'fill';
}

export function usePracticeJudge() {
  const [results, setResults] = useState<Record<number, AiJudgeResult>>({});
  const [states, setStates] = useState<Record<number, QuestionJudgeState>>({});
  const [errorMap, setErrorMap] = useState<Record<number, string>>({});
  const lastSubmitAt = useRef<Record<number, number>>({});

  const setState = useCallback((qid: number, state: QuestionJudgeState) => {
    setStates((prev) => ({ ...prev, [qid]: state }));
  }, []);

  const judgeMutation = useMutation({
    mutationFn: async (payload: PracticeJudgeRequest) => {
      const res = await apiClient.post(alevelPath('practice', 'judge'), payload);
      return unwrapApiData<AiJudgeResult>(res);
    },
  });

  const judgeQuestion = useCallback(
    async (opts: {
      questionId: number;
      questionType?: string;
      alevelKind?: string;
      subtype?: PracticeJudgeRequest['subtype'];
      userAnswer: unknown;
      answerImages?: string[];
      paperId?: number;
      practiceRecordId?: number;
      /** 客观题是否拉取 AI 解析 */
      withExplanation?: boolean;
    }) => {
      const kind = mapUiTypeToKind(opts.questionType, opts.alevelKind);
      const qid = opts.questionId;
      const now = Date.now();
      if (lastSubmitAt.current[qid] && now - lastSubmitAt.current[qid] < 5000) {
        return results[qid];
      }
      lastSubmitAt.current[qid] = now;

      const empty =
        opts.userAnswer == null ||
        opts.userAnswer === '' ||
        (Array.isArray(opts.userAnswer) && opts.userAnswer.length === 0);
      if (!isObjectiveKind(kind) && empty && !(opts.answerImages && opts.answerImages.length)) {
        setErrorMap((p) => ({ ...p, [qid]: '请先作答或上传手写图片' }));
        setState(qid, 'error');
        throw new Error('请先作答或上传手写图片');
      }

      setState(qid, isObjectiveKind(kind) ? 'submitting' : 'thinking');
      setErrorMap((p) => {
        const next = { ...p };
        delete next[qid];
        return next;
      });

      try {
        const payload: PracticeJudgeRequest = {
          questionId: qid,
          questionType: kind,
          subtype: opts.subtype,
          userAnswer: opts.userAnswer ?? '',
          answerImages: opts.answerImages,
          paperId: opts.paperId,
          practiceRecordId: opts.practiceRecordId,
          mode: isObjectiveKind(kind) ? (opts.withExplanation ? 'full' : 'score_only') : 'full',
        };
        const data = await judgeMutation.mutateAsync(payload);
        setResults((prev) => ({ ...prev, [qid]: data }));
        if (data.status === 'manual_review' || data.manualReview) {
          setState(qid, 'manual_review');
        } else if (data.judgeMode === 'rule' || data.judgeMode === 'hybrid') {
          setState(qid, data.explanation ? 'explained' : 'scored');
        } else {
          setState(qid, 'judged');
        }
        return data;
      } catch (e) {
        const msg = e instanceof Error ? e.message : '研判失败';
        setErrorMap((p) => ({ ...p, [qid]: msg }));
        setState(qid, 'error');
        throw e;
      }
    },
    [judgeMutation, results, setState],
  );

  const explainObjective = useCallback(
    async (opts: {
      questionId: number;
      questionType?: string;
      alevelKind?: string;
      userAnswer: unknown;
      paperId?: number;
      practiceRecordId?: number;
    }) => {
      setState(opts.questionId, 'explaining');
      return judgeQuestion({ ...opts, withExplanation: true });
    },
    [judgeQuestion, setState],
  );

  const submitPaper = useMutation({
    mutationFn: async (payload: AlevelPaperSubmitRequest) => {
      const res = await apiClient.post(alevelPath('submit'), payload);
      return unwrapApiData<AlevelPaperSubmitResult>(res);
    },
  });

  const clearResults = useCallback(() => {
    setResults({});
    setStates({});
    setErrorMap({});
  }, []);

  return {
    results,
    states,
    errorMap,
    judgeQuestion,
    explainObjective,
    submitPaper,
    clearResults,
    isJudging: judgeMutation.isPending,
    isSubmittingPaper: submitPaper.isPending,
    mapUiTypeToKind,
    isObjectiveKind,
  };
}
