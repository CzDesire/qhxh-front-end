import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { BusinessError } from '@qhxh/api';
import { Card, Grid, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import {
  fetchExamPortrait,
  pinExamPortrait,
  saveExamProfile,
  type ExamPortrait,
  type ExamPortraitTrendPoint,
} from '../../features/ielts/exam/api';
import {
  EXAM_SCORE_DISCLAIMER,
  PORTRAIT_EMPTY_COPY,
  TARGET_BAND_OPTIONS,
  epochText,
  examActionErrorMessage,
  examProfileBody,
  parseTargetExamDate,
  portraitCurrentLines,
  portraitErrorLines,
  portraitHasScores,
  portraitTargetView,
  portraitTrendScores,
  serverText,
  targetBandOption,
} from '../../features/ielts/exam/display';
import '../../features/ielts/exam.css';

function trendAttemptId(point: ExamPortraitTrendPoint | unknown): string {
  if (!point || typeof point !== 'object') return '';
  const id = (point as ExamPortraitTrendPoint).attemptId;
  return typeof id === 'string' ? id : '';
}

function PortraitBody({
  portrait,
  onPin,
  pendingId,
}: {
  portrait: ExamPortrait;
  onPin: (attemptId: string) => void;
  pendingId: string | null;
}) {
  const narrative = serverText(portrait.narrative);
  const nextStep = serverText(portrait.nextStep);
  const current = portraitCurrentLines(portrait.current);
  const target = portraitTargetView(portrait.target);
  const errors = portraitErrorLines(portrait.errorTypes);
  const trend = Array.isArray(portrait.trend) ? portrait.trend : [];
  const generated = epochText(portrait.generatedAt);

  return (
    <Stack gap={4}>
      {generated ? <Text type="supporting">生成于 {generated}</Text> : null}
      {narrative ? <Text type="body">{narrative}</Text> : null}
      {current.length > 0 ? (
        <Grid columns={{ minWidth: 140, max: 5 }} gap={3}>
          {current.map((entry) => (
            <Card key={entry.key} padding={4}>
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
      {target.band || target.examDate || target.gaps.length > 0 ? (
        <Card padding={4}>
          <Stack gap={2}>
            <Heading level={4}>目标</Heading>
            {target.band || target.examDate ? (
              <Text type="body">
                {[
                  target.band ? `目标分 ${target.band}` : null,
                  target.examDate ? `考试日期 ${target.examDate}` : null,
                ]
                  .filter((item): item is string => Boolean(item))
                  .join(' · ')}
              </Text>
            ) : null}
            {target.gaps.length > 0 ? (
              <Text type="body">
                与目标差距：
                {target.gaps.map((gap) => `${gap.label} ${gap.value}`).join(' · ')}
              </Text>
            ) : null}
          </Stack>
        </Card>
      ) : null}
      {trend.length > 0 ? (
        <Stack gap={3}>
          <Heading level={4}>分数走势</Heading>
          {trend.map((point, index) => {
            const attemptId = trendAttemptId(point);
            const when = epochText(point?.submittedAt);
            const scores = portraitTrendScores(point);
            return (
              <Card key={attemptId || String(index)} padding={4}>
                <Stack gap={2}>
                  <Text type="label">
                    {when ?? '场次'}
                    {attemptId ? ` · ${attemptId}` : ''}
                  </Text>
                  <Text type="body">
                    {scores.length > 0
                      ? scores.map((item) => `${item.label} ${item.value}`).join(' · ')
                      : '暂缺'}
                  </Text>
                  {attemptId ? (
                    <Stack direction="horizontal" gap={2} wrap="wrap" vAlign="center">
                      <Link to={`/ielts/records/${attemptId}`} className="shell-link">
                        查看报告
                      </Link>
                      <button
                        type="button"
                        className="shell-cta shell-cta-sm shell-cta-ghost"
                        disabled={pendingId === attemptId}
                        onClick={() => onPin(attemptId)}
                      >
                        标为计入水平
                      </button>
                    </Stack>
                  ) : null}
                </Stack>
              </Card>
            );
          })}
        </Stack>
      ) : null}
      {errors.notice || errors.rows.length > 0 ? (
        <Stack gap={2}>
          <Heading level={4}>错题类型</Heading>
          {errors.notice ? <p className="ielts-exam-banner">{errors.notice}</p> : null}
          {errors.rows.map((row, index) => (
            <Text key={`${row.label}-${index}`} type="body">
              {row.detail ? `${row.label} · ${row.detail}` : row.label}
            </Text>
          ))}
        </Stack>
      ) : null}
      {nextStep ? (
        <Stack gap={1}>
          <Heading level={4}>下一步</Heading>
          <Text type="body">{nextStep}</Text>
        </Stack>
      ) : null}
    </Stack>
  );
}

export default function ExamPortraitPage() {
  const queryClient = useQueryClient();
  const dirty = useRef(false);
  const saveInflight = useRef(false);
  const pinInflight = useRef(false);
  const [bandInput, setBandInput] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pinMessage, setPinMessage] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['ielts', 'exam-portrait'],
    queryFn: fetchExamPortrait,
    retry: (failureCount, err) => !(err instanceof BusinessError) && failureCount < 1,
  });

  const emptyPortrait = useMemo<ExamPortrait>(() => ({ empty: true }), []);
  const notFound = query.error instanceof BusinessError && query.error.code === 404;
  const portrait = notFound ? emptyPortrait : query.data;
  const failed = query.error != null && !notFound;
  const ready = portraitHasScores(portrait);

  useEffect(() => {
    if (!portrait || dirty.current) return;
    const band = portrait.target?.band;
    setBandInput(targetBandOption(typeof band === 'number' ? band : null));
    const date = portrait.target?.examDate;
    setDateInput(typeof date === 'string' && parseTargetExamDate(date) === date ? date : '');
  }, [portrait]);

  const save = () => {
    const body = examProfileBody(bandInput, dateInput);
    if (!body) {
      setFormMessage(null);
      setFormError('目标分只接受 4.0 到 9.0 的半分，考试日期须为 YYYY-MM-DD 或留空');
      return;
    }
    if (saveInflight.current) return;
    saveInflight.current = true;
    setSaving(true);
    setFormError(null);
    setFormMessage(null);
    void saveExamProfile(body)
      .then((saved) => {
        dirty.current = true;
        setBandInput(targetBandOption(saved?.targetBand));
        const date = saved?.targetExamDate;
        setDateInput(typeof date === 'string' && parseTargetExamDate(date) === date ? date : '');
        setFormMessage('已保存目标');
        void queryClient.invalidateQueries({ queryKey: ['ielts', 'exam-portrait'] });
      })
      .catch((error: unknown) => {
        setFormError(examActionErrorMessage(error) ?? '没有保存');
      })
      .finally(() => {
        saveInflight.current = false;
        setSaving(false);
      });
  };

  const pin = (attemptId: string) => {
    if (pinInflight.current) return;
    pinInflight.current = true;
    setPendingId(attemptId);
    setPinMessage(null);
    void pinExamPortrait(attemptId)
      .then(() => {
        setPinMessage('已标记计入水平');
        void queryClient.invalidateQueries({ queryKey: ['ielts', 'exam-portrait'] });
      })
      .catch((error: unknown) => {
        setPinMessage(examActionErrorMessage(error) ?? '没有完成');
      })
      .finally(() => {
        pinInflight.current = false;
        setPendingId(null);
      });
  };

  return (
    <IeltsPageShell>
      <Stack gap={2}>
        <Text type="supporting">
          <Link to="/ielts/practice" className="shell-link">
            雅思真题
          </Link>
          {' / '}
          <Link to="/ielts/records" className="shell-link">
            考试记录
          </Link>
          {' / 阶段画像'}
        </Text>
        <Heading level={1} className="shell-display">
          阶段画像
        </Heading>
        <Text type="body">{EXAM_SCORE_DISCLAIMER}</Text>
      </Stack>

      {query.isLoading ? <Thinking /> : null}
      {failed ? (
        <p className="ielts-exam-banner">
          {query.error instanceof BusinessError ? query.error.message : '画像加载失败'}
        </p>
      ) : null}
      {!query.isLoading && !failed && !ready ? (
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            阶段画像
          </p>
          <h1 className="shell-display">{PORTRAIT_EMPTY_COPY}</h1>
        </div>
      ) : null}
      {!query.isLoading && ready && portrait ? (
        <PortraitBody portrait={portrait} onPin={pin} pendingId={pendingId} />
      ) : null}
      {pinMessage ? <p className="ielts-exam-banner">{pinMessage}</p> : null}

      <Card padding={4}>
        <Stack gap={3}>
          <Heading level={4}>目标分</Heading>
          <Text type="supporting">半分，4.0 到 9.0。留空则清除。日期用 YYYY-MM-DD，或留空。</Text>
          <Stack direction="horizontal" gap={3} wrap="wrap" vAlign="end">
            <Stack gap={1}>
              <Text type="label" color="secondary">
                目标分
              </Text>
              <select
                className="exam-select"
                aria-label="目标分"
                value={bandInput}
                onChange={(event) => {
                  dirty.current = true;
                  setBandInput(event.target.value);
                }}
              >
                <option value="">不设目标分</option>
                {TARGET_BAND_OPTIONS.map((band) => (
                  <option key={band} value={band}>
                    {band}
                  </option>
                ))}
              </select>
            </Stack>
            <Stack gap={1}>
              <Text type="label" color="secondary">
                考试日期
              </Text>
              <input
                className="exam-select"
                aria-label="考试日期"
                type="date"
                value={dateInput}
                onChange={(event) => {
                  dirty.current = true;
                  setDateInput(event.target.value);
                }}
              />
            </Stack>
            <button
              type="button"
              className="shell-cta shell-cta-sm"
              disabled={saving}
              onClick={save}
            >
              保存目标
            </button>
          </Stack>
          {formError ? <p className="ielts-exam-banner">{formError}</p> : null}
          {formMessage ? <Text type="supporting">{formMessage}</Text> : null}
        </Stack>
      </Card>
    </IeltsPageShell>
  );
}
