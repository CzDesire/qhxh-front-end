import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { BusinessError } from '@qhxh/api';
import { AudioPlayer, Card, Grid, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import {
  fetchExamReport,
  pinExamPortrait,
  rescoreExam,
  type ExamReport,
  type ExamReportEssay,
  type ExamReportItem,
  type ExamSpeakingDetail,
  type ExamTeacherScore,
  type ExamWritingDetail,
} from '../../features/ielts/exam/api';
import {
  EXAM_NO_SOURCE_NOTICE,
  EXAM_SCORE_DISCLAIMER,
  examActionErrorMessage,
  examAttemptStatusLabel,
  examKindLabel,
  examScoreEntries,
  examTypeLabel,
  formatDurationMs,
  formatEpochMs,
  formatExamAnswer,
  serverText,
  speakingBandText,
  speakingCriterionLines,
  speakingMetricLines,
  speakingRecordings,
  speakingVoiceByPartLines,
  speakingVoiceText,
  teacherEstimateBySkill,
  teacherNoteViews,
  teacherWritingCriteria,
  writingBandText,
  writingCriterionLines,
  writingNoticeText,
  writingSuggestions,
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

function WritingTasks({ detail }: { detail: ExamWritingDetail | null | undefined }) {
  if (!detail) return null;
  const tasks = [
    { title: 'Task 1', taskNo: 1 as const, task: detail.task1 },
    { title: 'Task 2', taskNo: 2 as const, task: detail.task2 },
  ];
  const blocks = tasks.flatMap((item) => {
    const lines = writingCriterionLines(item.task?.criteria, item.taskNo);
    const comment = textOrNull(item.task?.comment);
    const suggestions = writingSuggestions(item.task?.suggestions);
    if (!lines && !comment && suggestions.length === 0) return [];
    return [{ ...item, lines, comment, suggestions }];
  });
  const band = writingBandText(detail);
  if (band == null && blocks.length === 0) return null;
  return (
    <Stack gap={3}>
      <Heading level={4}>写作小分</Heading>
      {band != null ? <Text type="body">写作 {band}</Text> : null}
      {blocks.map((item) => (
        <Card key={item.title} padding={4}>
          <Stack gap={2}>
            <Heading level={4}>{item.title}</Heading>
            {item.lines ? (
              <Stack gap={1}>
                {item.lines.map((line) => (
                  <Text key={line.key} type="body">
                    {line.label} {line.value}
                  </Text>
                ))}
              </Stack>
            ) : null}
            {item.comment ? <Text type="body">{item.comment}</Text> : null}
            {item.suggestions.length > 0 ? (
              <Stack gap={1}>
                {item.suggestions.map((suggestion, index) => (
                  <Text key={`${suggestion.category ?? 'note'}-${index}`} type="supporting">
                    {[suggestion.category, suggestion.quote].filter(Boolean).join('：')}
                  </Text>
                ))}
              </Stack>
            ) : null}
          </Stack>
        </Card>
      ))}
    </Stack>
  );
}

function SpeakingDetail({
  detail,
  attemptId,
  showBand,
  onExpired,
}: {
  detail: ExamSpeakingDetail | null | undefined;
  attemptId: string;
  showBand: boolean;
  onExpired: (url: string) => void;
}) {
  if (!detail) return null;
  const band = showBand ? speakingBandText(detail) : null;
  const criteria = speakingCriterionLines(detail.criteria);
  const comment = serverText(detail.comment);
  const suggestions = writingSuggestions(detail.suggestions);
  const transcript = serverText(detail.transcript);
  const metrics = speakingMetricLines(detail.metrics);
  const voice = speakingVoiceText(detail.voiceMs);
  const voiceParts = speakingVoiceByPartLines(detail.voiceMsByPart);
  const recordings = speakingRecordings(detail.recordings);
  const failure = serverText(detail.notice) ?? serverText(detail.failureReason);
  const recordingNotice = serverText(detail.recordingNotice);
  const hasBody =
    band != null ||
    criteria.length > 0 ||
    comment != null ||
    suggestions.length > 0 ||
    transcript != null ||
    metrics.length > 0 ||
    voice != null ||
    voiceParts.length > 0 ||
    recordings.length > 0 ||
    failure != null ||
    recordingNotice != null;
  if (!hasBody) return null;
  return (
    <Stack gap={3}>
      <Heading level={4}>口语小分</Heading>
      {detail.mode === 'live' ? (
        <Link to={`/ielts/speaking/report/${attemptId}`} className="shell-link">
          查看单科口语报告 →
        </Link>
      ) : null}
      {band != null ? <Text type="body">口语 {band}</Text> : null}
      {failure ? <p className="ielts-exam-banner">{failure}</p> : null}
      {recordingNotice ? <p className="ielts-exam-banner">{recordingNotice}</p> : null}
      {criteria.length > 0 ? (
        <Card padding={4}>
          <Stack gap={1}>
            {criteria.map((line) => (
              <Text key={line.key} type="body">
                {line.label} {line.value}
              </Text>
            ))}
          </Stack>
        </Card>
      ) : null}
      {comment ? (
        <Card padding={4}>
          <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
            {comment}
          </Text>
        </Card>
      ) : null}
      {suggestions.length > 0 ? (
        <Stack gap={1}>
          {suggestions.map((suggestion, index) => (
            <Text key={`${suggestion.category ?? 'note'}-${index}`} type="supporting">
              {[suggestion.category, suggestion.quote].filter(Boolean).join('：')}
            </Text>
          ))}
        </Stack>
      ) : null}
      {voice != null || voiceParts.length > 0 || metrics.length > 0 ? (
        <Card padding={4}>
          <Stack gap={1}>
            {voice != null ? (
              <Text type="body" hasTabularNumbers>
                有效语音 {voice}
              </Text>
            ) : null}
            {voiceParts.map((line) => (
              <Text key={line.key} type="supporting" hasTabularNumbers>
                {line.label} 有效语音 {line.value}
              </Text>
            ))}
            {metrics.map((line) => (
              <Text key={line.key} type="body" hasTabularNumbers>
                {line.label} {line.value}
              </Text>
            ))}
          </Stack>
        </Card>
      ) : null}
      {transcript ? (
        <Card padding={4}>
          <Stack gap={2}>
            <Heading level={4}>口语转写</Heading>
            <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
              {transcript}
            </Text>
          </Stack>
        </Card>
      ) : null}
      {recordings.length > 0 ? (
        <Stack gap={3}>
          <Heading level={4}>分段录音</Heading>
          {recordings.map((recording) => {
            const partLabel =
              recording.part === 1 || recording.part === 2 || recording.part === 3
                ? `Part ${recording.part}`
                : '口语';
            const duration =
              recording.durationMs != null && recording.durationMs > 0
                ? formatDurationMs(recording.durationMs)
                : null;
            const recordedVoice =
              recording.voiceMs != null && recording.voiceMs > 0
                ? formatDurationMs(recording.voiceMs)
                : null;
            return (
              <Card key={`${recording.questionId}-${recording.url}`} padding={4}>
                <Stack gap={2}>
                  <Text type="label">
                    {partLabel}
                    {recording.qNo > 0 ? ` · 第 ${recording.qNo} 题` : ''}
                  </Text>
                  {duration || recordedVoice ? (
                    <Text type="supporting" hasTabularNumbers>
                      {[
                        duration ? `录音 ${duration}` : null,
                        recordedVoice ? `有效语音 ${recordedVoice}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  ) : null}
                  {recording.transcript ? (
                    <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
                      {recording.transcript}
                    </Text>
                  ) : null}
                  {/* 完整 URL 作 key：签名过期后必须换一个播放器实例。 */}
                  <AudioPlayer
                    key={recording.url}
                    src={recording.url}
                    onError={() => onExpired(recording.url)}
                  />
                </Stack>
              </Card>
            );
          })}
        </Stack>
      ) : null}
    </Stack>
  );
}

function TeacherWritingEstimate({ teacherScore }: { teacherScore: ExamTeacherScore | null }) {
  const rows = teacherWritingCriteria(teacherScore?.writing);
  if (rows.length === 0) return null;
  const band = teacherEstimateBySkill(teacherScore).writing;
  return (
    <Card padding={4}>
      <Stack gap={2}>
        <Heading level={4}>教师估分</Heading>
        {band ? <Text type="body">写作 {band}</Text> : null}
        <Stack gap={1}>
          {rows.map((row) => (
            <Text key={row.key} type="body">
              {row.label} {row.value}
            </Text>
          ))}
        </Stack>
      </Stack>
    </Card>
  );
}

function TeacherNotes({ notes }: { notes: unknown }) {
  const views = teacherNoteViews(notes);
  if (views.length === 0) return null;
  return (
    <Stack gap={3}>
      <Heading level={4}>教师旁注</Heading>
      {views.map((note, index) => (
        <Card key={`${note.name}-${note.time ?? index}`} padding={4}>
          <Stack gap={1}>
            <Text type="label">
              {note.name}
              {note.time ? ` · ${note.time}` : ''}
            </Text>
            {note.body ? (
              <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
                {note.body}
              </Text>
            ) : null}
          </Stack>
        </Card>
      ))}
    </Stack>
  );
}

function ReportActions({
  attemptId,
  status,
  onChanged,
}: {
  attemptId: string;
  status: string;
  onChanged: () => void;
}) {
  const queryClient = useQueryClient();
  const pinInflight = useRef(false);
  const rescoreInflight = useRef(false);
  const [pinPending, setPinPending] = useState(false);
  const [rescorePending, setRescorePending] = useState(false);
  const [rescoreLocked, setRescoreLocked] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const pin = () => {
    if (pinInflight.current) return;
    pinInflight.current = true;
    setPinPending(true);
    setMessage(null);
    void pinExamPortrait(attemptId)
      .then(() => {
        setMessage('已标记计入水平');
        onChanged();
        void queryClient.invalidateQueries({ queryKey: ['ielts', 'exam-portrait'] });
      })
      .catch((error: unknown) => {
        setMessage(examActionErrorMessage(error) ?? '没有完成');
      })
      .finally(() => {
        pinInflight.current = false;
        setPinPending(false);
      });
  };

  const rescore = () => {
    if (rescoreInflight.current || rescoreLocked) return;
    rescoreInflight.current = true;
    setRescorePending(true);
    setMessage(null);
    void rescoreExam(attemptId)
      .then(() => {
        setRescoreLocked(true);
        setMessage('已提交重新判分');
        onChanged();
      })
      .catch((error: unknown) => {
        if (error instanceof BusinessError && error.code === 42901) setRescoreLocked(true);
        setMessage(examActionErrorMessage(error) ?? '没有完成');
      })
      .finally(() => {
        rescoreInflight.current = false;
        setRescorePending(false);
      });
  };

  return (
    <Stack gap={2}>
      <Stack direction="horizontal" gap={2} wrap="wrap">
        <button
          type="button"
          className="shell-cta shell-cta-sm shell-cta-ghost"
          disabled={pinPending}
          onClick={pin}
        >
          标为计入水平
        </button>
        {status === 'score_failed' ? (
          <button
            type="button"
            className="shell-cta shell-cta-sm"
            disabled={rescorePending || rescoreLocked}
            onClick={rescore}
          >
            重新判分
          </button>
        ) : null}
      </Stack>
      {message ? <p className="ielts-exam-banner">{message}</p> : null}
    </Stack>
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
  const triedSpeakingRecordings = useRef(new Set<string>());
  const [replayNeedsManual, setReplayNeedsManual] = useState(false);
  const [speakingNeedsManual, setSpeakingNeedsManual] = useState(false);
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

  const refreshSpeakingRecording = useCallback(
    (url: string) => {
      if (!url) return;
      if (triedSpeakingRecordings.current.has(url) || triedSpeakingRecordings.current.size >= 3) {
        setSpeakingNeedsManual(true);
        return;
      }
      triedSpeakingRecordings.current.add(url);
      void refetch();
    },
    [refetch],
  );

  const refreshSpeakingNow = useCallback(() => {
    triedSpeakingRecordings.current.clear();
    setSpeakingNeedsManual(false);
    void refetch();
  }, [refetch]);

  useEffect(() => {
    triedSpeakingRecordings.current.clear();
    setSpeakingNeedsManual(false);
  }, [attemptId]);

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
  const teacher = teacherEstimateBySkill(data.teacherScore);
  const teacherByLabel: Record<string, string | undefined> = {
    听力: teacher.listening,
    阅读: teacher.reading,
    写作: teacher.writing,
    口语: teacher.speaking,
  };
  const shownLabels = new Set(scores.map((entry) => entry.label));
  const teacherOnly = (
    [
      ['listening', '听力'],
      ['reading', '阅读'],
      ['writing', '写作'],
      ['speaking', '口语'],
    ] as const
  )
    .filter(([key, label]) => teacher[key] && !shownLabels.has(label))
    .map(([, label]) => ({ label, value: teacherByLabel[label] ?? '' }));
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
  const part2Notes = textOrNull(data.part2Notes);

  return (
    <IeltsPageShell>
      <Stack gap={2}>
        <Text type="supporting">
          <Link to="/ielts/records" className="shell-link">
            考试记录
          </Link>
          {' / 报告 · '}
          <Link to="/ielts/portrait" className="shell-link">
            阶段画像
          </Link>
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

      <ReportActions
        attemptId={data.attemptId}
        status={data.status}
        onChanged={() => void refetch()}
      />

      {scores.length > 0 || teacherOnly.length > 0 ? (
        <Grid columns={{ minWidth: 140, max: 4 }} gap={3}>
          {scores.map((entry) => {
            const estimate = teacherByLabel[entry.label];
            return (
              <Card key={entry.label} padding={4}>
                <Stack gap={1}>
                  <Text type="label" color="secondary">
                    {entry.label}
                  </Text>
                  <Heading level={2}>{entry.value}</Heading>
                  {estimate ? <Text type="supporting">教师估分 {estimate}</Text> : null}
                </Stack>
              </Card>
            );
          })}
          {teacherOnly.map((entry) => (
            <Card key={`teacher-${entry.label}`} padding={4}>
              <Stack gap={1}>
                <Text type="label" color="secondary">
                  {entry.label}
                </Text>
                <Text type="body">教师估分 {entry.value}</Text>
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
      <WritingTasks detail={data.writingDetail} />
      <SpeakingDetail
        detail={data.speakingDetail}
        attemptId={data.attemptId}
        showBand={!shownLabels.has('口语')}
        onExpired={refreshSpeakingRecording}
      />
      {speakingNeedsManual ? (
        <button
          type="button"
          className="shell-cta shell-cta-sm shell-cta-ghost"
          disabled={isFetching}
          onClick={refreshSpeakingNow}
        >
          重新获取口语录音
        </button>
      ) : null}
      <TeacherWritingEstimate teacherScore={data.teacherScore} />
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
      {part2Notes ? (
        <Card padding={4}>
          <Stack gap={2}>
            <Heading level={4}>Part 2 准备笔记</Heading>
            <Text type="body" style={{ whiteSpace: 'pre-wrap' }}>
              {part2Notes}
            </Text>
          </Stack>
        </Card>
      ) : null}
      <TeacherNotes notes={data.notesFromTeachers} />
    </IeltsPageShell>
  );
}
