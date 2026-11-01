import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import {
  examAttemptStatusLabel,
  formatDurationMs,
  formatEpochMs,
} from '../../features/ielts/exam/display';
import {
  listSpeakingSessions,
  speakingLiveErrorMessage,
  type SpeakingSessionListRow,
} from '../../features/ielts/speaking-live/api';
import { formatBand } from '../../features/ielts/speaking-live/components/BandHero';
import {
  SPEAKING_CRITERIA,
  type SpeakingCriterionKey,
} from '../../features/ielts/speaking-live/components/CriteriaGrid';
import '../../features/ielts/ielts.css';

const PAGE_SIZE = 20;

const FILTERS = [
  { key: '', label: '全部' },
  { key: 'scored', label: '已出分' },
  { key: 'score_failed', label: '失败' },
] as const;

/** `GET /speaking/sessions` 目前不带 criteria；服务端补了就直接展示。 */
type HistoryRow = SpeakingSessionListRow & {
  criteria?: Partial<Record<SpeakingCriterionKey, number | null>> | null;
};

const FAILURE_LABEL: Record<string, string> = {
  too_short: '有效人声不足',
  voice_too_short: '有效人声不足',
  audio_incomplete: '录音不完整',
  score_failed: '评分未完成',
  provider_unavailable: 'AI 考官不可用',
  abandoned: '已放弃',
  asr_not_configured: '语音识别未配置',
};

function failureLabel(reason: string | null | undefined): string | null {
  if (!reason) return null;
  return FAILURE_LABEL[reason] ?? reason;
}

function isOngoing(status: string): boolean {
  return status === 'in_progress' || status === 'pending_playback';
}

function rowHref(row: HistoryRow): string {
  if (isOngoing(row.status)) return `/ielts/speaking/room/${row.attemptId}`;
  return `/ielts/speaking/report/${row.attemptId}`;
}

function durationText(seconds: number | null | undefined): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return '—';
  return formatDurationMs(seconds * 1000) ?? '—';
}

function criteriaText(row: HistoryRow): string {
  const criteria = row.criteria;
  if (!criteria) return '—';
  const parts = SPEAKING_CRITERIA.map((meta) => {
    const band = formatBand(criteria[meta.key] ?? null);
    return band ? `${meta.short} ${band}` : null;
  }).filter((item): item is string => Boolean(item));
  return parts.length > 0 ? parts.join(' · ') : '—';
}

function dateText(ms: number | null | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return '—';
  return formatEpochMs(ms);
}

function trendLabel(ms: number | null | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return '—';
  const date = new Date(ms);
  if (!Number.isFinite(date.getTime())) return '—';
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

export default function SpeakingHistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = (searchParams.get('status') ?? '').trim();
  const pageParam = Number(searchParams.get('page') ?? '1');
  const pageNum = Number.isFinite(pageParam) && pageParam >= 1 ? Math.floor(pageParam) : 1;

  const sessionsQuery = useQuery({
    queryKey: ['speaking-sessions', status, pageNum],
    queryFn: () =>
      listSpeakingSessions({
        status: status || undefined,
        pageNum,
        pageSize: PAGE_SIZE,
      }),
    retry: false,
  });

  const rows = (sessionsQuery.data?.rows ?? []) as HistoryRow[];
  const total = sessionsQuery.data?.total ?? rows.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const trend = rows
    .filter(
      (row) =>
        typeof row.band === 'number' &&
        Number.isFinite(row.band) &&
        row.band > 0 &&
        typeof row.submittedAt === 'number',
    )
    .sort((left, right) => (left.submittedAt ?? 0) - (right.submittedAt ?? 0))
    .map((row) => ({
      name: trendLabel(row.submittedAt),
      band: Number(formatBand(row.band)),
    }));

  const applyFilter = (next: string) => {
    const params = new URLSearchParams();
    if (next) params.set('status', next);
    setSearchParams(params, { replace: true });
  };

  const goPage = (next: number) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (next > 1) params.set('page', String(next));
    setSearchParams(params, { replace: true });
  };

  const errorText = sessionsQuery.isError ? speakingLiveErrorMessage(sessionsQuery.error) : null;

  return (
    <IeltsPageShell>
      <Stack gap={1}>
        <Text type="supporting">
          <Link to="/ielts/speaking" className="shell-link">
            口语
          </Link>
          {' / 历史与趋势'}
        </Text>
        <Heading level={1} className="shell-display">
          口语历史
        </Heading>
        <Text type="body">每一次模考的 band、四项小分、状态和用时。点击一行看单科报告。</Text>
      </Stack>

      <div className="ielts-library-tabs" role="tablist" aria-label="口语记录筛选">
        {FILTERS.map((filter) => (
          <button
            key={filter.key || 'all'}
            type="button"
            role="tab"
            aria-selected={status === filter.key}
            className={`ielts-library-tab${status === filter.key ? ' active' : ''}`}
            onClick={() => applyFilter(filter.key)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {sessionsQuery.isLoading ? (
        <Thinking variant="page" label="加载中…" />
      ) : errorText ? (
        <Stack direction="horizontal" gap={2} wrap="wrap">
          <p className="ielts-exam-banner">{errorText}</p>
          <button
            type="button"
            className="shell-cta shell-cta-sm shell-cta-ghost"
            disabled={sessionsQuery.isFetching}
            onClick={() => {
              void sessionsQuery.refetch();
            }}
          >
            重试
          </button>
        </Stack>
      ) : rows.length === 0 ? (
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            口语
          </p>
          <h1 className="shell-display">
            {pageNum > 1 ? '这一页没有记录' : status ? '没有符合条件的记录' : '还没有口语记录'}
          </h1>
          <p>
            {pageNum > 1
              ? '返回上一页查看更早的场次。'
              : '完成一场 AI 口语模考后，band 和四项小分会出现在这里。'}
          </p>
          <Link to="/ielts/speaking" className="shell-cta shell-cta-sm">
            去考一场
          </Link>
        </div>
      ) : (
        <>
          {trend.length >= 2 ? (
            <Card padding={4}>
              <Stack gap={2}>
                <Heading level={3}>分数趋势</Heading>
                <Text type="supporting">当前页已出分的场次，按交卷时间排序。</Text>
                <div style={{ width: '100%', height: 220 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trend} margin={{ top: 8, right: 16, bottom: 0, left: -16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--shell-hairline-strong)" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis domain={[0, 9]} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="band"
                        name="口语 band"
                        stroke="var(--shell-ink, #141414)"
                        strokeWidth={2}
                        dot
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Stack>
            </Card>
          ) : null}

          <Card padding={0}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr>
                    {['日期', '试卷', 'band', '四项', '状态', '时长'].map((label) => (
                      <th
                        key={label}
                        scope="col"
                        style={{
                          textAlign: 'left',
                          padding: '10px 14px',
                          borderBottom: '1px solid var(--shell-hairline-strong, #00000014)',
                          fontWeight: 500,
                          color: 'var(--shell-muted, #656565)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const band = formatBand(row.band);
                    const failure = failureLabel(row.failureReason);
                    return (
                      <tr key={row.attemptId}>
                        <td
                          style={{
                            padding: '10px 14px',
                            borderBottom: '1px solid var(--shell-hairline-strong, #00000014)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {dateText(row.submittedAt)}
                        </td>
                        <td
                          style={{
                            padding: '10px 14px',
                            borderBottom: '1px solid var(--shell-hairline-strong, #00000014)',
                          }}
                        >
                          <Link to={rowHref(row)} className="shell-link">
                            {row.title || `口语卷 ${row.setId}`}
                          </Link>
                        </td>
                        <td
                          style={{
                            padding: '10px 14px',
                            borderBottom: '1px solid var(--shell-hairline-strong, #00000014)',
                            fontVariantNumeric: 'tabular-nums',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {band ?? '—'}
                        </td>
                        <td
                          style={{
                            padding: '10px 14px',
                            borderBottom: '1px solid var(--shell-hairline-strong, #00000014)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {criteriaText(row)}
                        </td>
                        <td
                          style={{
                            padding: '10px 14px',
                            borderBottom: '1px solid var(--shell-hairline-strong, #00000014)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {examAttemptStatusLabel(row.status)}
                          {failure ? ` · ${failure}` : ''}
                        </td>
                        <td
                          style={{
                            padding: '10px 14px',
                            borderBottom: '1px solid var(--shell-hairline-strong, #00000014)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {durationText(row.durationSec)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Stack direction="horizontal" gap={2} vAlign="center">
            <button
              type="button"
              className="shell-cta shell-cta-sm shell-cta-ghost"
              disabled={pageNum <= 1 || sessionsQuery.isFetching}
              onClick={() => goPage(pageNum - 1)}
            >
              上一页
            </button>
            <Text type="supporting">
              第 {pageNum} / {totalPages} 页 · 共 {total} 场
            </Text>
            <button
              type="button"
              className="shell-cta shell-cta-sm shell-cta-ghost"
              disabled={pageNum >= totalPages || sessionsQuery.isFetching}
              onClick={() => goPage(pageNum + 1)}
            >
              下一页
            </button>
          </Stack>
        </>
      )}
    </IeltsPageShell>
  );
}
