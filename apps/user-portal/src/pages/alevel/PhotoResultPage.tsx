import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, Stack, Text, Thinking, Token } from '@qhxh/ui';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { AlevelEmpty, AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
import { usePhotoFeedback, usePhotoResult } from '../../features/alevel/hooks/usePhotoCorrection';
import { subjectLabel } from '../../features/alevel/utils/labels';
import '../../features/alevel/alevel.css';

export default function PhotoResultPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: result, isLoading } = usePhotoResult(id);
  const feedback = usePhotoFeedback(id || '');
  const [helpful, setHelpful] = useState<boolean | null>(null);
  const [comment, setComment] = useState('');
  const [sent, setSent] = useState(false);

  if (isLoading) return <Thinking variant="page" label="加载批改结果…" />;
  if (!result) {
    return (
      <AlevelPageShell>
        <AlevelEmpty
          kicker="批改结果"
          title="批改结果不存在"
          description="记录可能已失效。"
          action={
            <button
              type="button"
              className="shell-cta shell-cta-sm"
              onClick={() => navigate('/alevel/photo-upload')}
            >
              返回拍照上传
            </button>
          }
        />
      </AlevelPageShell>
    );
  }

  const statusToken =
    result.status === 'manual_review' ? (
      <Token label="人工处理中" color="yellow" />
    ) : result.status === 'processing' ? (
      <Token label="处理中" color="gray" />
    ) : (
      <Token label="已完成" color="green" />
    );

  const submitFeedback = async () => {
    if (helpful == null) return;
    await feedback.mutateAsync({ helpful, comment: comment.trim() || undefined });
    setSent(true);
  };

  return (
    <AlevelPageShell maxWidth={800}>
      <div className="alevel-hero">
        <div>
          <div className="shell-kicker">
            <i /> 批改结果
          </div>
          <h1 className="shell-display">AI 批改结果</h1>
          <p className="alevel-hero-desc">
            {result.subject ? subjectLabel(result.subject) : '自动识别'} · Request{' '}
            {result.requestId}
          </p>
        </div>
        {statusToken}
      </div>

      <div className="alevel-score-hero">
        <div>
          <Text type="label" color="secondary">
            总分
          </Text>
          <div className="score">
            {result.score}
            <span> / {result.maxScore}</span>
          </div>
        </div>
        <Token label={`难度 ${result.difficulty}/5`} color="gray" />
      </div>

      <Card padding={4} className="alevel-panel">
        <div className="alevel-section-title">原始图片</div>
        <div className="alevel-preview" style={{ marginTop: 8 }}>
          <img src={result.imageUrl} alt="上传原图" />
        </div>
        {result.recognizedText && (
          <Stack gap={1} style={{ marginTop: 12 }}>
            <Text type="label" weight="medium">
              识别题目
            </Text>
            <Text type="body" color="secondary" style={{ lineHeight: 1.6 }}>
              {result.recognizedText}
            </Text>
          </Stack>
        )}
      </Card>

      <Card padding={4} className="alevel-panel">
        <div className="alevel-section-title">评分细项</div>
        <Stack gap={3} style={{ marginTop: 8 }}>
          {result.breakdown.map((item) => (
            <Stack key={item.point} direction="horizontal" hAlign="between" vAlign="start" gap={3}>
              <div style={{ flex: 1 }}>
                <Text type="label" weight="medium">
                  {item.point}
                </Text>
                <div style={{ marginTop: 4 }}>
                  <span
                    className={`alevel-tag ${
                      item.status === 'correct'
                        ? 'success'
                        : item.status === 'partial'
                          ? 'muted'
                          : ''
                    }`}
                    style={
                      item.status === 'wrong'
                        ? { color: 'var(--shell-danger, #8b1e1e)' }
                        : undefined
                    }
                  >
                    {item.status === 'correct'
                      ? '正确'
                      : item.status === 'partial'
                        ? '部分得分'
                        : '未得分'}
                  </span>
                </div>
              </div>
              <Text type="label" weight="medium">
                {item.score}/{item.maxScore}
              </Text>
            </Stack>
          ))}
        </Stack>
      </Card>

      <Card padding={4} className="alevel-panel">
        <div className="alevel-section-title">AI 评语</div>
        <Text type="body" color="secondary" style={{ lineHeight: 1.65, marginTop: 8 }}>
          {result.feedback}
        </Text>
        <div
          className="alevel-paper-card tags"
          style={{ display: 'flex', marginTop: 12, padding: 0, border: 'none', boxShadow: 'none' }}
        >
          {result.knowledgePoints.map((kp) => (
            <span key={kp} className="alevel-tag">
              {kp}
            </span>
          ))}
        </div>
      </Card>

      <Card padding={4} className="alevel-panel">
        <div className="alevel-section-title">参考答案与步骤</div>
        <Text type="body" style={{ lineHeight: 1.65, marginTop: 8 }}>
          {result.referenceAnswer}
        </Text>
        <ol style={{ margin: '12px 0 0', paddingLeft: 20, color: 'var(--shell-muted, #656565)' }}>
          {result.steps.map((step) => (
            <li key={step} style={{ marginBottom: 6, lineHeight: 1.5 }}>
              {step}
            </li>
          ))}
        </ol>
      </Card>

      <Card padding={4} className="alevel-panel">
        <div className="alevel-section-title">批改结果是否准确？</div>
        <Stack direction="horizontal" gap={2} style={{ marginTop: 8 }}>
          <button
            type="button"
            className={`alevel-chip${helpful === true ? ' active' : ''}`}
            onClick={() => setHelpful(true)}
          >
            <ThumbsUp size={14} aria-hidden /> 有帮助
          </button>
          <button
            type="button"
            className={`alevel-chip${helpful === false ? ' active' : ''}`}
            onClick={() => setHelpful(false)}
          >
            <ThumbsDown size={14} aria-hidden /> 有问题
          </button>
        </Stack>
        {helpful != null && !sent && (
          <Stack gap={2} style={{ marginTop: 12 }}>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="可选：描述具体问题，帮助我们改进 AI 批改"
              rows={3}
              className="alevel-textarea"
            />
            <button
              type="button"
              className="shell-cta shell-cta-sm"
              disabled={feedback.isPending}
              onClick={() => void submitFeedback()}
            >
              {feedback.isPending ? '提交中…' : '提交反馈'}
            </button>
          </Stack>
        )}
        {sent && (
          <Text type="supporting" style={{ marginTop: 8, display: 'block' }}>
            感谢反馈，我们会持续优化批改质量。
          </Text>
        )}
      </Card>

      <Stack direction="horizontal" gap={2} wrap="wrap">
        <button
          type="button"
          className="shell-cta"
          onClick={() => navigate('/alevel/photo-upload')}
        >
          再次拍照
        </button>
        <button
          type="button"
          className="shell-cta shell-cta-ghost"
          onClick={() =>
            navigate(`/alevel/practice${result.subject ? `?subject=${result.subject}` : ''}`)
          }
        >
          查看相似题目
        </button>
        <button
          type="button"
          className="shell-cta shell-cta-ghost"
          onClick={() => navigate('/alevel')}
        >
          返回 A-Level
        </button>
      </Stack>
    </AlevelPageShell>
  );
}
