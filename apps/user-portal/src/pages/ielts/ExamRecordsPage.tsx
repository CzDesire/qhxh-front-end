import { useQuery } from '@tanstack/react-query';
import { BusinessError } from '@qhxh/api';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Card, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { fetchExamRecords, type ExamRecord } from '../../features/ielts/exam/api';
import {
  calendarDayEpoch,
  examAttemptStatusLabel,
  examDateTitle,
  examKindLabel,
  examTypeLabel,
  formatDurationMs,
  formatEpochMs,
  isOngoingExamStatus,
  recordScoreLines,
} from '../../features/ielts/exam/display';
import { filterPairingCandidates } from '../../features/ielts/exam/speaking';
import '../../features/ielts/exam.css';

const PAGE_SIZE = 20;

const STATUS_OPTIONS = [
  { value: '', label: '全部状态' },
  { value: 'pending_playback', label: '进行中（待播放）' },
  { value: 'in_progress', label: '进行中（作答中）' },
  { value: 'submitted', label: '已交卷' },
  { value: 'scoring', label: '判分中' },
  { value: 'scored', label: '已出分' },
  { value: 'score_failed', label: '判分失败' },
  { value: 'voided', label: '已作废' },
];

function noticeLabel(kind: string): string {
  if (kind === 'scored') return '已出分';
  if (kind === 'score_failed') return '判分未完成';
  return '考试通知';
}

function setHeading(record: ExamRecord): string {
  const title = record.setTitle?.trim() ?? '';
  if (!title) return record.setId ? `套题 ${record.setId}` : '套题';
  return examDateTitle({ date: title, title });
}

function RecordCard({ record }: { record: ExamRecord }) {
  const navigate = useNavigate();
  const ongoing = isOngoingExamStatus(record.status);
  const voided = record.status === 'voided';
  const submitted =
    typeof record.submittedAt === 'number' && Number.isFinite(record.submittedAt)
      ? formatEpochMs(record.submittedAt)
      : null;
  const duration = formatDurationMs(record.durationMs);
  const typeLabel = examTypeLabel(record.examType);
  const lines = voided ? [] : recordScoreLines(record.scores);
  const meta = [
    examKindLabel(record.kind),
    examAttemptStatusLabel(record.status),
    typeLabel,
    voided ? '不计入成绩' : record.countsForPortrait ? '计入水平' : null,
  ].filter((item): item is string => Boolean(item));
  const ongoingPath =
    record.kind === 'speaking'
      ? `/ielts/exam/${record.attemptId}/speaking`
      : `/ielts/exam/${record.attemptId}`;
  // Only existing fields decide whether to offer a speaking link. The server
  // re-checks the 7-day pairing window and whether this LRW already has one.
  const canStartSpeaking =
    !ongoing &&
    record.kind === 'lrw' &&
    !voided &&
    record.scores?.speaking == null &&
    filterPairingCandidates([record], record.setId, Date.now()).length > 0;

  return (
    <Card padding={4}>
      <Stack gap={2}>
        <Stack direction="horizontal" hAlign="between" vAlign="start" gap={3} wrap="wrap">
          <Stack gap={1} style={{ flex: 1 }}>
            <Text type="label" color="secondary">
              {meta.join(' · ')}
            </Text>
            {ongoing ? (
              <Heading level={4}>{setHeading(record)}</Heading>
            ) : (
              <Heading level={4}>
                <Link to={`/ielts/records/${record.attemptId}`} className="shell-link">
                  {setHeading(record)}
                </Link>
              </Heading>
            )}
            <Text type="supporting">
              {submitted ? `交卷 ${submitted}` : '尚未交卷'}
              {duration ? ` · 用时 ${duration}` : ''}
            </Text>
            {voided ? (
              <Text type="supporting">
                不计入成绩{record.voidReason ? `：${record.voidReason}` : ''}
              </Text>
            ) : lines.length > 0 ? (
              <Text type="supporting">{lines.join(' · ')}</Text>
            ) : null}
          </Stack>
          {ongoing ? (
            <button
              type="button"
              className="shell-cta shell-cta-sm"
              onClick={() => navigate(ongoingPath)}
            >
              {record.kind === 'speaking' ? '继续口语' : '继续考试'}
            </button>
          ) : (
            <Stack gap={2} vAlign="end">
              {canStartSpeaking ? (
                <Link
                  to={`/ielts/exam/${record.attemptId}/speaking?setId=${encodeURIComponent(record.setId)}`}
                  className="shell-cta shell-cta-sm shell-cta-ghost"
                >
                  口语考试
                </Link>
              ) : null}
              <Link to={`/ielts/records/${record.attemptId}`} className="shell-cta shell-cta-sm">
                查看报告
              </Link>
            </Stack>
          )}
        </Stack>
      </Stack>
    </Card>
  );
}

export default function ExamRecordsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') ?? '';
  const setId = searchParams.get('setId') ?? '';
  const fromDay = searchParams.get('fromDay') ?? '';
  const toDay = searchParams.get('toDay') ?? '';
  const pageNum = Math.max(1, Number(searchParams.get('page')) || 1);
  const from = fromDay ? calendarDayEpoch(fromDay, false) : null;
  const to = toDay ? calendarDayEpoch(toDay, true) : null;

  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: ['ielts', 'exam-records', { status, setId, from, to, pageNum }],
    queryFn: () =>
      fetchExamRecords({
        status: status || undefined,
        setId: setId.trim() || undefined,
        from: from ?? undefined,
        to: to ?? undefined,
        pageNum,
        pageSize: PAGE_SIZE,
      }),
    retry: (failureCount, err) => !(err instanceof BusinessError) && failureCount < 1,
  });

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(key);
    else next.set(key, value);
    next.delete('page');
    setSearchParams(next);
  };

  const setPage = (page: number) => {
    const next = new URLSearchParams(searchParams);
    if (page <= 1) next.delete('page');
    else next.set('page', String(page));
    setSearchParams(next);
  };

  const rows = data?.rows ?? [];
  const notices = data?.unreadNotices ?? [];
  const hasNext = rows.length === PAGE_SIZE;

  return (
    <IeltsPageShell>
      <Stack gap={2}>
        <Text type="supporting">
          <Link to="/ielts/practice" className="shell-link">
            雅思真题
          </Link>
          {' / 考试记录'}
        </Text>
        <Heading level={1} className="shell-display">
          我的考试记录
        </Heading>
        <Text type="supporting">
          这里是模拟考试记录。进行中的场次可以继续，已交卷的场次查看报告。{' '}
          <Link to="/ielts/portrait" className="shell-link">
            阶段画像
          </Link>
        </Text>
      </Stack>

      <Stack direction="horizontal" gap={3} wrap="wrap" vAlign="end">
        <Stack gap={1}>
          <Text type="label" color="secondary">
            状态
          </Text>
          <select
            className="exam-select"
            aria-label="状态"
            value={status}
            onChange={(event) => updateParam('status', event.target.value)}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value || 'all'} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Stack>
        <Stack gap={1}>
          <Text type="label" color="secondary">
            套题
          </Text>
          <input
            className="exam-select"
            aria-label="套题"
            value={setId}
            inputMode="numeric"
            placeholder="套题编号"
            onChange={(event) => updateParam('setId', event.target.value.trim())}
          />
        </Stack>
        <Stack gap={1}>
          <Text type="label" color="secondary">
            从
          </Text>
          <input
            className="exam-select"
            aria-label="开始日期"
            type="date"
            value={fromDay}
            onChange={(event) => updateParam('fromDay', event.target.value)}
          />
        </Stack>
        <Stack gap={1}>
          <Text type="label" color="secondary">
            到
          </Text>
          <input
            className="exam-select"
            aria-label="结束日期"
            type="date"
            value={toDay}
            onChange={(event) => updateParam('toDay', event.target.value)}
          />
        </Stack>
      </Stack>

      {error instanceof BusinessError ? <p className="ielts-exam-banner">{error.message}</p> : null}
      {error && !(error instanceof BusinessError) ? (
        <p className="ielts-exam-banner">记录加载失败</p>
      ) : null}

      {notices.length > 0 ? (
        <Stack gap={2}>
          {notices.map((notice) => (
            <p key={String(notice.id)} className="ielts-exam-banner">
              <Link to={`/ielts/records/${notice.attemptId}`} className="shell-link">
                {noticeLabel(notice.kind)}
              </Link>
              {typeof notice.createdAt === 'number' && Number.isFinite(notice.createdAt)
                ? ` · ${formatEpochMs(notice.createdAt)}`
                : ''}
            </p>
          ))}
        </Stack>
      ) : null}

      {isLoading ? (
        <Thinking />
      ) : rows.length === 0 ? (
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            记录
          </p>
          <h1 className="shell-display">{pageNum > 1 ? '这一页没有记录' : '还没有考试记录'}</h1>
          <p>{pageNum > 1 ? '返回上一页查看更早的场次。' : '完成一场笔试后，记录会出现在这里。'}</p>
        </div>
      ) : (
        <Stack gap={3}>
          {rows.map((record) => (
            <RecordCard key={record.attemptId} record={record} />
          ))}
        </Stack>
      )}

      {pageNum > 1 || hasNext ? (
        <Stack direction="horizontal" gap={2}>
          <button
            type="button"
            className="shell-cta shell-cta-sm shell-cta-ghost"
            disabled={pageNum <= 1 || isFetching}
            onClick={() => setPage(pageNum - 1)}
          >
            上一页
          </button>
          <Text type="supporting">第 {pageNum} 页</Text>
          <button
            type="button"
            className="shell-cta shell-cta-sm shell-cta-ghost"
            disabled={!hasNext || isFetching}
            onClick={() => setPage(pageNum + 1)}
          >
            下一页
          </button>
        </Stack>
      ) : null}
    </IeltsPageShell>
  );
}
