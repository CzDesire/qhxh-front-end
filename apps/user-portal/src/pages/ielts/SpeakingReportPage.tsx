import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { BusinessError } from '@qhxh/api';
import { Card, Grid, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import {
  rescoreExam,
  type ExamReport,
  type ExamSpeakingDetail,
} from '../../features/ielts/exam/api';
import {
  fetchSpeakingReport,
  fetchSpeakingSessionStatus,
  speakingLiveErrorMessage,
} from '../../features/ielts/speaking-live/api';
import { BandHero, formatBand } from '../../features/ielts/speaking-live/components/BandHero';
import {
  CriteriaGrid,
  SPEAKING_CRITERIA,
  type SpeakingCriterionKey,
} from '../../features/ielts/speaking-live/components/CriteriaGrid';
import { type SpeakingEvidence } from '../../features/ielts/speaking-live/components/EvidenceList';
import { FluencyStats } from '../../features/ielts/speaking-live/components/FluencyStats';
import { LinkCard } from '../../features/ielts/speaking-live/components/LinkCard';
import { NextSteps } from '../../features/ielts/speaking-live/components/NextSteps';
import { PartBreakdown } from '../../features/ielts/speaking-live/components/PartBreakdown';
import { PronunciationCard } from '../../features/ielts/speaking-live/components/PronunciationCard';
import { TranscriptPanel } from '../../features/ielts/speaking-live/components/TranscriptPanel';
import '../../features/ielts/ielts.css';

const REPORT_POLL_MS = 3_000;
/** §5.5：超过 60 秒改文案为「已排队，稍后刷新」。 */
const QUEUE_TIMEOUT_MS = 60_000;

/** `ExamSpeakingSuggestion` 在 WP0 只声明了 quote/category，live 字段读扩展。 */
type LiveSuggestion = {
  quote?: string | null;
  category?: string | null;
  text?: string | null;
  turnSeq?: number | null;
  startMs?: number | null;
};

type FailureKind =
  | 'too_short'
  | 'audio_incomplete'
  | 'score_failed'
  | 'provider_unavailable'
  | 'abandoned'
  | 'unknown';

interface FailureCopy {
  title: string;
  reason: string;
  /** 失败后可调用学生重试评分（§9.9 / `POST /exams/{id}/rescore`）。 */
  retry: boolean;
}

const FAILURE_COPY: Record<FailureKind, FailureCopy> = {
  too_short: {
    title: '有效人声不足',
    reason: '本场检测到的有效人声太短，AI 无法给出可靠分数。这次不计入水平。',
    retry: false,
  },
  audio_incomplete: {
    title: '录音不完整',
    reason: '录音没有完整上传，评分无法开始。请检查网络后重考一次。',
    retry: false,
  },
  score_failed: {
    title: '评分未完成',
    reason: '评分服务没有完成本场评分。可以重试一次，或稍后重新模考。',
    retry: true,
  },
  provider_unavailable: {
    title: 'AI 考官暂时不可用',
    reason: '实时通道中断，本场没有完成评分。可以重试一次，或稍后重新模考。',
    retry: true,
  },
  abandoned: {
    title: '本场已放弃',
    reason: '你中途离开了本场口语，没有生成分数。',
    retry: false,
  },
  unknown: {
    title: '本场未出分',
    reason: '本场没有生成口语分数，可以回口语首页再考一次。',
    retry: false,
  },
};

/** 后端 §9.9 的 reasonText；未知原因不编文案。 */
const REASON_TEXT: Record<string, string> = {
  voice_too_short: '录音过短或无有效人声',
  audio_incomplete: '录音不完整',
  asr_not_configured: '语音识别未配置，口语暂不能判分',
  abandoned: '口语已放弃',
};

function failureKindOf(reason: string | null): FailureKind {
  const value = (reason ?? '').trim().toLowerCase();
  if (value === 'too_short' || value === 'voice_too_short') return 'too_short';
  if (value === 'audio_incomplete') return 'audio_incomplete';
  if (value === 'score_failed') return 'score_failed';
  if (value === 'provider_unavailable') return 'provider_unavailable';
  if (value === 'abandoned') return 'abandoned';
  return 'unknown';
}

function failureCopyOf(reason: string): FailureCopy {
  const kind = failureKindOf(reason);
  const copy = FAILURE_COPY[kind];
  const serverReason = REASON_TEXT[reason.trim().toLowerCase()];
  if (kind === 'unknown' && serverReason) {
    return { ...copy, reason: serverReason };
  }
  return copy;
}

function toEvidence(raw: ExamSpeakingDetail['suggestions'] | null | undefined): SpeakingEvidence[] {
  if (!Array.isArray(raw)) return [];
  const evidence: SpeakingEvidence[] = [];
  for (const item of raw as LiveSuggestion[]) {
    const quote = typeof item.quote === 'string' ? item.quote.trim() : '';
    if (!quote) continue;
    evidence.push({
      quote,
      category:
        typeof item.category === 'string' && item.category.trim() ? item.category.trim() : null,
      text: typeof item.text === 'string' && item.text.trim() ? item.text.trim() : null,
      turnSeq:
        typeof item.turnSeq === 'number' && Number.isFinite(item.turnSeq) ? item.turnSeq : null,
      startMs:
        typeof item.startMs === 'number' && Number.isFinite(item.startMs) ? item.startMs : null,
    });
  }
  return evidence;
}

function expiryText(seconds: number | null | undefined): string | null {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return null;
  if (seconds % 3600 === 0) return `链接 ${seconds / 3600} 小时内有效`;
  return `链接 ${Math.round(seconds / 60)} 分钟内有效`;
}

interface ExaminerSummaryProps {
  comment: string | null;
  criteria: Partial<Record<SpeakingCriterionKey, number | null>> | null;
  suggestions: SpeakingEvidence[];
}

/**
 * 报告第 3 块：考官总评 + 由四项高/低派生的 2 条优势与 2 条改进。
 * 没有分项数据时退回服务端建议列表。
 */
function ExaminerSummary({ comment, criteria, suggestions }: ExaminerSummaryProps) {
  const ranked = SPEAKING_CRITERIA.map((meta) => ({
    meta,
    band: formatBand(criteria?.[meta.key] ?? null),
  }))
    .filter((row): row is { meta: (typeof SPEAKING_CRITERIA)[number]; band: string } =>
      Boolean(row.band),
    )
    .sort((left, right) => Number(right.band) - Number(left.band));
  const strengths = ranked.slice(0, 2);
  const improvements = [...ranked].reverse().slice(0, 2);

  const renderList = (rows: typeof ranked, kind: 'strength' | 'improvement') => (
    <ul style={{ margin: 0, paddingLeft: 20 }}>
      {rows.map((row) => (
        <li key={`${kind}-${row.meta.key}`}>
          <Text type="body">
            「{row.meta.label}」{row.band}，
            {kind === 'strength'
              ? '是本场相对稳的一项。'
              : '是相对弱的一项，优先补；下面有原句证据。'}
          </Text>
        </li>
      ))}
    </ul>
  );

  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Heading level={3}>考官总评</Heading>
        {comment ? (
          <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
            {comment}
          </Text>
        ) : null}
        {ranked.length > 0 ? (
          <Grid columns={{ minWidth: 240, max: 2 }} gap={3}>
            <Stack gap={1}>
              <Text type="label">本场优势</Text>
              {strengths.length > 0 ? (
                renderList(strengths, 'strength')
              ) : (
                <Text type="supporting">暂无分项数据。</Text>
              )}
            </Stack>
            <Stack gap={1}>
              <Text type="label">优先改进</Text>
              {improvements.length > 0 ? (
                renderList(improvements, 'improvement')
              ) : (
                <Text type="supporting">暂无分项数据。</Text>
              )}
            </Stack>
          </Grid>
        ) : suggestions.length > 0 ? (
          <Stack gap={1}>
            <Text type="label">建议</Text>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {suggestions.slice(0, 3).map((item, index) => (
                <li key={`${item.quote}-${index}`}>
                  <Text type="body">{item.text ?? item.quote}</Text>
                </li>
              ))}
            </ul>
          </Stack>
        ) : (
          <Text type="supporting">本场没有考官总评。</Text>
        )}
      </Stack>
    </Card>
  );
}

interface FailurePanelProps {
  attemptId: string;
  failureReason: string | null;
  retrying: boolean;
  notice: string | null;
  onRetry: () => void;
}

function FailurePanel({ attemptId, failureReason, retrying, notice, onRetry }: FailurePanelProps) {
  const copy = failureCopyOf(failureReason ?? '');
  return (
    <Card padding={5}>
      <Stack gap={3}>
        <Heading level={3}>{copy.title}</Heading>
        <Text type="body">{copy.reason}</Text>
        <div className="ielts-confirm-actions">
          {copy.retry ? (
            <button
              type="button"
              className="shell-cta shell-cta-sm"
              disabled={retrying}
              onClick={onRetry}
            >
              {retrying ? '正在重试…' : '重试评分'}
            </button>
          ) : null}
          <Link to="/ielts/speaking" className="shell-cta shell-cta-sm shell-cta-ghost">
            重考一次
          </Link>
          <Link to={`/ielts/records/${attemptId}`} className="shell-link">
            联系老师复盘
          </Link>
        </div>
        {notice ? <p className="ielts-exam-banner">{notice}</p> : null}
      </Stack>
    </Card>
  );
}

/**
 * 单科口语报告（§2.1 八块 + §5.5）。
 * 先取报告；`40906`/未就绪时每 3s 轮询会话状态，`reportReady` 后重取报告。
 * 不显示 band=0，也不在前端编造分数。
 */
export default function SpeakingReportPage() {
  const { attemptId = '' } = useParams();
  const [timedOut, setTimedOut] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [seekNotice, setSeekNotice] = useState<string | null>(null);
  const [audioFailed, setAudioFailed] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const reportQuery = useQuery<ExamReport>({
    queryKey: ['speaking-report', attemptId],
    queryFn: () => fetchSpeakingReport(attemptId),
    enabled: Boolean(attemptId),
    retry: false,
  });

  const report = reportQuery.data ?? null;
  const reportNotReady =
    reportQuery.error instanceof BusinessError && reportQuery.error.code === 40906;
  const reportTerminal =
    report != null &&
    (report.status === 'scored' || report.status === 'score_failed' || report.status === 'voided');
  const needsPolling =
    Boolean(attemptId) && !timedOut && (reportNotReady || (report != null && !reportTerminal));

  const statusQuery = useQuery({
    queryKey: ['speaking-session-status', attemptId],
    queryFn: () => fetchSpeakingSessionStatus(attemptId),
    enabled: needsPolling,
    // 出分/失败后停轮询，由下面的 effect 触发一次报告重取。
    refetchInterval: (query) => {
      const status = query.state.data;
      if (!status) return REPORT_POLL_MS;
      const terminal =
        status.reportReady ||
        Boolean(status.failureReason) ||
        status.attemptStatus === 'score_failed' ||
        status.attemptStatus === 'voided';
      return terminal ? false : REPORT_POLL_MS;
    },
    retry: false,
  });

  useEffect(() => {
    if (!needsPolling) return;
    const timer = window.setTimeout(() => setTimedOut(true), QUEUE_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [needsPolling]);

  const refetchReport = reportQuery.refetch;
  useEffect(() => {
    const status = statusQuery.data;
    if (!status) return;
    const terminal =
      status.reportReady ||
      Boolean(status.failureReason) ||
      status.attemptStatus === 'score_failed' ||
      status.attemptStatus === 'voided';
    if (terminal) void refetchReport();
  }, [statusQuery.data, refetchReport]);

  const detail = report?.speakingDetail ?? null;
  const statusFailure = statusQuery.data?.failureReason ?? null;
  const failureReason =
    detail?.failureReason ??
    statusFailure ??
    (report?.status === 'score_failed' ? 'score_failed' : null);
  const hasFailure = Boolean(failureReason);
  const scored =
    !hasFailure && report?.status === 'scored' && detail?.band != null && detail.band > 0;
  const recorded = report?.status === 'scored' && detail != null && detail.mode !== 'live';
  const evidence = toEvidence(detail?.suggestions);
  const quotes = evidence.map((item) => item.quote);
  const summary = detail as (ExamSpeakingDetail & { truncated?: boolean }) | null;

  const seek = useCallback(
    (turnSeq: number | null, startMs: number | null) => {
      let target = startMs;
      if (target == null && turnSeq != null) {
        const turn = detail?.turns?.find((item) => item.seq === turnSeq);
        target = turn?.startMs ?? null;
      }
      if (target == null) {
        setSeekNotice('这条证据没有录音时间戳。');
        return;
      }
      const audio = audioRef.current;
      if (!detail?.recordingUrl || !audio) {
        setSeekNotice('本场录音暂不可用，请刷新报告再试。');
        return;
      }
      setSeekNotice(null);
      try {
        audio.currentTime = target / 1000;
        const playing = audio.play();
        if (playing && typeof playing.catch === 'function') {
          void playing.catch(() => undefined);
        }
      } catch {
        setSeekNotice('无法定位录音，请刷新报告后重试。');
      }
    },
    [detail],
  );

  const retryScore = async () => {
    setRetrying(true);
    setNotice(null);
    try {
      await rescoreExam(attemptId);
      setTimedOut(false);
      setNotice('已重新排队评分，稍后刷新报告。');
      await reportQuery.refetch();
    } catch (error) {
      setNotice(speakingLiveErrorMessage(error));
    } finally {
      setRetrying(false);
    }
  };

  if (!attemptId) {
    return (
      <IeltsPageShell>
        <div className="shell-empty">
          <h1 className="shell-display">没有找到这场口语</h1>
          <p>链接缺少场次编号，请从口语首页重新进入。</p>
          <Link to="/ielts/speaking" className="shell-cta shell-cta-sm">
            回口语首页
          </Link>
        </div>
      </IeltsPageShell>
    );
  }

  if (reportQuery.isLoading) return <Thinking variant="page" label="加载中…" />;

  // 超时后仍需停在「评分中」，只是不再轮询（needsPolling 会被 timedOut 关掉）。
  const pending =
    Boolean(attemptId) && !hasFailure && (reportNotReady || (report != null && !reportTerminal));
  const fetchError =
    reportQuery.isError && !reportNotReady ? speakingLiveErrorMessage(reportQuery.error) : null;
  const detailBand = detail?.band != null ? detail.band : null;
  const durationSec = detail?.durationSec ?? null;
  const weakestEntry = scored
    ? ([...SPEAKING_CRITERIA]
        .map((meta) => ({ meta, band: formatBand(detail?.criteria?.[meta.key] ?? null) }))
        .filter((row): row is { meta: (typeof SPEAKING_CRITERIA)[number]; band: string } =>
          Boolean(row.band),
        )
        .sort((left, right) => Number(left.band) - Number(right.band))[0] ?? null)
    : null;

  return (
    <IeltsPageShell>
      <Stack gap={1}>
        <Text type="supporting">
          <Link to="/ielts/speaking" className="shell-link">
            口语
          </Link>
          {' / 单科报告'}
        </Text>
        <Heading level={1} className="shell-display">
          口语报告
        </Heading>
      </Stack>

      {report?.status === 'voided' ? (
        <Card padding={5}>
          <Stack gap={3}>
            <Heading level={3}>本场已作废</Heading>
            <Text type="body">{report.voidReason || '本场不计入成绩。'}</Text>
            <Link to="/ielts/speaking" className="shell-cta shell-cta-sm">
              再考一次
            </Link>
          </Stack>
        </Card>
      ) : hasFailure ? (
        <>
          <BandHero
            band={detailBand}
            durationSec={durationSec}
            aiDisclosure={detail?.aiDisclosure ?? null}
            setId={report?.setId ?? null}
            attemptId={attemptId}
          />
          <FailurePanel
            attemptId={attemptId}
            failureReason={failureReason}
            retrying={retrying}
            notice={notice}
            onRetry={() => {
              void retryScore();
            }}
          />
        </>
      ) : pending ? (
        <Card padding={5}>
          <Stack gap={3}>
            <Heading level={3}>评分中</Heading>
            <Thinking label="AI 考官正在评分…" />
            <Text type="body">评分通常需要 30–60 秒；出分后本页会自动更新。</Text>
            {timedOut ? (
              <Stack gap={2}>
                <Text type="body">已排队，稍后刷新。</Text>
                <div className="ielts-confirm-actions">
                  <button
                    type="button"
                    className="shell-cta shell-cta-sm"
                    onClick={() => {
                      setTimedOut(false);
                      void reportQuery.refetch();
                    }}
                  >
                    刷新报告
                  </button>
                  <Link to="/ielts/speaking/history" className="shell-link">
                    查看历史
                  </Link>
                </div>
              </Stack>
            ) : null}
            {notice ? <p className="ielts-exam-banner">{notice}</p> : null}
          </Stack>
        </Card>
      ) : fetchError ? (
        <Card padding={5}>
          <Stack gap={3}>
            <Heading level={3}>报告加载失败</Heading>
            <Text type="body">{fetchError}</Text>
            <div className="ielts-confirm-actions">
              <button
                type="button"
                className="shell-cta shell-cta-sm"
                disabled={reportQuery.isFetching}
                onClick={() => {
                  void reportQuery.refetch();
                }}
              >
                重试
              </button>
              <Link to="/ielts/speaking" className="shell-link">
                回口语首页
              </Link>
            </div>
          </Stack>
        </Card>
      ) : recorded ? (
        <Card padding={5}>
          <Stack gap={3}>
            <Heading level={3}>这是旧的录音口语报告</Heading>
            <Text type="body">
              本页只展示实时 AI 考官场次的单科报告；录音场次请到考试记录页查看完整报告。
            </Text>
            <Link to={`/ielts/records/${attemptId}`} className="shell-cta shell-cta-sm">
              查看完整报告
            </Link>
          </Stack>
        </Card>
      ) : scored && detail ? (
        <>
          <BandHero
            band={detail.band ?? null}
            durationSec={durationSec}
            aiDisclosure={detail.aiDisclosure ?? null}
            setId={report?.setId ?? null}
            attemptId={attemptId}
            linkOverall={detail.link?.overall ?? null}
          />

          <CriteriaGrid
            criteria={detail.criteria ?? null}
            comment={detail.comment ?? null}
            suggestions={evidence}
            onSeek={seek}
          />

          <ExaminerSummary
            comment={detail.comment ?? null}
            criteria={detail.criteria ?? null}
            suggestions={evidence}
          />

          <PartBreakdown
            voiceMsByPart={detail.voiceMsByPart ?? null}
            durationSec={durationSec}
            turns={detail.turns ?? null}
          />

          <FluencyStats metrics={detail.metrics ?? null} />

          <PronunciationCard
            pronunciation={detail.pronunciation ?? null}
            criteriaScore={detail.criteria?.pronunciation ?? null}
          />

          {detail.recordingUrl ? (
            <Card padding={4}>
              <Stack gap={2}>
                <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2} wrap="wrap">
                  <Heading level={3}>本场录音</Heading>
                  {expiryText(detail.recordingExpiresInSec) ? (
                    <Text type="supporting">{expiryText(detail.recordingExpiresInSec)}</Text>
                  ) : null}
                </Stack>
                {/* 考生录音没有字幕轨；转写在本页下方，作为等价内容。 */}
                {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
                <audio
                  key={detail.recordingUrl}
                  ref={audioRef}
                  data-testid="speaking-recording"
                  src={detail.recordingUrl}
                  controls
                  preload="metadata"
                  onError={() => setAudioFailed(true)}
                  style={{ width: '100%' }}
                />
                {audioFailed ? (
                  <Stack direction="horizontal" gap={2} wrap="wrap">
                    <Text type="supporting">录音链接已过期或不可用，请刷新报告获取新链接。</Text>
                    <button
                      type="button"
                      className="shell-cta shell-cta-sm shell-cta-ghost"
                      disabled={reportQuery.isFetching}
                      onClick={() => {
                        setAudioFailed(false);
                        void reportQuery.refetch();
                      }}
                    >
                      刷新报告
                    </button>
                  </Stack>
                ) : null}
                <Text type="supporting">录音只为本次报告签名，不写进分数快照。</Text>
              </Stack>
            </Card>
          ) : null}

          {seekNotice ? <p className="ielts-exam-banner">{seekNotice}</p> : null}

          <TranscriptPanel
            turns={detail.turns ?? null}
            transcript={detail.transcript ?? null}
            quotes={quotes}
            onSeek={seek}
            truncated={summary?.truncated === true}
          />

          <LinkCard
            attemptId={attemptId}
            link={detail.link ?? null}
            onLinked={() => {
              void reportQuery.refetch();
            }}
          />

          <NextSteps
            suggestions={evidence}
            weakest={
              weakestEntry ? { label: weakestEntry.meta.label, band: weakestEntry.band } : null
            }
            attemptId={attemptId}
          />
        </>
      ) : (
        <Card padding={5}>
          <Stack gap={3}>
            <Heading level={3}>本场没有口语报告</Heading>
            <Text type="body">
              {reportQuery.isFetching
                ? '正在获取最新报告…'
                : '还没有生成口语评分。可以回口语首页再考一次。'}
            </Text>
            <Link to="/ielts/speaking" className="shell-cta shell-cta-sm">
              回口语首页
            </Link>
          </Stack>
        </Card>
      )}
    </IeltsPageShell>
  );
}
