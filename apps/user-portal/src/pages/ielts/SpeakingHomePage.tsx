import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Card, Grid, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import { examAttemptStatusLabel, formatEpochMs } from '../../features/ielts/exam/display';
import {
  createSpeakingSession,
  fetchSpeakingSummary,
  listSpeakingPapers,
  listSpeakingSessions,
  speakingLiveErrorMessage,
} from '../../features/ielts/speaking-live/api';
import type {
  SpeakingPaperItem,
  SpeakingSessionRow,
  SpeakingSummary,
} from '../../features/ielts/speaking-live/types';
import { formatBand } from '../../features/ielts/speaking-live/components/BandHero';
import { SPEAKING_CRITERIA } from '../../features/ielts/speaking-live/components/CriteriaGrid';
import '../../features/ielts/ielts.css';

const PAPER_STATUS_LABEL: Record<SpeakingPaperItem['status'], string> = {
  not_started: '未考',
  in_progress: '进行中',
  scored: '已出分',
  failed: '未出分',
};

const DIFFICULTY_LABEL: Record<string, string> = {
  easy: '简单',
  medium: '中等',
  hard: '难',
};

const RECENT_LIMIT = 3;

function difficultyText(value: string | null): string | null {
  if (!value) return null;
  return DIFFICULTY_LABEL[value] ?? value;
}

function minutesText(seconds: number | null | undefined): string | null {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return null;
  return `约 ${Math.max(1, Math.round(seconds / 60))} 分钟`;
}

function dateText(ms: number | null): string | null {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return null;
  return formatEpochMs(ms);
}

function isOngoing(status: string): boolean {
  return status === 'in_progress' || status === 'pending_playback';
}

/** 最近一场的去处：进行中回考场，其余去报告页（评分中会在报告页轮询）。 */
function recentHref(row: SpeakingSessionRow): string {
  if (isOngoing(row.status)) return `/ielts/speaking/room/${row.attemptId}`;
  return `/ielts/speaking/report/${row.attemptId}`;
}

function recentActionLabel(row: SpeakingSessionRow): string {
  if (isOngoing(row.status)) return '继续';
  if (row.status === 'scoring' || row.status === 'submitted') return '查看评分进度';
  return '查看报告';
}

function MiniBar({ value, label }: { value: number | null; label: string }) {
  const band = formatBand(value);
  const width = band ? Math.max(6, Math.min(100, (Number(band) / 9) * 100)) : 0;
  return (
    <Stack gap={1} style={{ minWidth: 120, flex: 1 }}>
      <Stack direction="horizontal" hAlign="between" gap={2}>
        <Text type="supporting">{label}</Text>
        <Text type="supporting" hasTabularNumbers>
          {band ?? '—'}
        </Text>
      </Stack>
      <div
        aria-hidden
        style={{
          height: 4,
          borderRadius: 2,
          background: 'var(--shell-hairline-strong, #00000014)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${width}%`,
            height: '100%',
            borderRadius: 2,
            background: 'var(--shell-ink, #141414)',
          }}
        />
      </div>
    </Stack>
  );
}

function PaperRow({
  paper,
  selected,
  onSelect,
}: {
  paper: SpeakingPaperItem;
  selected: boolean;
  onSelect: () => void;
}) {
  const meta = [
    paper.topic,
    difficultyText(paper.difficulty),
    paper.partCount > 0 ? `${paper.partCount} 个 Part` : null,
    minutesText(paper.durationSec),
  ].filter((item): item is string => Boolean(item));
  const lastBand = formatBand(paper.lastBand);
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      style={{
        appearance: 'none',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        gap: 6,
        width: '100%',
        padding: '14px 16px',
        border: `1px solid ${
          selected ? 'var(--shell-ink, #141414)' : 'var(--shell-hairline-strong, #00000014)'
        }`,
        borderRadius: 'var(--shell-radius, 4px)',
        background: 'var(--shell-surface, #ffffff)',
        font: 'inherit',
        color: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
      }}
    >
      <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2} wrap="wrap">
        <Text type="body" weight="medium">
          {paper.title || `口语卷 ${paper.setId}`}
        </Text>
        <Text type="supporting">{PAPER_STATUS_LABEL[paper.status]}</Text>
      </Stack>
      <Text type="supporting">{meta.join(' · ') || `试卷 ${paper.setId}`}</Text>
      <Stack direction="horizontal" hAlign="between" gap={2} wrap="wrap">
        <Text type="supporting">
          {paper.lastAttemptId ? '最近一场：' : '还没有考过这套'}
          {lastBand ? `口语 ${lastBand}` : ''}
        </Text>
        <Text type="supporting" style={{ color: 'var(--shell-ink, #141414)' }}>
          {selected ? '已选' : '选这套'}
        </Text>
      </Stack>
    </button>
  );
}

function EmptyState() {
  return (
    <div className="shell-empty">
      <p className="shell-kicker">
        <i />
        口语
      </p>
      <h1 className="shell-display">还没有可考的口语卷</h1>
      <p>口语卷准备好后会出现在这里；也可以先去真题库按套题浏览。</p>
      <Link to="/ielts/practice" className="shell-cta shell-cta-sm">
        打开真题库
      </Link>
    </div>
  );
}

/**
 * 口语首页（§5.2）：水平、开始/继续、试卷列表、最近三场、历史入口。
 * 创建场次只在这里发生；会员锁在创建前拦下，不触发 POST。
 */
export default function SpeakingHomePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { canPractice } = useMembership();
  const [selectedSetId, setSelectedSetId] = useState('');
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [unlockOpen, setUnlockOpen] = useState(false);

  const summaryQuery = useQuery<SpeakingSummary>({
    queryKey: ['speaking-summary'],
    queryFn: fetchSpeakingSummary,
    retry: false,
  });
  const papersQuery = useQuery({
    queryKey: ['speaking-papers'],
    queryFn: () => listSpeakingPapers({ pageNum: 1, pageSize: 50 }),
    retry: false,
  });
  const activeQuery = useQuery({
    queryKey: ['speaking-active'],
    queryFn: () => listSpeakingSessions({ status: 'in_progress', pageNum: 1, pageSize: 5 }),
    retry: false,
  });

  const requestedSetId = (searchParams.get('setId') ?? '').trim();
  useEffect(() => {
    if (requestedSetId) setSelectedSetId(requestedSetId);
  }, [requestedSetId]);

  const papers = papersQuery.data?.rows ?? [];
  const summary = summaryQuery.data;
  const activeRow = activeQuery.data?.rows?.[0] ?? null;
  const activeAttemptId = activeRow?.attemptId ?? null;
  const effectiveSetId = selectedSetId || papers[0]?.setId || '';
  const selectedPaper = papers.find((paper) => paper.setId === effectiveSetId) ?? null;

  const recent = useMemo(() => (summary?.recent ?? []).slice(0, RECENT_LIMIT), [summary?.recent]);
  const criteriaRows = useMemo(() => {
    const criteria = summary?.criteria;
    if (!criteria) return [];
    return SPEAKING_CRITERIA.map((meta) => ({ meta, value: criteria[meta.key] ?? null })).filter(
      (row) => formatBand(row.value) != null,
    );
  }, [summary?.criteria]);

  const startExam = async () => {
    if (!canPractice) {
      setUnlockOpen(true);
      return;
    }
    if (activeAttemptId) {
      navigate(`/ielts/speaking/room/${encodeURIComponent(activeAttemptId)}`);
      return;
    }
    if (!effectiveSetId) {
      setNotice('还没有可考的口语卷。');
      return;
    }
    setCreating(true);
    setNotice(null);
    try {
      const started = await createSpeakingSession({
        setId: effectiveSetId,
        source: 'standalone',
        consent: true,
      });
      navigate(`/ielts/speaking/room/${encodeURIComponent(started.attemptId)}`);
    } catch (error) {
      setNotice(speakingLiveErrorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  const loading = summaryQuery.isLoading && papersQuery.isLoading;
  if (loading) return <Thinking variant="page" label="加载中…" />;

  // §15.1：总开关关闭时不展示入口，也不允许创建场次。
  if (summary?.enabled === false) {
    return (
      <IeltsPageShell>
        <Card>
          <Stack gap={2}>
            <Heading level={3}>口语模考暂未开放</Heading>
            <Text type="supporting">
              AI 考官正在灰度中，开放后本页会显示可考的试卷。你仍可继续使用其他雅思练习。
            </Text>
            <Link to="/tools">返回备考工具箱</Link>
          </Stack>
        </Card>
      </IeltsPageShell>
    );
  }

  const currentBand = formatBand(summary?.currentBand ?? null);
  const bestBand = formatBand(summary?.bestBand ?? null);
  const sessions = summary?.sessions ?? 0;
  const papersError = papersQuery.isError ? speakingLiveErrorMessage(papersQuery.error) : null;
  const summaryError = summaryQuery.isError ? speakingLiveErrorMessage(summaryQuery.error) : null;

  return (
    <IeltsPageShell>
      <Stack direction="horizontal" hAlign="between" vAlign="center" gap={3} wrap="wrap">
        <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
          <Text type="label" style={{ fontSize: 13, letterSpacing: '0.08em' }}>
            口语
          </Text>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '2px 10px',
              border: '1px solid var(--shell-hairline-strong, #00000014)',
              borderRadius: 999,
              fontSize: 12,
              color: 'var(--shell-muted, #656565)',
            }}
          >
            AI 考官 · 合成语音
          </span>
        </Stack>
        <Link to="/ielts/speaking/history" className="shell-link">
          历史与趋势 →
        </Link>
      </Stack>

      <Stack gap={1}>
        <Heading level={1} className="shell-display">
          雅思口语
        </Heading>
        <Text type="body">
          AI 考官实时对话，Part 1–3 一次考完；考完给四项小分、考官总评和可点播原句证据。
        </Text>
        <Text type="supporting">单场 15 分钟内；模考模式，不限额。</Text>
      </Stack>

      {summaryError ? <p className="ielts-exam-banner">{summaryError}</p> : null}

      <Card padding={5}>
        <Stack gap={3}>
          <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2} wrap="wrap">
            <Heading level={3}>我的口语水平</Heading>
            <Text type="supporting">共 {sessions} 场</Text>
          </Stack>
          {currentBand ? (
            <Stack gap={4}>
              <Stack direction="horizontal" gap={5} wrap="wrap" vAlign="end">
                <Stack gap={1}>
                  <Text type="label" color="secondary">
                    当前分
                  </Text>
                  <Heading level={2}>{currentBand}</Heading>
                </Stack>
                <Stack gap={1}>
                  <Text type="label" color="secondary">
                    最好分
                  </Text>
                  <Heading level={3}>{bestBand ?? '—'}</Heading>
                </Stack>
                <Stack gap={1}>
                  <Text type="label" color="secondary">
                    场次
                  </Text>
                  <Heading level={3}>{sessions}</Heading>
                </Stack>
              </Stack>
              {criteriaRows.length > 0 ? (
                <Grid columns={{ minWidth: 140, max: 4 }} gap={3}>
                  {criteriaRows.map((row) => (
                    <MiniBar key={row.meta.key} value={row.value} label={row.meta.label} />
                  ))}
                </Grid>
              ) : null}
            </Stack>
          ) : (
            <Text type="supporting">完成一次模考后生成。</Text>
          )}
        </Stack>
      </Card>

      {papers.length === 0 && !activeAttemptId ? (
        <>
          <EmptyState />
          {papersError ? <p className="ielts-exam-banner">{papersError}</p> : null}
        </>
      ) : (
        <>
          <Card padding={5}>
            <Stack gap={3}>
              <Heading level={3}>{activeAttemptId ? '继续这场口语' : '开始一场模考'}</Heading>
              <Text type="body">
                {activeAttemptId
                  ? '你有一场进行中的口语，AI 考官会接着刚才的进度继续。'
                  : selectedPaper
                    ? `已选 ${selectedPaper.title || selectedPaper.setId}${
                        selectedPaper.topic ? ` · ${selectedPaper.topic}` : ''
                      }${minutesText(selectedPaper.durationSec) ? ` · ${minutesText(selectedPaper.durationSec)}` : ''}`
                    : `已选试卷 ${effectiveSetId}`}
              </Text>
              <div className="ielts-confirm-actions">
                <button
                  type="button"
                  className="shell-cta"
                  disabled={creating || (!activeAttemptId && !effectiveSetId)}
                  onClick={() => {
                    void startExam();
                  }}
                >
                  {creating ? '正在开始…' : activeAttemptId ? '继续' : '开始模考'}
                </button>
                {activeAttemptId ? (
                  <Link to="/ielts/speaking/history" className="shell-link">
                    查看历史
                  </Link>
                ) : null}
              </div>
              {!canPractice ? (
                <Text type="supporting">开通完整练习后才能开始口语模考。</Text>
              ) : null}
              {notice ? <p className="ielts-exam-banner">{notice}</p> : null}
            </Stack>
          </Card>

          {papersError ? (
            <Stack direction="horizontal" gap={2}>
              <p className="ielts-exam-banner">{papersError}</p>
              <button
                type="button"
                className="shell-cta shell-cta-sm shell-cta-ghost"
                disabled={papersQuery.isFetching}
                onClick={() => {
                  void papersQuery.refetch();
                }}
              >
                重试
              </button>
            </Stack>
          ) : null}

          {papers.length === 0 ? (
            <EmptyState />
          ) : (
            <Stack gap={3}>
              <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2} wrap="wrap">
                <Heading level={3}>口语卷</Heading>
                <Text type="supporting">{papersQuery.data?.total ?? papers.length} 套</Text>
              </Stack>
              <Stack gap={2}>
                {papers.map((paper) => (
                  <PaperRow
                    key={paper.setId}
                    paper={paper}
                    selected={paper.setId === effectiveSetId}
                    onSelect={() => setSelectedSetId(paper.setId)}
                  />
                ))}
              </Stack>
            </Stack>
          )}
        </>
      )}

      {recent.length > 0 ? (
        <Card padding={4}>
          <Stack gap={3}>
            <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2} wrap="wrap">
              <Heading level={3}>最近 {recent.length} 场</Heading>
              <Link to="/ielts/speaking/history" className="shell-link">
                全部历史
              </Link>
            </Stack>
            {recent.map((row) => {
              const band = row.band != null ? formatBand(row.band) : null;
              const width = band ? Math.max(6, Math.min(100, (Number(band) / 9) * 100)) : 0;
              const when = dateText(row.submittedAt);
              return (
                <Stack key={row.attemptId} gap={1}>
                  <Stack direction="horizontal" hAlign="between" gap={2} wrap="wrap">
                    <Text type="body">{row.title || `口语卷 ${row.setId}`}</Text>
                    <Text type="body" hasTabularNumbers>
                      {band ?? '未出分'}
                    </Text>
                  </Stack>
                  <div
                    aria-hidden
                    style={{
                      height: 6,
                      borderRadius: 3,
                      background: 'var(--shell-hairline-strong, #00000014)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${width}%`,
                        height: '100%',
                        borderRadius: 3,
                        background: 'var(--shell-ink, #141414)',
                      }}
                    />
                  </div>
                  <Stack direction="horizontal" hAlign="between" gap={2} wrap="wrap">
                    <Text type="supporting">
                      {[when, examAttemptStatusLabel(row.status)].filter(Boolean).join(' · ')}
                    </Text>
                    <Link to={recentHref(row)} className="shell-link">
                      {recentActionLabel(row)}
                    </Link>
                  </Stack>
                </Stack>
              );
            })}
          </Stack>
        </Card>
      ) : null}

      <UnlockDialog
        open={unlockOpen}
        onOpenChange={setUnlockOpen}
        title="开通完整练习"
        description="开通完整练习后可以开始 AI 口语模考，并查看四项小分与证据。"
      />
    </IeltsPageShell>
  );
}
