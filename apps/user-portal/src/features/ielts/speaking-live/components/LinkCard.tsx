import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, Heading, Stack, Text } from '@qhxh/ui';
import { formatEpochMs } from '../../exam/display';
import { fetchLinkCandidates, linkSpeakingSession, speakingLiveErrorMessage } from '../api';
import { formatBand } from './BandHero';

export interface SpeakingLinkState {
  state: string;
  attemptId: string | null;
  overall: number | null;
}

export interface LinkCardProps {
  attemptId: string;
  /** §8.7 `link`。 */
  link: SpeakingLinkState | null;
  /** 关联成功后让报告页 refetch，拿到新的总分。 */
  onLinked?: () => void;
}

interface LinkResult {
  attemptId: string;
  overall: number | null;
}

/**
 * 报告页的「关联笔试」。§8.5 / §5.5：
 * - 开考不要求配对；出分后可以关联一场 7 天内、同套、未作废的笔试计算总分。
 * - locked 就只读展示关联场次与总分，不再请求候选。
 */
export function LinkCard({ attemptId, link, onLinked }: LinkCardProps) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LinkResult | null>(null);

  const locked = link?.state === 'locked';
  const linkable = !locked && (link == null || link.state === 'none' || link.state === 'released');

  const candidatesQuery = useQuery({
    queryKey: ['speaking-link-candidates', attemptId],
    queryFn: () => fetchLinkCandidates(attemptId),
    enabled: linkable && result == null,
    retry: false,
  });

  const overallText = formatBand(result?.overall ?? link?.overall ?? null);
  const linkedAttemptId = result?.attemptId ?? link?.attemptId ?? null;

  const connect = async (candidateId: string) => {
    setPendingId(candidateId);
    setError(null);
    try {
      const linked = await linkSpeakingSession(attemptId, candidateId);
      setResult({ attemptId: linked.linkedAttemptId ?? candidateId, overall: linked.overall });
      onLinked?.();
    } catch (err) {
      setError(speakingLiveErrorMessage(err));
    } finally {
      setPendingId(null);
    }
  };

  if (locked) {
    return (
      <Card padding={4}>
        <Stack gap={2}>
          <Heading level={3}>关联笔试</Heading>
          <Text type="body">
            已关联笔试{linkedAttemptId ? ` ${linkedAttemptId}` : ''}
            {overallText ? `，总分 ${overallText}` : '，总分待更新'}
          </Text>
          <Text type="supporting">关联后两边都锁定，不能重复关联。</Text>
        </Stack>
      </Card>
    );
  }

  if (result) {
    return (
      <Card padding={4}>
        <Stack gap={2}>
          <Heading level={3}>关联笔试</Heading>
          <Text type="body">
            已关联笔试 {result.attemptId}
            {overallText ? `，总分 ${overallText}` : '，总分待更新'}
          </Text>
          <Text type="supporting">报告已刷新；四科都有分时才会计算总分。</Text>
        </Stack>
      </Card>
    );
  }

  const candidates = candidatesQuery.data?.rows ?? [];

  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Heading level={3}>关联笔试</Heading>
        <Text type="body">关联一场 7 天内的同套笔试，计算总分。</Text>
        {link?.state === 'released' ? (
          <Text type="supporting">上次关联已释放，可以重新关联一场笔试。</Text>
        ) : null}
        {candidatesQuery.isLoading ? (
          <Text type="supporting">正在查找可关联的笔试…</Text>
        ) : candidatesQuery.isError ? (
          <Text type="supporting">{speakingLiveErrorMessage(candidatesQuery.error)}</Text>
        ) : candidates.length === 0 ? (
          <Text type="supporting">暂无 7 天内的同套笔试。</Text>
        ) : (
          <Stack gap={2}>
            {candidates.map((candidate) => {
              const submitted =
                typeof candidate.submittedAt === 'number' && Number.isFinite(candidate.submittedAt)
                  ? formatEpochMs(candidate.submittedAt)
                  : null;
              const overall = formatBand(candidate.overall);
              return (
                <Stack
                  key={candidate.attemptId}
                  direction="horizontal"
                  hAlign="between"
                  vAlign="center"
                  gap={2}
                  wrap="wrap"
                  style={{
                    paddingBottom: 8,
                    borderBottom: '1px solid var(--shell-hairline-strong, #00000014)',
                  }}
                >
                  <Stack gap={0}>
                    <Text type="body">笔试 {candidate.attemptId}</Text>
                    <Text type="supporting">
                      {submitted ?? '时间未知'}
                      {overall ? ` · 笔试总分 ${overall}` : ''}
                    </Text>
                  </Stack>
                  <button
                    type="button"
                    className="shell-cta shell-cta-sm shell-cta-ghost"
                    disabled={pendingId != null}
                    onClick={() => {
                      void connect(candidate.attemptId);
                    }}
                  >
                    {pendingId === candidate.attemptId ? '关联中…' : '关联这场'}
                  </button>
                </Stack>
              );
            })}
          </Stack>
        )}
        {error ? <p className="ielts-exam-banner">{error}</p> : null}
        <Text type="supporting">只列同套、7 天内、未作废且未被别的口语场次关联的笔试。</Text>
      </Stack>
    </Card>
  );
}
