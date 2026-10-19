import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BusinessError } from '@qhxh/api';
import { Card, CheckboxInput, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import { RadioList, RadioListItem } from '@astryxdesign/core';
import type { IeltsSetDetail, IeltsSetListItem } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import {
  fetchExamRecords,
  fetchSpeakingConsent,
  startSpeakingExam,
  type ExamRecord,
  type SpeakingConsent,
} from '../../features/ielts/exam/api';
import {
  examAttemptStatusLabel,
  examDateTitle,
  formatEpochMs,
} from '../../features/ielts/exam/display';
import {
  filterPairingCandidates,
  speakingSetupReady,
  speakingStartChoice,
  SPEAKING_UNLINKED,
} from '../../features/ielts/exam/speaking';
import { useSpeakingRecorder } from '../../features/ielts/exam/useSpeakingRecorder';
import { useIeltsSetDetail } from '../../features/ielts/hooks/useIeltsSetDetail';
import '../../features/ielts/ielts.css';

const TEST_MS = 3_000;

type SetupSet = IeltsSetDetail & Pick<IeltsSetListItem, 'speakingAvailable'>;
type TestState = 'idle' | 'recording' | 'ready';

function candidateTitle(record: ExamRecord): string {
  const title = record.setTitle?.trim() || `套题 ${record.setId}`;
  const submitted =
    typeof record.submittedAt === 'number' ? formatEpochMs(record.submittedAt) : '交卷时间未知';
  return `${title} · ${examAttemptStatusLabel(record.status)} · ${submitted}`;
}

export default function SpeakingSetupPage() {
  const { setId = '' } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useIeltsSetDetail(setId);
  const detail = data as SetupSet | undefined;
  const available = detail?.speakingAvailable === true;

  const [consent, setConsent] = useState<SpeakingConsent>({ text: '', retentionDays: 0 });
  const [consentError, setConsentError] = useState<string | null>(null);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [candidates, setCandidates] = useState<ExamRecord[] | null>(null);
  const [candidateError, setCandidateError] = useState<string | null>(null);
  const [pairingChoice, setPairingChoice] = useState('');
  const [testState, setTestState] = useState<TestState>('idle');
  const [testBlobUrl, setTestBlobUrl] = useState<string | null>(null);
  const [testConfirmed, setTestConfirmed] = useState(false);
  const [starting, setStarting] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [activeAttempt, setActiveAttempt] = useState<{
    attemptId: string;
    kind: string;
  } | null>(null);

  const testTimerRef = useRef<number | null>(null);
  const recorder = useSpeakingRecorder('setup');
  const { startTest, stopTest, supported, error: recorderError, clearError } = recorder;

  const loadConsent = useCallback(async () => {
    setConsentError(null);
    try {
      setConsent(await fetchSpeakingConsent());
    } catch (error) {
      setConsentError(
        error instanceof BusinessError ? error.message : '无法获取录音条款，请重试。',
      );
    }
  }, []);

  const loadCandidates = useCallback(async () => {
    if (!setId) return;
    setCandidates(null);
    setCandidateError(null);
    try {
      const records = await fetchExamRecords({ setId, pageSize: 50 });
      const next = filterPairingCandidates(records.rows, setId, Date.now());
      setCandidates(next);
      setPairingChoice((previous) => {
        if (!previous || previous === SPEAKING_UNLINKED) return previous;
        return next.some((row) => row.attemptId === previous) ? previous : '';
      });
    } catch (error) {
      setCandidates([]);
      setCandidateError(
        error instanceof BusinessError ? error.message : '无法加载可关联的笔试场次。',
      );
    }
  }, [setId]);

  useEffect(() => {
    if (!available) return;
    void loadConsent();
    void loadCandidates();
  }, [available, loadCandidates, loadConsent]);

  useEffect(() => {
    if (!testBlobUrl) return;
    return () => URL.revokeObjectURL(testBlobUrl);
  }, [testBlobUrl]);

  useEffect(() => {
    return () => {
      if (testTimerRef.current != null) window.clearTimeout(testTimerRef.current);
    };
  }, []);

  const runTestRecording = useCallback(async () => {
    if (testState === 'recording') return;
    if (testBlobUrl) setTestBlobUrl(null);
    setTestConfirmed(false);
    setTestState('recording');
    const started = await startTest();
    if (!started) {
      setTestState('idle');
      return;
    }
    testTimerRef.current = window.setTimeout(() => {
      testTimerRef.current = null;
      void stopTest().then((result) => {
        if (result && result.blob.size > 0) {
          setTestBlobUrl(URL.createObjectURL(result.blob));
          setTestState('ready');
        } else {
          setTestState('idle');
        }
      });
    }, TEST_MS);
  }, [startTest, stopTest, testBlobUrl, testState]);

  const setupReady = speakingSetupReady({
    consentAccepted,
    pairingChoice,
    testConfirmed,
    supported,
    candidatesLoaded: candidates != null,
    starting,
  });

  const startExam = useCallback(async () => {
    if (!setupReady || starting || !available || !setId) return;
    setStarting(true);
    setSetupError(null);
    setActiveAttempt(null);
    try {
      const choice = speakingStartChoice(pairingChoice);
      if (!choice) return;
      const result = await startSpeakingExam({
        setId,
        linkedLrwAttemptId: choice.linkedLrwAttemptId,
        confirmUnlinked: choice.confirmUnlinked,
        consent: true,
      });
      if (!result?.attemptId) {
        setSetupError('没有拿到场次编号');
        return;
      }
      navigate(`/ielts/exam/${result.attemptId}/speaking`, { replace: true });
    } catch (error) {
      if (error instanceof BusinessError) {
        if (error.code === 40901) {
          const payload =
            error.data && typeof error.data === 'object'
              ? (error.data as { activeAttemptId?: unknown; activeKind?: unknown })
              : null;
          const activeId =
            payload && payload.activeAttemptId != null ? String(payload.activeAttemptId) : '';
          const activeKind =
            payload && payload.activeKind != null ? String(payload.activeKind) : '';
          if (activeId) setActiveAttempt({ attemptId: activeId, kind: activeKind });
          setSetupError(error.message);
          return;
        }
        if (error.code === 40904) {
          setSetupError(error.message);
          void loadCandidates();
          return;
        }
        setSetupError(error.message);
        return;
      }
      setSetupError('开考失败，请检查网络后重试。');
    } finally {
      setStarting(false);
    }
  }, [available, loadCandidates, navigate, pairingChoice, setId, setupReady, starting]);

  if (isLoading) return <Thinking variant="page" label="加载中…" />;

  if (isError || !detail) {
    return (
      <IeltsPageShell>
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            口语
          </p>
          <h1 className="shell-display">套题不存在或加载失败</h1>
          <p>请返回真题列表另选一套。</p>
          <Link to="/ielts/practice" className="shell-cta shell-cta-sm">
            返回列表
          </Link>
        </div>
      </IeltsPageShell>
    );
  }

  const heading = examDateTitle(detail);

  if (!available) {
    return (
      <IeltsPageShell>
        <Stack gap={3}>
          <Text type="supporting">
            <Link to="/ielts/practice" className="shell-link">
              真题
            </Link>
            {' / '}
            {heading}
          </Text>
          <Heading level={1} className="shell-display">
            口语考试入场准备
          </Heading>
          <Text type="body">本场口语暂未开放，请选择已开放口语的套题。</Text>
          <div>
            <Link to={`/ielts/practice/${setId}`} className="shell-cta shell-cta-sm">
              返回套题
            </Link>
          </div>
        </Stack>
      </IeltsPageShell>
    );
  }

  return (
    <IeltsPageShell>
      <Stack gap={4}>
        <Stack gap={1}>
          <Text type="supporting">
            <Link to="/ielts/practice" className="shell-link">
              真题
            </Link>
            {' / '}
            <Link to={`/ielts/practice/${setId}`} className="shell-link">
              {heading}
            </Link>
            {' / 口语'}
          </Text>
          <Heading level={1} className="shell-display">
            口语考试入场准备
          </Heading>
          <Text type="body">
            本场口语会全程录音。请先阅读录音条款、确认关联场次，并完成麦克风试录。
          </Text>
        </Stack>

        <Card padding={4}>
          <Stack gap={3}>
            <Heading level={3}>录音同意</Heading>
            <Text type="body">{consent.text || '正在获取录音条款…'}</Text>
            {consent.retentionDays > 0 ? (
              <Text type="supporting">
                录音默认保留 {consent.retentionDays} 天，仅用于判分、教师复盘和考后回放。
              </Text>
            ) : null}
            {consentError ? (
              <Stack gap={2}>
                <Text type="body" role="alert" style={{ color: 'var(--color-error)' }}>
                  {consentError}
                </Text>
                <button
                  type="button"
                  className="shell-cta shell-cta-sm shell-cta-ghost"
                  onClick={() => void loadConsent()}
                >
                  重新获取条款
                </button>
              </Stack>
            ) : null}
            <CheckboxInput
              label="我已阅读并同意上述录音条款"
              value={consentAccepted}
              onChange={setConsentAccepted}
              isDisabled={!consent.text}
            />
          </Stack>
        </Card>

        <Card padding={4}>
          <Stack gap={3}>
            <Heading level={3}>关联笔试场次</Heading>
            <Text type="supporting">
              关联后口语成绩可并入同一套题。选择“不计入总分”时，本场口语单独成记录，不并入任何笔试总分。
            </Text>
            {candidates == null ? (
              <Text type="supporting">正在加载可关联的笔试场次…</Text>
            ) : (
              <RadioList label="关联场次" value={pairingChoice} onChange={setPairingChoice}>
                {candidates.map((row) => (
                  <RadioListItem
                    key={row.attemptId}
                    value={row.attemptId}
                    label={candidateTitle(row)}
                  />
                ))}
                <RadioListItem value={SPEAKING_UNLINKED} label="不计入总分（不关联笔试）" />
              </RadioList>
            )}
            {candidateError ? (
              <Stack gap={2}>
                <Text type="body" role="alert" style={{ color: 'var(--color-error)' }}>
                  {candidateError}
                </Text>
                <button
                  type="button"
                  className="shell-cta shell-cta-sm shell-cta-ghost"
                  onClick={() => void loadCandidates()}
                >
                  重新加载场次
                </button>
              </Stack>
            ) : null}
            {candidates != null && candidates.length === 0 && !candidateError ? (
              <Text type="supporting">
                没有可关联的笔试场次。选择“不计入总分”可以单独开始口语。
              </Text>
            ) : null}
          </Stack>
        </Card>

        <Card padding={4}>
          <Stack gap={3}>
            <Heading level={3}>麦克风检查</Heading>
            {!supported ? (
              <Text type="body" style={{ color: 'var(--color-error)' }}>
                当前浏览器不支持录音，请使用 Chrome 或 Edge。
              </Text>
            ) : (
              <Text type="supporting">试录 3 秒并回放。试录音不会进入正式考试录音。</Text>
            )}
            <Stack direction="horizontal" gap={2} wrap="wrap" vAlign="center">
              <button
                type="button"
                className="shell-cta shell-cta-sm shell-cta-ghost"
                disabled={!supported || testState === 'recording'}
                onClick={() => void runTestRecording()}
              >
                {testState === 'recording'
                  ? '试录中…'
                  : testState === 'ready'
                    ? '重新试录'
                    : '试录 3 秒'}
              </button>
              {testState === 'recording' ? (
                <Text type="supporting">正在试录，请说一两句话…</Text>
              ) : null}
            </Stack>
            {testBlobUrl ? (
              // The candidate's own test recording has no caption source.
              // eslint-disable-next-line jsx-a11y/media-has-caption
              <audio controls src={testBlobUrl} style={{ width: '100%' }} />
            ) : null}
            {testBlobUrl ? (
              <CheckboxInput
                label="我能听到刚才的回放"
                value={testConfirmed}
                onChange={setTestConfirmed}
              />
            ) : null}
            {recorderError ? (
              <Stack gap={2}>
                <Text type="body" style={{ color: 'var(--color-error)' }}>
                  {recorderError}
                </Text>
                <button
                  type="button"
                  className="shell-cta shell-cta-sm shell-cta-ghost"
                  onClick={clearError}
                >
                  知道了
                </button>
              </Stack>
            ) : null}
          </Stack>
        </Card>

        {activeAttempt ? (
          <Text type="body">
            你还有一场进行中的考试：
            <Link
              to={
                activeAttempt.kind === 'speaking'
                  ? `/ielts/exam/${activeAttempt.attemptId}/speaking`
                  : activeAttempt.kind === 'lrw'
                    ? `/ielts/exam/${activeAttempt.attemptId}`
                    : '/ielts/records'
              }
              className="shell-link"
            >
              继续
            </Link>
          </Text>
        ) : null}

        {setupError ? (
          <Text type="body" role="alert" style={{ color: 'var(--color-error)' }}>
            {setupError}
          </Text>
        ) : null}

        <Stack direction="horizontal" gap={3} wrap="wrap" vAlign="center">
          <button
            type="button"
            className="shell-cta"
            disabled={!setupReady}
            onClick={() => void startExam()}
          >
            {starting ? '正在开始…' : '开始口语考试'}
          </button>
          <Link to={`/ielts/practice/${setId}`} className="shell-cta shell-cta-sm shell-cta-ghost">
            返回套题
          </Link>
        </Stack>
      </Stack>
    </IeltsPageShell>
  );
}
