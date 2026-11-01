import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { BusinessError } from '@qhxh/api';
import { Card, Dialog, DialogHeader, Heading, Stack, Text, Thinking } from '@qhxh/ui';
import type { IeltsExamSetRecord, IeltsSetDetail, IeltsSetListItem } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import {
  examAttemptStatusLabel,
  examDateTitle,
  examKindLabel,
  examTypeLabel,
  formatEpochMs,
  isOngoingExamStatus,
  portraitLines,
  recordScoreLines,
} from '../../features/ielts/exam/display';
import {
  abandonExam,
  fetchExamSoundcheck,
  openExamSession,
  startLrwExam,
} from '../../features/ielts/exam/api';
import { useIeltsSetDetail } from '../../features/ielts/hooks/useIeltsSetDetail';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import '../../features/ielts/ielts.css';

type ConfirmSet = IeltsSetDetail &
  Pick<
    IeltsSetListItem,
    | 'examPublishStatus'
    | 'cardStatus'
    | 'portraitScore'
    | 'attemptCount'
    | 'speakingAvailable'
    | 'homeworkDueAt'
    | 'activeAttempt'
  >;

type SoundState = 'idle' | 'loading' | 'ready' | 'unavailable' | 'error';

function loginPath(returnTo: string) {
  return `/login?return_url=${encodeURIComponent(returnTo)}`;
}

function createClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `client-${Math.random().toString(16).slice(2)}`;
}

function readActiveAttemptId(data: unknown): string | null {
  if (data == null || typeof data !== 'object') return null;
  const raw = (data as { activeAttemptId?: unknown }).activeAttemptId;
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw);
  return null;
}

function RecordRow({ record }: { record: IeltsExamSetRecord }) {
  const ongoing = isOngoingExamStatus(record.status);
  const lines = record.status === 'voided' ? [] : recordScoreLines(record.scores);
  const submitted =
    typeof record.submittedAt === 'number' ? formatEpochMs(record.submittedAt) : null;
  const href = ongoing ? `/ielts/exam/${record.attemptId}` : `/ielts/records/${record.attemptId}`;
  return (
    <div className="ielts-record-row">
      <Text type="body">
        {examKindLabel(record.kind)} · {examAttemptStatusLabel(record.status)}
        {record.status === 'voided'
          ? ' · 不计入成绩'
          : record.countsForPortrait
            ? ' · 计入水平'
            : ''}
      </Text>
      {submitted ? <Text type="supporting">{submitted}</Text> : null}
      {lines.length > 0 ? <Text type="supporting">{lines.join(' · ')}</Text> : null}
      <Link to={href} className="shell-link">
        {ongoing ? '继续考试' : '查看报告'}
      </Link>
    </div>
  );
}

export default function SetPracticePage() {
  const { setId = '' } = useParams();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const { data, isLoading, isError, refetch } = useIeltsSetDetail(setId);
  const detail = data as ConfirmSet | undefined;
  const { canPractice, isAuthenticated } = useMembership();
  const clientIdRef = useRef(createClientId());
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadedSoundRef = useRef('');
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [unlockDescription, setUnlockDescription] = useState<string | undefined>();
  const [abandonOpen, setAbandonOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [abandoning, setAbandoning] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [conflictId, setConflictId] = useState<string | null>(null);
  const [soundState, setSoundState] = useState<SoundState>('idle');
  const [soundUrl, setSoundUrl] = useState('');
  const [played, setPlayed] = useState(false);
  const [heard, setHeard] = useState(false);
  const [playbackFailed, setPlaybackFailed] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth);

  const widthOk = Number.isFinite(viewportWidth) && viewportWidth >= 1024;
  const activeAttempt = detail?.activeAttempt?.attemptId ? detail.activeAttempt : null;

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setSoundState('idle');
      setSoundUrl('');
      setPlayed(false);
      setHeard(false);
      setPlaybackFailed(false);
      return;
    }
    let cancelled = false;
    setSoundState('loading');
    setPlaybackFailed(false);
    fetchExamSoundcheck()
      .then((payload) => {
        if (cancelled) return;
        if (!payload || typeof payload.url !== 'string' || !payload.url) {
          setSoundState('unavailable');
          setNotice('未开启或试音未配置');
          return;
        }
        setSoundUrl(payload.url);
        setSoundState('ready');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (!(err instanceof BusinessError)) throw err;
        if (err.code === 503) {
          setSoundState('unavailable');
          setNotice('未开启或试音未配置');
          return;
        }
        setSoundState('error');
        setNotice(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    setPlayed(false);
    setHeard(false);
    setPlaybackFailed(false);
    loadedSoundRef.current = '';
    audioRef.current?.pause();
  }, [soundUrl]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  const playSoundcheck = async () => {
    if (!soundUrl) return;
    const audio = audioRef.current ?? new Audio();
    audioRef.current = audio;
    if (loadedSoundRef.current !== soundUrl) {
      audio.src = soundUrl;
      loadedSoundRef.current = soundUrl;
    }
    audio.onplaying = () => {
      setPlayed(true);
      setPlaybackFailed(false);
    };
    audio.onerror = () => {
      setPlayed(false);
      setHeard(false);
      setPlaybackFailed(true);
    };
    try {
      await audio.play();
    } catch {
      setPlayed(false);
      setHeard(false);
      setPlaybackFailed(true);
    }
  };

  useEffect(() => {
    if (hash !== '#records' || !detail) return;
    document.getElementById('records')?.scrollIntoView({ block: 'start' });
  }, [hash, detail]);

  const applyBusinessError = (err: BusinessError) => {
    if (err.code === 403) {
      setUnlockDescription(err.message || undefined);
      setUnlockOpen(true);
      return;
    }
    if (err.code === 40901) {
      setConflictId(readActiveAttemptId(err.data));
      setNotice(err.message || '已有进行中的考试');
      return;
    }
    if (err.code === 42201) {
      setNotice('套题未上架');
      return;
    }
    if (err.code === 42203) {
      setNotice('请使用电脑');
      return;
    }
    if (err.code === 503) {
      setSoundState('unavailable');
      setNotice('未开启或试音未配置');
      return;
    }
    setNotice(err.message || '请求失败');
  };

  const guardEntry = (dest: string) => {
    if (!isAuthenticated) {
      if (detail?.isFree) {
        navigate(loginPath(dest));
        return false;
      }
      setUnlockDescription(undefined);
      setUnlockOpen(true);
      return false;
    }
    if (!detail?.isFree && !canPractice) {
      setUnlockDescription(undefined);
      setUnlockOpen(true);
      return false;
    }
    return true;
  };

  const openSpeaking = () => {
    if (detail?.speakingAvailable !== true) return;
    const dest = `/ielts/speaking?setId=${encodeURIComponent(setId)}`;
    if (guardEntry(dest)) navigate(dest);
  };

  const startExam = async () => {
    const width = window.innerWidth;
    if (typeof width !== 'number' || !Number.isFinite(width) || width < 1024) {
      setNotice('请使用电脑');
      return;
    }
    if (detail?.activeAttempt?.attemptId) return;
    if (!guardEntry(`/ielts/practice/${setId}`)) return;
    if (soundState !== 'ready' || !played || !heard || playbackFailed) return;
    setStarting(true);
    setNotice(null);
    try {
      const result = await startLrwExam(setId, width);
      if (!result?.attemptId) {
        setNotice('没有拿到场次编号');
        return;
      }
      audioRef.current?.pause();
      navigate('/ielts/exam/' + result.attemptId);
    } catch (err) {
      if (!(err instanceof BusinessError)) throw err;
      applyBusinessError(err);
    } finally {
      setStarting(false);
    }
  };

  const confirmAbandon = async () => {
    const attemptId = activeAttempt?.attemptId;
    if (!attemptId) return;
    setAbandoning(true);
    setNotice(null);
    try {
      const session = await openExamSession(attemptId, clientIdRef.current);
      if (typeof session?.sessionEpoch !== 'number') {
        setNotice('无法放弃这场考试');
        return;
      }
      const submitted = await abandonExam(attemptId, session.sessionEpoch);
      setAbandonOpen(false);
      setNotice(submitted?.status === 'cancelled' ? '已取消，未判分。' : '已交卷。');
      await refetch();
    } catch (err) {
      if (!(err instanceof BusinessError)) throw err;
      applyBusinessError(err);
    } finally {
      setAbandoning(false);
    }
  };

  if (isLoading) return <Thinking variant="page" label="加载中…" />;
  if (isError || !detail) {
    return (
      <IeltsPageShell>
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            套题
          </p>
          <h1 className="shell-display">套题不存在或加载失败</h1>
          <p>请稍后重试，或返回真题列表另选一套。</p>
          <button type="button" className="shell-cta shell-cta-sm" onClick={() => refetch()}>
            重试
          </button>
          <button
            type="button"
            className="shell-cta shell-cta-sm shell-cta-ghost"
            onClick={() => navigate('/ielts/practice')}
          >
            返回列表
          </button>
        </div>
      </IeltsPageShell>
    );
  }

  const heading = examDateTitle(detail);
  const typeLabel = examTypeLabel(detail.examType);
  const due = typeof detail.homeworkDueAt === 'number' ? formatEpochMs(detail.homeworkDueAt) : null;
  const portrait = portraitLines(detail.portraitScore);
  const records = detail.records ?? [];
  const speakingSubject = detail.subjects?.find((subject) => subject.subject === 'speaking');
  const speakingParts =
    speakingSubject?.parts && speakingSubject.parts.length > 0
      ? speakingSubject.parts.map((part) => `Part ${part}`).join(' · ')
      : 'Part 1 · Part 2 · Part 3';
  const lastSpeakingBand =
    records
      .filter(
        (record) =>
          record.kind === 'speaking' &&
          typeof record.scores?.speaking === 'number' &&
          record.scores.speaking > 0,
      )
      .sort((left, right) => (right.submittedAt ?? 0) - (left.submittedAt ?? 0))[0]?.scores
      ?.speaking ??
    (typeof detail.portraitScore?.speaking === 'number' && detail.portraitScore.speaking > 0
      ? detail.portraitScore.speaking
      : null);
  const soundReady = soundState === 'ready' && !playbackFailed;
  const canStart = widthOk && soundReady && played && heard && !starting && !activeAttempt;

  return (
    <IeltsPageShell>
      <Stack gap={1}>
        <Text type="supporting">
          <Link to="/ielts/practice" className="shell-link">
            真题
          </Link>
          {' / '}
          {heading}
        </Text>
        <Heading level={1} className="shell-display">
          {heading}
        </Heading>
        <Text type="supporting">
          {[typeLabel, detail.region].filter(Boolean).join(' · ')}
          {typeof detail.attemptCount === 'number' ? ` · 本套已考 ${detail.attemptCount} 次` : ''}
        </Text>
        {due ? <Text type="body">作业截止 {due}</Text> : null}
        <Text type="supporting">
          {detail.speakingAvailable ? '口语单独开考；出分后可关联本场笔试计算总分。' : '口语未开放'}
        </Text>
      </Stack>

      {activeAttempt ? (
        <Card padding={5}>
          <Stack gap={3}>
            <Heading level={3}>已有进行中的考试</Heading>
            <Text type="supporting">
              {activeAttempt.status === 'pending_playback'
                ? '先继续这场，或放弃这场。这场还没开始作答，放弃后取消，不判分，不会出现分数。'
                : activeAttempt.status === 'in_progress'
                  ? '先继续这场，或放弃那场并交卷。放弃即交卷并进入判分，本页不计算、不显示分数。'
                  : '先继续这场，或放弃这场。本页不计算、不显示分数。'}
              {!widthOk ? ' 窗口较窄，仍可继续这场。' : ''}
            </Text>
            <div className="ielts-confirm-actions">
              <button
                type="button"
                className="shell-cta shell-cta-sm"
                onClick={() => navigate('/ielts/exam/' + activeAttempt.attemptId)}
              >
                继续这场
              </button>
              <button
                type="button"
                className="shell-cta shell-cta-sm shell-cta-ghost"
                onClick={() => setAbandonOpen(true)}
                disabled={abandoning}
              >
                {activeAttempt.status === 'pending_playback' ? '放弃这场' : '放弃那场并交卷'}
              </button>
            </div>
          </Stack>
        </Card>
      ) : null}

      <Card padding={5}>
        <Stack gap={2}>
          <Heading level={3}>笔试说明</Heading>
          <Text type="body">听力、阅读、写作连续进行，约 2 小时 32 分钟，中间不休息。</Text>
          <Text type="body">
            {detail.speakingAvailable
              ? '口语单独开考，约 12–14 分钟；出分后可在口语报告页关联本套笔试。'
              : '本套不开放口语开考。'}
          </Text>
          <Text type="body">这是机考：听力只能听一遍，检查 2 分钟，没有 10 分钟誊写。</Text>
          <Text type="body">时钟不暂停。</Text>
        </Stack>
      </Card>

      <Card padding={5}>
        <Stack gap={2}>
          <Heading level={3}>本套口语</Heading>
          <Text type="body">{speakingParts}</Text>
          <Text type="supporting" hasTabularNumbers>
            {lastSpeakingBand != null ? `上次口语 ${lastSpeakingBand}` : '还没有口语成绩'}
          </Text>
          <Text type="body">
            {detail.speakingAvailable
              ? 'AI 考官实时对话，Part 1–3 一次考完；出分后给四项小分和原句证据。'
              : '本套口语暂未开放，开放后可在这里开考。'}
          </Text>
          <div className="ielts-confirm-actions">
            <button
              type="button"
              className="shell-cta shell-cta-sm"
              disabled={!detail.speakingAvailable}
              onClick={openSpeaking}
            >
              {detail.speakingAvailable ? '去考口语' : '口语未开放'}
            </button>
          </div>
        </Stack>
      </Card>

      {!activeAttempt ? (
        <Card padding={5}>
          <Stack gap={3}>
            <Heading level={3}>设备检查</Heading>
            <Text type="supporting">
              试音在开考之前，不占用时钟。请先播放并确认听得见。正式考试音频不是这段试音。
            </Text>
            {!isAuthenticated ? <Text type="supporting">登录后才能试音并开始笔试。</Text> : null}
            {soundState === 'loading' ? <Text type="supporting">正在准备试音…</Text> : null}
            {soundState === 'unavailable' ? <Text type="body">未开启或试音未配置</Text> : null}
            {playbackFailed ? <Text type="body">试音无法播放，暂时不能开始。</Text> : null}
            {soundState === 'ready' && soundUrl ? (
              <div className="ielts-confirm-actions">
                <button
                  type="button"
                  className="shell-cta shell-cta-sm shell-cta-ghost"
                  onClick={() => {
                    void playSoundcheck();
                  }}
                >
                  播放试音
                </button>
                <button
                  type="button"
                  className="shell-cta shell-cta-sm shell-cta-ghost"
                  disabled={!played || heard}
                  onClick={() => setHeard(true)}
                >
                  {heard ? '已确认听得见' : '我听得见'}
                </button>
              </div>
            ) : null}
            {!widthOk ? <Text type="body">请使用电脑。</Text> : null}
            <div className="ielts-confirm-actions">
              <button
                type="button"
                className="shell-cta"
                disabled={
                  !widthOk || soundState === 'unavailable' || (isAuthenticated && !canStart)
                }
                onClick={() => {
                  void startExam();
                }}
              >
                {starting ? '正在开始…' : '开始笔试'}
              </button>
            </div>
          </Stack>
        </Card>
      ) : null}

      {notice ? <p className="ielts-exam-banner">{notice}</p> : null}

      {conflictId ? (
        <div className="ielts-confirm-actions">
          <button
            type="button"
            className="shell-cta shell-cta-sm"
            onClick={() => navigate('/ielts/exam/' + conflictId)}
          >
            继续这场
          </button>
        </div>
      ) : null}

      {portrait.length > 0 ? (
        <Card padding={4}>
          <Stack gap={2}>
            <Heading level={4}>计入水平</Heading>
            <Text type="body">{portrait.join(' · ')}</Text>
          </Stack>
        </Card>
      ) : null}

      <Card padding={4}>
        <Stack gap={3}>
          <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2} wrap="wrap">
            <Heading level={4}>
              <span id="records">本套记录</span>
            </Heading>
            {isAuthenticated ? (
              <Link to={`/ielts/records?setId=${encodeURIComponent(setId)}`} className="shell-link">
                全部记录
              </Link>
            ) : null}
          </Stack>
          {!isAuthenticated ? (
            <Text type="supporting">登录后可以查看本套考试记录。</Text>
          ) : records.length === 0 ? (
            <Text type="supporting">还没有考试记录。</Text>
          ) : (
            <div className="ielts-record-list">
              {records.map((record) => (
                <RecordRow key={record.attemptId} record={record} />
              ))}
            </div>
          )}
        </Stack>
      </Card>

      <Dialog isOpen={abandonOpen} onOpenChange={setAbandonOpen}>
        <DialogHeader
          title={activeAttempt?.status === 'in_progress' ? '放弃那场并交卷' : '放弃这场'}
          subtitle={
            activeAttempt?.status === 'pending_playback'
              ? '这场还没开始作答。放弃后取消，不判分，不会出现分数。'
              : activeAttempt?.status === 'in_progress'
                ? '放弃即交卷并进入判分。本页不计算、不显示分数。'
                : '确认放弃这场。本页不计算、不显示分数。'
          }
          onOpenChange={setAbandonOpen}
        />
        <Stack direction="horizontal" gap={2} hAlign="end" style={{ padding: 'var(--spacing-4)' }}>
          <button
            type="button"
            className="shell-cta shell-cta-sm shell-cta-ghost"
            onClick={() => setAbandonOpen(false)}
            disabled={abandoning}
          >
            取消
          </button>
          <button
            type="button"
            className="shell-cta shell-cta-sm"
            onClick={() => {
              void confirmAbandon();
            }}
            disabled={abandoning}
          >
            {abandoning
              ? activeAttempt?.status === 'pending_playback'
                ? '正在取消…'
                : '正在交卷…'
              : '确认放弃'}
          </button>
        </Stack>
      </Dialog>

      <UnlockDialog
        open={unlockOpen}
        onOpenChange={setUnlockOpen}
        description={unlockDescription}
      />
    </IeltsPageShell>
  );
}
