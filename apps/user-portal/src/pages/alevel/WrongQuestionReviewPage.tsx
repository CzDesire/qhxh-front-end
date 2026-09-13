import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Card, Stack, Text, Thinking } from '@qhxh/ui';
import { AlevelEmpty, AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
import {
  useAlevelWrongQuestionDetail,
  useMasterAlevelWrongQuestion,
  useRetryAlevelWrongQuestion,
  useStartAlevelWrongReview,
} from '../../features/alevel/hooks/useWrongQuestions';
import { subjectLabel } from '../../features/alevel/utils/labels';
import '../../features/alevel/alevel.css';

type Option = { key: string; label: string };

function parseOptions(raw: unknown): Option[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, i) => {
    if (typeof item === 'string') return { key: item, label: item };
    if (item && typeof item === 'object') {
      const o = item as { key?: string; label?: string };
      const key = String(o.key ?? String.fromCharCode(65 + i));
      return { key, label: String(o.label ?? key) };
    }
    return { key: String(item), label: String(item) };
  });
}

export default function AlevelWrongQuestionReviewPage() {
  const { wqId = '' } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useAlevelWrongQuestionDetail(wqId);
  const retry = useRetryAlevelWrongQuestion();
  const master = useMasterAlevelWrongQuestion();
  const startReview = useStartAlevelWrongReview();
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<{
    correct: boolean;
    message?: string;
    explanation?: string;
  } | null>(null);
  const startedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!wqId || startedRef.current === wqId) return;
    startedRef.current = wqId;
    startReview.mutate(wqId);
  }, [wqId, startReview]);

  if (isLoading) return <Thinking variant="page" label="加载错题…" />;
  if (!data) {
    return (
      <AlevelPageShell>
        <AlevelEmpty
          kicker="错题集"
          title="错题不存在"
          description="记录可能已失效。"
          action={
            <button
              type="button"
              className="shell-cta shell-cta-sm"
              onClick={() => navigate('/alevel/wrong-questions')}
            >
              返回错题集
            </button>
          }
        />
      </AlevelPageShell>
    );
  }

  const options = parseOptions(data.optionsJson);
  const retryable = Boolean(data.retryable);

  const handleRetry = async () => {
    const res = await retry.mutateAsync({ wqId, userAnswer: answer });
    setResult(res);
  };

  return (
    <AlevelPageShell maxWidth={800}>
      <Text type="supporting">
        <Link to="/alevel/wrong-questions" className="shell-link">
          错题集
        </Link>
        {' / '}
        {retryable ? '重做' : '复盘'}
      </Text>
      <h1 className="shell-display">{data.questionNo ? `Q${data.questionNo}` : '错题'} 复盘</h1>
      <Text type="supporting">
        {data.subject ? subjectLabel(data.subject) : 'A-Level'}
        {data.paperTitle ? ` · ${data.paperTitle}` : ''}
        {data.score != null && data.maxScore != null
          ? ` · 上次 ${data.score}/${data.maxScore}`
          : ''}
      </Text>

      <Card padding={4} className="alevel-panel">
        <Stack gap={3}>
          {(data.stemImageUrls ?? []).length > 0 ? (
            <Stack gap={2}>
              {(data.stemImageUrls ?? []).map((url, i) => (
                <img
                  key={`${url}-${i}`}
                  src={url}
                  alt={`题干切图 ${i + 1}`}
                  style={{
                    width: '100%',
                    maxHeight: 640,
                    objectFit: 'contain',
                    background: 'var(--shell-surface, #ffffff)',
                    borderRadius: 'var(--shell-radius, 4px)',
                    border: '1px solid var(--shell-hairline-strong, #00000014)',
                  }}
                />
              ))}
            </Stack>
          ) : (
            <Text type="body" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
              {data.stem || '（无题干文本）'}
            </Text>
          )}
        </Stack>
      </Card>

      {data.userAnswer ? (
        <Card padding={4} className="alevel-panel">
          <Text type="label" color="secondary">
            你上次的作答
          </Text>
          <Text type="body" style={{ whiteSpace: 'pre-wrap', marginTop: 8 }}>
            {String(data.userAnswer)}
          </Text>
        </Card>
      ) : null}

      {data.lastComment ? (
        <Card padding={4} className="alevel-panel">
          <Text type="label" color="secondary">
            上次评语
          </Text>
          <Text type="body" style={{ whiteSpace: 'pre-wrap', marginTop: 8, lineHeight: 1.6 }}>
            {data.lastComment}
          </Text>
        </Card>
      ) : null}

      {!data.msLocked && (data.msImageUrls ?? []).length > 0 ? (
        <Card padding={4} className="alevel-panel">
          <Text type="label" color="secondary">
            Mark Scheme 切图
          </Text>
          <Stack gap={2} style={{ marginTop: 8 }}>
            {(data.msImageUrls ?? []).map((url, i) => (
              <img
                key={`${url}-ms-${i}`}
                src={url}
                alt={`细则 ${i + 1}`}
                style={{
                  width: '100%',
                  maxHeight: 480,
                  objectFit: 'contain',
                  background: 'var(--shell-surface, #ffffff)',
                  borderRadius: 'var(--shell-radius, 4px)',
                  border: '1px solid var(--shell-hairline-strong, #00000014)',
                }}
              />
            ))}
          </Stack>
        </Card>
      ) : data.msLocked ? (
        <Text type="supporting" color="secondary">
          交卷并解锁 Mark Scheme 后可在此查看细则切图。
        </Text>
      ) : null}

      {data.referenceAnswer ? (
        <Card padding={4} className="alevel-panel">
          <Text type="label" color="secondary">
            参考答案
          </Text>
          <Text type="body" style={{ whiteSpace: 'pre-wrap', marginTop: 8 }}>
            {data.referenceAnswer}
          </Text>
        </Card>
      ) : null}

      {retryable ? (
        <Card padding={4} className="alevel-panel">
          <Stack gap={3}>
            <Text type="label" weight="medium">
              再做一次
            </Text>
            {options.length > 0 ? (
              <Stack gap={2}>
                {options.map((opt) => (
                  <label key={opt.key} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      type="radio"
                      name="retry-opt"
                      checked={answer === opt.key}
                      onChange={() => setAnswer(opt.key)}
                    />
                    <Text type="body">
                      {opt.key}. {opt.label}
                    </Text>
                  </label>
                ))}
              </Stack>
            ) : (
              <textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                rows={4}
                placeholder="输入答案"
                className="alevel-textarea"
              />
            )}
            <button
              type="button"
              className="shell-cta"
              onClick={() => void handleRetry()}
              disabled={!answer}
            >
              提交
            </button>
            {result && (
              <Text type="body" className={result.correct ? 'alevel-ok' : 'alevel-danger'}>
                {result.message || (result.correct ? '回答正确' : '回答错误')}
                {result.explanation ? ` · ${result.explanation}` : ''}
              </Text>
            )}
          </Stack>
        </Card>
      ) : (
        <Text type="supporting" color="secondary">
          本题为解答/试卷切图题，对照细则复盘后请手动标记掌握。
        </Text>
      )}

      <Stack direction="horizontal" gap={2}>
        <button
          type="button"
          className={data.status === 'mastered' ? 'shell-cta shell-cta-ghost' : 'shell-cta'}
          onClick={() => master.mutate({ wqId, mastered: data.status !== 'mastered' })}
        >
          {data.status === 'mastered' ? '取消掌握' : '标记掌握'}
        </button>
        <button
          type="button"
          className="shell-cta shell-cta-ghost"
          onClick={() => navigate('/alevel/wrong-questions')}
        >
          返回列表
        </button>
      </Stack>
    </AlevelPageShell>
  );
}
