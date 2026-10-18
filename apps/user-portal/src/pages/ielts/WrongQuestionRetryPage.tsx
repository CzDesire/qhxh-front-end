import { useEffect, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Card, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { formatExamAnswer } from '../../features/ielts/exam/display';
import {
  useMasterWrongQuestion,
  useStartWrongQuestionReview,
  useWrongQuestionDetail,
} from '../../features/ielts/hooks/useWrongQuestions';
import '../../features/ielts/exam.css';

export default function WrongQuestionRetryPage() {
  const { wqId = '' } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useWrongQuestionDetail(wqId);
  const master = useMasterWrongQuestion();
  const startReview = useStartWrongQuestionReview();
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

  return (
    <IeltsPageShell maxWidth={720}>
      <Text type="supporting">
        <Link to="/ielts/wrong-questions" className="shell-link">
          错题集
        </Link>
        {' / 查看解析'}
      </Text>
      <Heading level={1} className="shell-display">
        查看解析
      </Heading>
      <Text type="supporting">
        {IELTS_SUBJECT_LABELS[data.subject]} · {data.setId}
        {data.knowledgePoint ? ` · ${data.knowledgePoint}` : ''}
      </Text>

      <Card padding={4}>
        <Stack gap={2}>
          <Text type="label" color="secondary">
            题干
          </Text>
          <Text type="body">{data.stem}</Text>
          {data.question?.content?.text && data.question.content.text !== data.stem ? (
            <Text type="body">{data.question.content.text}</Text>
          ) : null}
          <Text type="label" color="secondary">
            学生答案
          </Text>
          <Text type="body">{formatExamAnswer(data.userAnswer)}</Text>
          <Text type="label" color="secondary">
            标准答案
          </Text>
          <Text type="body">{formatExamAnswer(data.correctAnswer)}</Text>
          <Text type="label" color="secondary">
            解析
          </Text>
          <Text type="body">{data.explanation?.trim() ? data.explanation : '暂无解析'}</Text>
        </Stack>
      </Card>

      <Stack direction="horizontal" gap={2}>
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
