import { useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchExamReadiness, publishExamSet, type ExamPublishTarget } from '../api/ieltsExamAdmin';

/** 上架清单与四个目标。口语失败是否挡住 ready 只看服务端 applied。 */
export function useIeltsExamPublish(setId: number) {
  const qc = useQueryClient();
  const readiness = useMutation({
    mutationFn: () => fetchExamReadiness(setId),
  });
  const publish = useMutation({
    mutationFn: (target: ExamPublishTarget) => publishExamSet(setId, target),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'ielts-sets'] });
    },
  });
  return { readiness, publish };
}
