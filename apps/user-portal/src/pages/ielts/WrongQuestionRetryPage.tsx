import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Card, Heading, QuestionCard, Stack, Text, Thinking } from '@qhxh/ui';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import {
  useMasterWrongQuestion,
  useRetryWrongQuestion,
  useStartWrongQuestionReview,
  useWrongQuestionDetail,
} from '../../features/ielts/hooks/useWrongQuestions';
import '../../features/ielts/exam.css';

export default function WrongQuestionRetryPage() {
  const { wqId = '' } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useWrongQuestionDetail(wqId);
  const retry = useRetryWrongQuestion();
  const master = useMasterWrongQuestion();
  const startReview = useStartWrongQuestionReview();
  const [answer, setAnswer] = useState<unknown>('');
  const [result, setResult] = useState<{ correct: boolean; explanation?: string } | null>(null);
  const startedRef = useRef<string | null>(null);

  // Enter reviewing on mount (D14); idempotent on reviewing/mastered
  useEffect(() => {
    if (!wqId || startedRef.current === wqId) return;
    startedRef.current = wqId;
    startReview.mutate(wqId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fire once per wqId
  }, [wqId]);

  if (isLoading) return <Thinking variant="page" />;
  if (!data) {
    return (
      <IeltsPageShell>
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            错题
          </p>
          <h1 className="shell-display">错题不存在</h1>
          <p>这条错题可能已删除。</p>
          <Link to="/ielts/wrong-questions" className="shell-cta shell-cta-sm">
            返回错题集
          </Link>
        </div>
      </IeltsPageShell>
    );
  }

  const handleRetry = async () => {
    const res = await retry.mutateAsync({ wqId, answer });
    setResult(res);
  };

  return (
    <IeltsPageShell maxWidth={720}>
      <Text type="supporting">
        <Link to="/ielts/wrong-questions" className="shell-link">
          错题集
        </Link>
        {' / 重做'}
      </Text>
      <Heading level={1} className="shell-display">
        错题重做
      </Heading>
      <Text type="supporting">
        {IELTS_SUBJECT_LABELS[data.subject]} · {data.setId}
        {data.knowledgePoint ? ` · ${data.knowledgePoint}` : ''}
      </Text>

      <QuestionCard question={data.question} answer={answer} onChange={setAnswer} />

      {result && (
        <Card padding={4}>
          <Stack gap={2}>
            <Text
              type="large"
              weight="medium"
              className={result.correct ? 'exam-result-ok' : 'exam-result-bad'}
            >
              {result.correct ? '回答正确' : '回答错误'}
            </Text>
            <Text type="supporting">正确答案：{String(data.correctAnswer ?? '—')}</Text>
            {(result.explanation || data.explanation) && (
              <Text type="supporting">解析：{result.explanation || data.explanation}</Text>
            )}
          </Stack>
        </Card>
      )}

      <Stack direction="horizontal" gap={2}>
        <button
          type="button"
          className="shell-cta"
          onClick={handleRetry}
          disabled={retry.isPending}
        >
          {retry.isPending ? '提交中...' : '提交重做'}
        </button>
        <button
          type="button"
          className="shell-cta shell-cta-ghost"
          onClick={() => master.mutate({ wqId, mastered: true })}
        >
          标记掌握
        </button>
        <button
          type="button"
          className="shell-cta shell-cta-ghost"
          onClick={() => navigate('/ielts/wrong-questions')}
        >
          返回列表
        </button>
      </Stack>
    </IeltsPageShell>
  );
}
