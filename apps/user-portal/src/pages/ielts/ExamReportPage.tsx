import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { BusinessError } from '@qhxh/api';
import { AudioPlayer, Card, Grid, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import {
  fetchExamReport,
  type ExamReport,
  type ExamReportEssay,
  type ExamReportItem,
} from '../../features/ielts/exam/api';
import {
  EXAM_NO_SOURCE_NOTICE,
  EXAM_SCORE_DISCLAIMER,
  EXAM_WRITING_SAVED_NOTICE,
  examAttemptStatusLabel,
  examKindLabel,
  examScoreEntries,
  examTypeLabel,
  formatDurationMs,
  formatEpochMs,
  formatExamAnswer,
} from '../../features/ielts/exam/display';
import '../../features/ielts/exam.css';

const SKILL_LABEL: Record<string, string> = {
  listening: '听力',
  reading: '阅读',
  writing: '写作',
  speaking: '口语',
};

const SUBMIT_REASON_LABEL: Record<string, string> = {
  confirm: '确认交卷',
  deadline: '到点交卷',
  abandon: '放弃交卷',
};

function textOrNull(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text || null;
}

function disclaimerText(report: ExamReport): string {
  return textOrNull(report.disclaimer) ?? EXAM_SCORE_DISCLAIMER;
}

function writingNoticeText(report: ExamReport): string | null {
  if (typeof report.writingNotice === 'string' && report.writingNotice.trim()) {
    return report.writingNotice;
  }
  const essays = Array.isArray(report.essays) ? report.essays : [];
  if (essays.length === 0 || report.scores?.writing != null) return null;
  const state = report.scores?.writingState;
  if (state && state !== 'deferred') return null;
  return EXAM_WRITING_SAVED_NOTICE;
}

function modelEssayText(essay: ExamReportEssay): string | null {
  const extra = essay as ExamReportEssay & Record<string, unknown>;
  for (const key of ['modelAnswer', 'modelText', 'sampleAnswer', 'sampleText'] as const) {
    const value = textOrNull(extra[key]);
    if (value) return value;
  }
  return null;
}

function hasReviewText(item: ExamReportItem): boolean {
  return Boolean(
    textOrNull(item.locator) || textOrNull(item.explanation) || textOrNull(item.diagnosis),
  );
}

function ReportItems({ items }: { items: ExamReportItem[] }) {
  return (
    <Card padding={0}>
      <div style={{ padding: '12px 16px' }}>
        <Heading level={4}>客观题</Heading>
      </div>
      <Stack gap={0}>
        {items.map((item) => {
          const locator = textOrNull(item.locator);
          const explanation = textOrNull(item.explanation);
          const diagnosis = textOrNull(item.diagnosis);
          return (
            <Stack
              key={item.questionId}
              gap={1}
              style={{
                padding: 'var(--spacing-4)',
                borderTop: '1px solid var(--shell-hairline-strong, #00000014)',
              }}
            >
              <Stack direction="horizontal" hAlign="between" gap={2} wrap="wrap">
                <Text type="label" weight="medium">
                  {SKILL_LABEL[item.skill] ?? item.skill}
                  {item.qNo != null ? ` · 第 ${item.qNo} 题` : ''}
                </Text>
                {typeof item.correct === 'boolean' ? (
                  <Text
                    type="label"
                    className={item.correct ? 'exam-result-ok' : 'exam-result-bad'}
                  >
                    {item.correct ? '正确' : '错误'}
                  </Text>
                ) : null}
              </Stack>
              {item.stem ? <Text type="body">{item.stem}</Text> : null}
              <Text type="supporting">我的答案：{formatExamAnswer(item.userAnswer)}</Text>
              <Text type="supporting">标准答案：{formatExamAnswer(item.correctAnswer)}</Text>
              {explanation ? <Text type="supporting">解析：{explanation}</Text> : null}
              {locator ? <Text type="supporting">定位：{locator}</Text> : null}
              {diagnosis ? <Text type="supporting">错因：{diagnosis}</Text> : null}
            </Stack>
          );
        })}
      </Stack>
    </Card>
  );
}

function ReportEssays({ essays, notice }: { essays: ExamReportEssay[]; notice: string | null }) {
  return (
    <Stack gap={3}>
      {notice ? <p className="ielts-exam-banner">{notice}</p> : null}
      {essays.map((essay) => {
        const model = modelEssayText(essay);
        const words =
          typeof essay.wordCount === 'number' && Number.isFinite(essay.wordCount)
            ? `字数 ${essay.wordCount}`
            : null;
        const minimum =
          typeof essay.minWords === 'number' && Number.isFinite(essay.minWords)
            ? `最低 ${essay.minWords} 词`
            : null;
        return (
          <Card key={essay.questionId || String(essay.taskNo)} padding={4}>
            <Stack gap={2}>
              <Heading level={4}>Task {essay.taskNo ?? ''}</Heading>
              {words || minimum ? (
                <Text type="supporting">{[words, minimum].filter(Boolean).join(' · ')}</Text>
              ) : null}
              <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
                {essay.text?.trim() ? essay.text : '未作答'}
              </Text>
              {model ? (
                <Stack gap={1}>
                  <Text type="label">范文，不是你的答案</Text>
                  <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
                    {model}
                  </Text>
                </Stack>
              ) : null}
            </Stack>
          </Card>
        );
      })}
    </Stack>
  );
}

export default function ExamReportPage() {
  const { attemptId = '' } = useParams();
  const triedReplay = useRef(new Set<string>());
  const [replayNeedsManual, setReplayNeedsManual] = useState(false);
  const { data, error, isLoading, isFetching, refetch, dataUpdatedAt } = useQuery({
    queryKey: ['ielts', 'exam-report', attemptId],
    enabled: Boolean(attemptId),
    queryFn: () => fetchExamReport(attemptId),
    retry: (failureCount, err) => !(err instanceof BusinessError) && failureCount < 1,
  });

  const replayUrl = textOrNull(data?.audioReplay?.url) ?? '';
  const expiresInSec = data?.audioReplay?.expiresInSec;

  const refreshReplay = useCallback(
    (manual: boolean) => {
      if (!replayUrl && !manual) return;
      if (manual) {
        triedReplay.current.clear();
      } else if (
        !replayUrl ||
        triedReplay.current.has(replayUrl) ||
        triedReplay.current.size >= 3
      ) {
        setReplayNeedsManual(true);
        return;
      } else {
        triedReplay.current.add(replayUrl);
      }
      setReplayNeedsManual(false);
      void refetch();
    },
    [refetch, replayUrl],
  );

  useEffect(() => {
    if (!replayUrl || typeof expiresInSec !== 'number' || !Number.isFinite(expiresInSec)) return;
    if (expiresInSec <= 0 || !dataUpdatedAt) return;
    const expireAt = dataUpdatedAt + expiresInSec * 1000;
    const delay = expireAt - Date.now() - 15_000;
    if (delay <= 0) {
      refreshReplay(false);
      return;
    }
    const timer = window.setTimeout(() => refreshReplay(false), delay);
    return () => window.clearTimeout(timer);
  }, [replayUrl, expiresInSec, dataUpdatedAt, refreshReplay]);

  if (isLoading) return <Thinking variant="page" />;

  if (error instanceof BusinessError) {
    return (
      <IeltsPageShell>
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            考试报告
          </p>
          <h1 className="shell-display">无法查看报告</h1>
          <p>{error.message}</p>
          <Link to="/ielts/records" className="shell-cta shell-cta-sm">
            返回考试记录
          </Link>
        </div>
      </IeltsPageShell>
    );
  }

  if (error || !data) {
    return (
      <IeltsPageShell>
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            考试报告
          </p>
          <h1 className="shell-display">报告加载失败</h1>
          <p>请回到记录列表后再打开。</p>
          <Link to="/ielts/records" className="shell-cta shell-cta-sm">
            返回考试记录
          </Link>
        </div>
      </IeltsPageShell>
    );
  }

  if (data.status === 'voided') {
    return (
      <IeltsPageShell>
        <Stack gap={2}>
          <Text type="supporting">
            <Link to="/ielts/records" className="shell-link">
              考试记录
            </Link>
            {' / 报告'}
          </Text>
          <Heading level={1} className="shell-display">
            本场已作废
          </Heading>
          <Text type="body">不计入成绩</Text>
          {textOrNull(data.voidReason) ? <Text type="body">{data.voidReason}</Text> : null}
        </Stack>
      </IeltsPageShell>
    );
  }

  const scores = examScoreEntries(data.scores);
  const items = Array.isArray(data.items) ? data.items : [];
  const essays = Array.isArray(data.essays) ? data.essays : [];
  const notice = writingNoticeText(data);
  const submitted =
    typeof data.submittedAt === 'number' && Number.isFinite(data.submittedAt)
      ? formatEpochMs(data.submittedAt)
      : null;
  const duration = formatDurationMs(data.durationMs);
  const reason = data.submitReason ? SUBMIT_REASON_LABEL[data.submitReason] : null;
  const typeLabel = examTypeLabel(data.examType);
  const showMissingSource =
    items.length > 0 && items.every((item) => !hasReviewText(item)) && !replayUrl;
  const studentNotes = textOrNull(data.notes);

  return (
    <IeltsPageShell>
      <Stack gap={2}>
        <Text type="supporting">
          <Link to="/ielts/records" className="shell-link">
            考试记录
          </Link>
          {' / 报告'}
        </Text>
        <Heading level={1} className="shell-display">
          考试报告
        </Heading>
        <Text type="body">{disclaimerText(data)}</Text>
        <Text type="supporting">
          {[
            examKindLabel(data.kind),
            examAttemptStatusLabel(data.status),
            typeLabel,
            data.setId ? `套题 ${data.setId}` : null,
          ]
            .filter((item): item is string => Boolean(item))
            .join(' · ')}
        </Text>
        <Text type="supporting">
          {[submitted ? `交卷 ${submitted}` : null, duration ? `用时 ${duration}` : null, reason]
            .filter((item): item is string => Boolean(item))
            .join(' · ')}
        </Text>
      </Stack>

      {scores.length > 0 ? (
        <Grid columns={{ minWidth: 140, max: 4 }} gap={3}>
          {scores.map((entry) => (
            <Card key={entry.label} padding={4}>
              <Stack gap={1}>
                <Text type="label" color="secondary">
                  {entry.label}
                </Text>
                <Heading level={2}>{entry.value}</Heading>
              </Stack>
            </Card>
          ))}
        </Grid>
      ) : null}

      {replayUrl ? (
        <Stack gap={2}>
          <Heading level={4}>听力回放</Heading>
          {/* 完整 URL 作 key：播放器忽略签名 query，过期后必须换一个实例。 */}
          <AudioPlayer key={replayUrl} src={replayUrl} onError={() => refreshReplay(false)} />
          {replayNeedsManual ? (
            <button
              type="button"
              className="shell-cta shell-cta-sm shell-cta-ghost"
              disabled={isFetching}
              onClick={() => refreshReplay(true)}
            >
              重新获取回放
            </button>
          ) : null}
        </Stack>
      ) : null}

      {showMissingSource ? <p className="ielts-exam-banner">{EXAM_NO_SOURCE_NOTICE}</p> : null}
      {items.length > 0 ? <ReportItems items={items} /> : null}
      {essays.length > 0 || notice ? <ReportEssays essays={essays} notice={notice} /> : null}
      {studentNotes ? (
        <Card padding={4}>
          <Stack gap={2}>
            <Heading level={4}>考场笔记</Heading>
            <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
              {data.notes}
            </Text>
          </Stack>
        </Card>
      ) : null}
    </IeltsPageShell>
  );
}
