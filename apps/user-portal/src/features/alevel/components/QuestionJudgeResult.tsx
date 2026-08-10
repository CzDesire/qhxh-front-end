import { Button, Card, Stack, Text, Token } from '@qhxh/ui';
import { alevelPath } from '@qhxh/config';
import type { AiJudgeResult } from '@qhxh/types';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { useState } from 'react';
import { apiClient } from '../../../lib/api';

interface Props {
  result: AiJudgeResult;
  onExplain?: () => void;
  explaining?: boolean;
  showExplainButton?: boolean;
}

export function QuestionJudgeResult({ result, onExplain, explaining, showExplainButton }: Props) {
  const [feedbackSent, setFeedbackSent] = useState<'up' | 'down' | null>(null);
  const [sending, setSending] = useState(false);

  const statusLabel =
    result.status === 'manual_review' || result.manualReview
      ? { label: '人工复核中', color: 'yellow' as const }
      : result.judgeMode === 'rule'
        ? result.isCorrect
          ? { label: '回答正确', color: 'green' as const }
          : { label: '回答错误', color: 'red' as const }
        : result.judgeMode === 'hybrid'
          ? { label: '规则分 + AI 解析', color: 'blue' as const }
          : { label: 'AI 研判完成', color: 'green' as const };

  const sendFeedback = async (accurate: boolean) => {
    if (!result.correctionId || feedbackSent) return;
    setSending(true);
    try {
      await apiClient.post(alevelPath('ai-correction', result.correctionId, 'feedback'), {
        isAccurate: accurate,
      });
      setFeedbackSent(accurate ? 'up' : 'down');
    } catch {
      setFeedbackSent(accurate ? 'up' : 'down');
    } finally {
      setSending(false);
    }
  };

  return (
    <Card padding={4} style={{ marginTop: 12, border: '1px solid var(--color-border)' }}>
      <Stack gap={3}>
        <Stack direction="horizontal" hAlign="between" vAlign="center">
          <Stack direction="horizontal" gap={2} vAlign="center">
            <Text type="label" weight="medium">
              本题结果
            </Text>
            <Token label={statusLabel.label} color={statusLabel.color} />
            {result.judgeMode === 'rule' && <Token label="规则判分" color="gray" />}
            {result.judgeMode === 'ai' && <Token label="AI 研判" color="blue" />}
          </Stack>
          <Text type="label" weight="medium" style={{ fontSize: 18 }}>
            {result.score}
            <span style={{ color: 'var(--color-text-secondary)', fontSize: 14 }}>
              {' '}
              / {result.maxScore}
            </span>
          </Text>
        </Stack>

        {/* 客观：对错与多空 */}
        {result.blankResults && result.blankResults.length > 0 && (
          <Stack gap={1}>
            <Text type="label" color="secondary">
              分空结果
            </Text>
            {result.blankResults.map((b) => (
              <Text key={b.index} type="body" color="secondary">
                空 {b.index + 1}：{b.correct ? '✓' : '✗'}
                {!b.correct && b.expected != null ? ` 正确：${b.expected}` : ''}
                {b.userValue != null && b.userValue !== '' ? `（你的：${b.userValue}）` : ''}
              </Text>
            ))}
          </Stack>
        )}

        {result.isCorrect === false && result.referenceAnswer && !result.blankResults?.length && (
          <Text type="body" color="secondary">
            正确答案：{result.referenceAnswer}
          </Text>
        )}

        {result.explanation && (
          <Stack gap={1}>
            <Text type="label" color="secondary">
              AI 解析
            </Text>
            <Text type="body" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
              {result.explanation}
            </Text>
          </Stack>
        )}

        {result.overallComment && (
          <Stack gap={1}>
            <Text type="label" color="secondary">
              评语
            </Text>
            <Text type="body" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
              {result.overallComment}
            </Text>
          </Stack>
        )}

        {result.breakdown && result.breakdown.length > 0 && (
          <Stack gap={2}>
            <Text type="label" color="secondary">
              得分点拆解
            </Text>
            {result.breakdown.map((item, idx) => (
              <div
                key={item.criterionId ?? idx}
                style={{
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: 'var(--color-background-muted, #f7f7f7)',
                }}
              >
                <Stack direction="horizontal" hAlign="between">
                  <Text type="label" weight="medium">
                    {item.criterion}
                  </Text>
                  <Text type="label">
                    {item.score} / {item.maxScore}
                  </Text>
                </Stack>
                {item.comment && (
                  <Text type="supporting" style={{ marginTop: 4 }}>
                    {item.comment}
                  </Text>
                )}
              </div>
            ))}
          </Stack>
        )}

        {result.errors && result.errors.length > 0 && (
          <Stack gap={2}>
            <Text type="label" color="secondary">
              错因与建议
            </Text>
            {result.errors.map((err, idx) => (
              <div key={idx}>
                <Text type="body">
                  [{err.errorType}] {err.description}
                </Text>
                {err.suggestion && (
                  <Text type="supporting" color="secondary">
                    建议：{err.suggestion}
                  </Text>
                )}
              </div>
            ))}
          </Stack>
        )}

        {result.steps && result.steps.length > 0 && (
          <Stack gap={1}>
            <Text type="label" color="secondary">
              参考步骤
            </Text>
            {result.steps.map((s) => (
              <Text key={s.stepNumber} type="body" color="secondary">
                {s.stepNumber}. {s.description}
                {s.keyFormula ? `（${s.keyFormula}）` : ''}
              </Text>
            ))}
          </Stack>
        )}

        {result.knowledgePoints && result.knowledgePoints.length > 0 && (
          <Stack direction="horizontal" gap={1} style={{ flexWrap: 'wrap' }}>
            {result.knowledgePoints.map((kp, i) => (
              <Token key={kp.kpId ?? `${kp.kpName}-${i}`} label={kp.kpName} color="gray" />
            ))}
          </Stack>
        )}

        <Stack direction="horizontal" hAlign="between" vAlign="center">
          <div>
            {showExplainButton && onExplain && !result.explanation && (
              <Button
                variant="secondary"
                size="sm"
                label={explaining ? '解析中…' : 'AI 解析'}
                onClick={onExplain}
                isDisabled={explaining}
              />
            )}
          </div>
          {result.correctionId && (
            <Stack direction="horizontal" gap={1} vAlign="center">
              <Text type="supporting" style={{ fontSize: 12 }}>
                有帮助吗？
              </Text>
              <Button
                variant="ghost"
                size="sm"
                label=""
                icon={<ThumbsUp size={14} />}
                isDisabled={sending || feedbackSent !== null}
                onClick={() => void sendFeedback(true)}
                aria-label="有帮助"
              />
              <Button
                variant="ghost"
                size="sm"
                label=""
                icon={<ThumbsDown size={14} />}
                isDisabled={sending || feedbackSent !== null}
                onClick={() => void sendFeedback(false)}
                aria-label="没帮助"
              />
              {feedbackSent && (
                <Text type="supporting" style={{ fontSize: 12 }}>
                  已反馈
                </Text>
              )}
            </Stack>
          )}
        </Stack>

        {result.requestId && (
          <Text type="supporting" style={{ fontSize: 11, opacity: 0.6 }}>
            requestId: {result.requestId}
          </Text>
        )}
      </Stack>
    </Card>
  );
}
