import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useBeforeUnload, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { BusinessError } from '@qhxh/api';
import {
  CheckPage,
  ExamTopBar,
  ListeningStage,
  ReadingStage,
  TransitionScreen,
  WritingStage,
  isSealedConflict,
  isTakenOverError,
  listPending,
  paperSnapshot,
  resetExamWritingClip,
  scrollToQuestion,
  useAnswerOutbox,
  useExamSession,
  type AnswerSnapshot,
  type ExamAnswerValue,
  type ExamClock,
  type ExamPaper,
  type ExamSection,
  type ExamUi,
} from '@qhxh/ielts-exam';
import { Button, Dialog, DialogHeader, Heading, Stack, Text } from '@qhxh/ui';
import {
  ackExamPlayback,
  advanceExam,
  fetchExamClock,
  fetchExamPaper,
  heartbeatExam,
  openExamSessionOnce,
  readExamClientId,
  reportExamAudioPosition,
  saveExamAnswers,
  submitExam,
} from '../../features/ielts/exam/api';

const LEAVE_MESSAGE = '时钟仍在走，时限内可以回来。';

const playbackAckInflight = new Map<string, Promise<ExamClock>>();

function ackPlaybackOnce(
  attemptId: string,
  body: { sessionEpoch: number; observedDurationMs?: number },
): Promise<ExamClock> {
  const existing = playbackAckInflight.get(attemptId);
  if (existing) return existing;
  // 成功也要清缓存：留着已 resolve 的旧 ExamClock，后面的重试会拿旧 serverNow 覆盖当前时钟。
  const pending = ackExamPlayback(attemptId, body).finally(() => {
    if (playbackAckInflight.get(attemptId) === pending) playbackAckInflight.delete(attemptId);
  });
  playbackAckInflight.set(attemptId, pending);
  return pending;
}

function releaseAudio(audio: HTMLAudioElement | null) {
  if (!audio) return;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
}

const BLANK_SNAPSHOT: AnswerSnapshot = {
  answers: {},
  highlights: [],
  notes: '',
  flags: {},
  part2Notes: null,
};

export default function ExamRoomPage() {
  const { attemptId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [ui, setUi] = useState<ExamUi>({
    attemptId,
    clock: null,
    offsetMs: 0,
    view: 'paper',
    font: 'md',
    saveState: 'saved',
    takenOver: false,
  });
  const [paperAudioUrl, setPaperAudioUrl] = useState<string | null>(null);
  const [fetchedAt, setFetchedAt] = useState<number | null>(null);
  const [sessionEpoch, setSessionEpoch] = useState<number | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const [booting, setBooting] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [terminalMessage, setTerminalMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [narrow, setNarrow] = useState(() => window.innerWidth < 1024);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [paper, setPaper] = useState<ExamPaper | null>(null);
  const [snapshot, setSnapshot] = useState<AnswerSnapshot | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [listenPartKey, setListenPartKey] = useState<string | null>(null);
  const [listenConfirmOpen, setListenConfirmOpen] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  const positionRef = useRef<number | null>(null);
  const paperUrlRef = useRef<string | null>(null);
  const audioRefreshRef = useRef(false);
  const paperLoadedRef = useRef(false);
  const allowLeaveRef = useRef(false);
  const advancingRef = useRef(false);
  const snapshotRef = useRef<AnswerSnapshot>(BLANK_SNAPSHOT);
  const noteChangeRef = useRef<(snapshot: AnswerSnapshot) => void>(() => {});
  const exampleIdsRef = useRef<Set<string>>(new Set());
  const sealedRedirectRef = useRef(false);

  const handedIn = readOnly || ui.saveState === 'sealed' || ui.clock?.sealed === true;
  const cancelled = ui.clock?.status === 'cancelled';
  const live = Boolean(attemptId) && !ui.takenOver && !handedIn && !cancelled && !loadError;
  const guardRef = useRef(live);
  guardRef.current = live;

  /**
   * 封卷后考场没有可作答的表面。离开去单场报告（判分中也在那里刷新状态），
   * 并让列表/套题详情重新取数，否则缓存的 activeAttempt 还会把人送回考场。
   */
  const goReport = useCallback(() => {
    if (sealedRedirectRef.current || !attemptId) return;
    sealedRedirectRef.current = true;
    allowLeaveRef.current = true;
    releaseAudio(audioRef.current);
    audioRef.current = null;
    setPlaying(false);
    setLeaveOpen(false);
    void queryClient.invalidateQueries({ queryKey: ['ielts'] });
    navigate(`/ielts/records/${attemptId}`, { replace: true });
  }, [attemptId, navigate, queryClient]);

  const takeOver = useCallback(() => {
    releaseAudio(audioRef.current);
    audioRef.current = null;
    setPlaying(false);
    setAutoplayBlocked(false);
    setUi((prev) => ({ ...prev, takenOver: true }));
  }, []);

  const applyClock = useCallback(
    (clock: ExamClock, at: number) => {
      setFetchedAt(at);
      positionRef.current =
        typeof clock.audioPositionMs === 'number' ? clock.audioPositionMs : null;
      setUi((prev) => ({
        ...prev,
        attemptId,
        clock,
        offsetMs: typeof clock.serverNow === 'number' ? clock.serverNow - at : prev.offsetMs,
        view: clock.sealed
          ? 'paper'
          : clock.section === 'transition'
            ? 'transition'
            : prev.view === 'transition'
              ? 'paper'
              : prev.view,
        saveState: clock.sealed ? 'sealed' : prev.saveState,
      }));
      if (clock.status === 'cancelled') {
        setTerminalMessage('播放回执窗口已过，场次已取消');
      }
      if (
        clock.playbackPhase === 'playing' &&
        paperLoadedRef.current &&
        !paperUrlRef.current &&
        !audioRefreshRef.current
      ) {
        audioRefreshRef.current = true;
        void fetchExamPaper(attemptId).then(
          (next) => {
            const at = Date.now();
            const url = next.audio?.url ?? null;
            paperUrlRef.current = url;
            setPaperAudioUrl(url);
            positionRef.current =
              typeof next.clock.audioPositionMs === 'number' ? next.clock.audioPositionMs : null;
            setFetchedAt(at);
            setUi((prev) => ({
              ...prev,
              clock: next.clock,
              offsetMs:
                typeof next.clock.serverNow === 'number'
                  ? next.clock.serverNow - at
                  : prev.offsetMs,
              saveState: next.clock.sealed ? 'sealed' : prev.saveState,
            }));
          },
          (error: unknown) => {
            if (isTakenOverError(error)) takeOver();
          },
        );
      }
    },
    [attemptId, takeOver],
  );

  const onSealed = useCallback(() => {
    setUi((prev) => ({ ...prev, saveState: 'sealed', view: 'paper' }));
    goReport();
  }, [goReport]);

  // 到点自动封卷、或打开一场早已结束的场次时，时钟是唯一的封卷证据。
  useEffect(() => {
    if (ui.takenOver || ui.clock?.sealed !== true) return;
    goReport();
  }, [goReport, ui.clock?.sealed, ui.takenOver]);

  useEffect(() => {
    let cancelledLoad = false;
    setBooting(true);
    setLoadError(null);
    setTerminalMessage(null);
    setNotice(null);
    setPaperAudioUrl(null);
    paperUrlRef.current = null;
    setSessionEpoch(null);
    setReadOnly(false);
    setAutoplayBlocked(false);
    setPlaying(false);
    setFetchedAt(null);
    setPaper(null);
    setSnapshot(null);
    setFocusId(null);
    setListenPartKey(null);
    setListenConfirmOpen(false);
    snapshotRef.current = BLANK_SNAPSHOT;
    resetExamWritingClip();
    audioRefreshRef.current = false;
    paperLoadedRef.current = false;
    allowLeaveRef.current = false;
    sealedRedirectRef.current = false;
    setUi({
      attemptId,
      clock: null,
      offsetMs: 0,
      view: 'paper',
      font: 'md',
      saveState: 'saved',
      takenOver: false,
    });
    if (!attemptId) {
      setBooting(false);
      setLoadError('缺少场次');
      return;
    }
    const clientId = readExamClientId();
    void openExamSessionOnce(attemptId, clientId)
      .then(async (session) => {
        if (cancelledLoad) return;
        setSessionEpoch(session.sessionEpoch);
        setReadOnly(session.readOnly);
        if (session.readOnly) {
          setUi((prev) => ({ ...prev, saveState: 'sealed' }));
        }
        const next = await fetchExamPaper(attemptId);
        if (cancelledLoad) return;
        paperLoadedRef.current = true;
        const url = next.audio?.url ?? null;
        paperUrlRef.current = url;
        setPaperAudioUrl(url);
        applyClock(next.clock, Date.now());
        let initial = paperSnapshot(next);
        try {
          const pending = await listPending(attemptId);
          const latest = pending[pending.length - 1];
          if (latest) {
            initial = {
              answers: latest.answers,
              highlights: latest.highlights,
              notes: latest.notes,
              flags: latest.flags,
              part2Notes: latest.part2Notes,
            };
          }
        } catch {
          /* The paper copy is enough until the next edit enqueues again. */
        }
        if (cancelledLoad) return;
        snapshotRef.current = initial;
        setPaper(next);
        setSnapshot(initial);
      })
      .catch((error: unknown) => {
        if (cancelledLoad) return;
        if (isTakenOverError(error)) {
          takeOver();
          return;
        }
        if (error instanceof BusinessError) {
          if (error.code === 41001) setTerminalMessage(error.message);
          else setLoadError(error.message);
          return;
        }
        setLoadError('无法进入考场');
      })
      .finally(() => {
        if (!cancelledLoad) setBooting(false);
      });
    return () => {
      cancelledLoad = true;
    };
  }, [attemptId, applyClock, takeOver]);

  const answerTransport = useMemo(() => ({ postAnswers: saveExamAnswers }), []);
  const sessionTransport = useMemo(
    () => ({
      fetchClock: fetchExamClock,
      heartbeat: heartbeatExam,
      reportAudioPosition: reportExamAudioPosition,
    }),
    [],
  );

  const answers = useAnswerOutbox({
    attemptId,
    sessionEpoch,
    sealed: ui.clock?.sealed === true || readOnly || ui.saveState === 'sealed',
    transport: answerTransport,
    onTakenOver: takeOver,
    onSealed,
  });

  useEffect(() => {
    setUi((prev) => {
      if (prev.saveState === 'sealed' && answers.saveState !== 'sealed') return prev;
      if (prev.saveState === answers.saveState) return prev;
      return { ...prev, saveState: answers.saveState };
    });
  }, [answers.saveState]);

  noteChangeRef.current = answers.noteChange;
  exampleIdsRef.current = new Set();
  if (paper) {
    for (const part of paper.parts) {
      for (const group of part.groups) {
        for (const question of group.questions) {
          if (question.example) exampleIdsRef.current.add(question.questionId);
        }
      }
    }
  }

  const updateSnapshot = useCallback((recipe: (current: AnswerSnapshot) => AnswerSnapshot) => {
    const next = recipe(snapshotRef.current);
    snapshotRef.current = next;
    setSnapshot(next);
    noteChangeRef.current(next);
  }, []);

  const changeAnswer = useCallback(
    (questionId: string, value: ExamAnswerValue) => {
      if (exampleIdsRef.current.has(questionId)) return;
      updateSnapshot((current) => ({
        ...current,
        answers: { ...current.answers, [questionId]: value },
      }));
    },
    [updateSnapshot],
  );

  const changeFlag = useCallback(
    (questionId: string) => {
      if (exampleIdsRef.current.has(questionId)) return;
      updateSnapshot((current) => {
        const flags = { ...current.flags };
        if (flags[questionId]) delete flags[questionId];
        else flags[questionId] = true;
        return { ...current, flags };
      });
    },
    [updateSnapshot],
  );

  const changeNotes = useCallback(
    (notes: string) => {
      updateSnapshot((current) => ({ ...current, notes }));
    },
    [updateSnapshot],
  );

  const changeHighlights = useCallback(
    (highlights: AnswerSnapshot['highlights']) => {
      updateSnapshot((current) => ({ ...current, highlights }));
    },
    [updateSnapshot],
  );

  const getAudioPositionMs = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audio.paused) return null;
    const ms = Math.round(audio.currentTime * 1000);
    return Number.isFinite(ms) ? ms : null;
  }, []);

  const onAudioPosition = useCallback((accepted: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(accepted)) return;
    const local = Math.round(audio.currentTime * 1000);
    if (Math.abs(local - accepted) > 1500) {
      audio.currentTime = Math.max(0, accepted / 1000);
    }
  }, []);

  useExamSession({
    attemptId,
    sessionEpoch: ui.takenOver || handedIn ? null : sessionEpoch,
    section: ui.clock?.section ?? null,
    playbackPhase: ui.clock?.playbackPhase ?? null,
    autoplayBlocked,
    queuePending: answers.queuePending,
    playing:
      playing && !ui.takenOver && ui.clock?.status === 'in_progress' && ui.clock?.sealed !== true,
    getAudioPositionMs,
    transport: sessionTransport,
    onClock: applyClock,
    onTakenOver: takeOver,
    onAudioPosition,
  });

  const playbackBlocked =
    ui.takenOver ||
    readOnly ||
    ui.saveState === 'sealed' ||
    ui.clock?.sealed === true ||
    ui.clock?.status === 'cancelled';

  useEffect(() => {
    const phase = ui.clock?.playbackPhase;
    if (playbackBlocked || phase !== 'playing' || !paperAudioUrl || sessionEpoch == null) {
      releaseAudio(audioRef.current);
      audioRef.current = null;
      setPlaying(false);
      return;
    }
    const url = paperAudioUrl;
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = volumeRef.current;
    audioRef.current = audio;
    let stopped = false;
    let retryId = 0;
    let ackFlight = false;
    const sendAck = () => {
      if (stopped || ackFlight) return;
      ackFlight = true;
      const duration = audio.duration;
      const observed =
        Number.isFinite(duration) && duration > 0 ? Math.round(duration * 1000) : undefined;
      void ackPlaybackOnce(attemptId, {
        sessionEpoch,
        ...(observed != null ? { observedDurationMs: observed } : {}),
      }).then(
        (clock) => {
          ackFlight = false;
          if (stopped) return;
          applyClock(clock, Date.now());
        },
        (error: unknown) => {
          ackFlight = false;
          if (stopped) return;
          if (isTakenOverError(error)) {
            takeOver();
            return;
          }
          if (isSealedConflict(error)) {
            releaseAudio(audio);
            if (audioRef.current === audio) audioRef.current = null;
            setPlaying(false);
            onSealed();
            return;
          }
          if (error instanceof BusinessError && error.code === 41001) {
            setTerminalMessage(error.message);
            return;
          }
          retryId = window.setTimeout(() => {
            if (!stopped && audioRef.current === audio && !audio.paused) sendAck();
          }, 1000);
        },
      );
    };
    const onLoaded = () => {
      const position = positionRef.current;
      if (typeof position === 'number' && position > 0) {
        try {
          audio.currentTime = position / 1000;
        } catch {
          /* metadata can reject a seek; the next loaded event retries */
        }
      }
    };
    const onPlaying = () => {
      if (stopped) return;
      setAutoplayBlocked(false);
      setPlaying(true);
      sendAck();
    };
    const onPause = () => {
      if (!stopped) setPlaying(false);
    };
    const onError = () => {
      if (stopped) return;
      void fetchExamPaper(attemptId).then(
        (next) => {
          const nextUrl = next.audio?.url ?? null;
          if (!nextUrl || nextUrl === url) return;
          paperUrlRef.current = nextUrl;
          setPaperAudioUrl(nextUrl);
        },
        () => {
          /* keep the current element until the clock says playback ended */
        },
      );
    };
    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onPause);
    audio.addEventListener('error', onError);
    audio.src = url;
    const started = audio.play();
    if (started) {
      started.catch(() => {
        if (stopped) return;
        setAutoplayBlocked(true);
        setPlaying(false);
      });
    }
    return () => {
      stopped = true;
      window.clearTimeout(retryId);
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onPause);
      audio.removeEventListener('error', onError);
      releaseAudio(audio);
      if (audioRef.current === audio) audioRef.current = null;
    };
  }, [
    attemptId,
    applyClock,
    onSealed,
    paperAudioUrl,
    playbackBlocked,
    sessionEpoch,
    takeOver,
    ui.clock?.playbackPhase,
  ]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    const onResize = () => setNarrow(window.innerWidth < 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onHide = () => {
      releaseAudio(audioRef.current);
      audioRef.current = null;
    };
    window.addEventListener('pagehide', onHide);
    return () => window.removeEventListener('pagehide', onHide);
  }, []);

  useBeforeUnload(
    useCallback((event: BeforeUnloadEvent) => {
      if (!guardRef.current) return;
      event.preventDefault();
      event.returnValue = LEAVE_MESSAGE;
    }, []),
  );

  const blocker = useBlocker(() => guardRef.current && !allowLeaveRef.current);

  useEffect(() => {
    if (blocker.state === 'blocked') setLeaveOpen(true);
  }, [blocker.state]);

  useEffect(() => {
    if (live || blocker.state !== 'blocked') return;
    setLeaveOpen(false);
    blocker.reset();
  }, [blocker, live]);

  const stay = () => {
    setLeaveOpen(false);
    if (blocker.state === 'blocked') blocker.reset();
  };

  const confirmLeave = () => {
    allowLeaveRef.current = true;
    releaseAudio(audioRef.current);
    audioRef.current = null;
    setPlaying(false);
    setLeaveOpen(false);
    if (blocker.state === 'blocked') blocker.proceed();
  };

  const runAdvance = (fromSection: ExamSection) => {
    if (advancingRef.current || sessionEpoch == null || ui.takenOver || handedIn) return;
    advancingRef.current = true;
    void advanceExam(attemptId, {
      sessionEpoch,
      fromSection,
      confirm: true,
    })
      .then((clock) => {
        setListenConfirmOpen(false);
        applyClock(clock, Date.now());
        if (!clock.sealed && clock.section !== 'transition') {
          setUi((prev) => ({ ...prev, view: 'paper' }));
        }
      })
      .catch((error: unknown) => {
        if (isTakenOverError(error)) {
          takeOver();
          return;
        }
        if (isSealedConflict(error)) {
          setListenConfirmOpen(false);
          onSealed();
          return;
        }
        if (error instanceof BusinessError) setNotice(error.message);
      })
      .finally(() => {
        advancingRef.current = false;
      });
  };

  const runSubmit = () => {
    if (advancingRef.current || sessionEpoch == null || ui.takenOver || handedIn) return;
    advancingRef.current = true;
    void submitExam(attemptId, sessionEpoch, 'confirm')
      .then(() => {
        setListenConfirmOpen(false);
        onSealed();
      })
      .catch((error: unknown) => {
        if (isTakenOverError(error)) {
          takeOver();
          return;
        }
        if (isSealedConflict(error)) {
          setListenConfirmOpen(false);
          onSealed();
          return;
        }
        if (error instanceof BusinessError) setNotice(error.message);
      })
      .finally(() => {
        advancingRef.current = false;
      });
  };

  const continueTransition = () => {
    runAdvance('transition');
  };

  const jumpToQuestion = (questionId: string) => {
    setFocusId(questionId);
    setUi((prev) => ({ ...prev, view: 'paper' }));
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => scrollToQuestion(questionId));
    });
  };

  const confirmCheck = () => {
    const section = ui.clock?.section;
    if (section === 'listening' || section === 'listening_review') {
      setListenConfirmOpen(true);
      return;
    }
    if (section === 'reading') {
      runAdvance('reading');
      return;
    }
    if (section === 'writing') runSubmit();
  };

  const openCheck = () => {
    setUi((prev) =>
      prev.clock?.status === 'in_progress' && !prev.clock.sealed
        ? { ...prev, view: 'check' }
        : prev,
    );
  };

  const backToPaper = () => {
    setUi((prev) => ({ ...prev, view: 'paper' }));
  };

  useEffect(() => {
    const section = ui.clock?.section;
    if (handedIn || (section !== 'listening' && section !== 'listening_review')) {
      setListenConfirmOpen(false);
    }
  }, [handedIn, ui.clock?.section]);

  const showVolume =
    Boolean(paperAudioUrl) && ui.clock?.playbackPhase === 'playing' && !ui.takenOver && !handedIn;
  const showStart = autoplayBlocked && showVolume && !playing && ui.view === 'paper';
  const showPaper =
    !ui.takenOver && !handedIn && !cancelled && ui.view !== 'transition' && !loadError;
  const showTransition =
    !ui.takenOver &&
    !handedIn &&
    !cancelled &&
    ui.view === 'transition' &&
    ui.clock != null &&
    fetchedAt != null;
  const section = ui.clock?.section ?? null;
  const canCheck = ui.clock?.status === 'in_progress' && !handedIn;
  const checkSection =
    section === 'listening' ||
    section === 'listening_review' ||
    section === 'reading' ||
    section === 'writing'
      ? section
      : null;
  const stageReady = showPaper && paper != null && snapshot != null;
  const showCheck = stageReady && ui.view === 'check' && checkSection != null;
  const showStage = stageReady && ui.view === 'paper';
  const listeningSurface =
    showStage && (section == null || section === 'listening' || section === 'listening_review');
  const readingSurface = showStage && section === 'reading';
  const writingSurface = showStage && section === 'writing';
  const fullBleedStage = showTransition || showCheck || (showStage && readingSurface);

  return (
    <Stack
      gap={0}
      className="exam-room"
      style={{
        height: '100vh',
        minHeight: 0,
        overflow: 'hidden',
        background: 'var(--color-background-body)',
        color: 'var(--color-text-primary)',
      }}
    >
      <ExamTopBar
        attemptId={attemptId}
        clock={ui.clock}
        fetchedAt={fetchedAt}
        saveState={ui.saveState}
        font={ui.font}
        onFontChange={(font) => setUi((prev) => ({ ...prev, font }))}
        volume={volume}
        onVolumeChange={setVolume}
        showVolume={showVolume}
        narrowViewport={narrow && live}
        onExit={() => navigate('/ielts/practice')}
      />
      <Stack
        gap={3}
        style={{
          flex: '1 1 auto',
          minHeight: 0,
          padding: fullBleedStage ? 0 : 'var(--spacing-4)',
          overflowY: fullBleedStage ? 'hidden' : 'auto',
          overflowX: 'hidden',
        }}
      >
        {booting && !ui.clock ? <Text type="body">正在进入考场</Text> : null}
        {loadError ? <Text type="body">{loadError}</Text> : null}
        {ui.takenOver ? <Heading level={1}>考试已在另一窗口继续</Heading> : null}
        {!ui.takenOver && cancelled ? (
          <Heading level={1}>{terminalMessage ?? '播放回执窗口已过，场次已取消'}</Heading>
        ) : null}
        {!ui.takenOver && !cancelled && handedIn ? <Heading level={1}>已交卷</Heading> : null}
        {showTransition && ui.clock && fetchedAt != null ? (
          <TransitionScreen
            clock={ui.clock}
            fetchedAt={fetchedAt}
            onContinue={continueTransition}
            onElapsed={continueTransition}
          />
        ) : null}
        {showStart ? (
          <div className="ex-start-prompt" role="status">
            <div className="ex-start-copy">
              <strong>录音准备就绪</strong>
              <span>浏览器阻止了自动播放，请点击开始。</span>
            </div>
            <button
              type="button"
              className="ex-start-btn"
              onClick={() => {
                const audio = audioRef.current;
                if (!audio) return;
                void audio.play().catch(() => setAutoplayBlocked(true));
              }}
            >
              开始播放
            </button>
          </div>
        ) : null}
        {notice ? <Text type="supporting">{notice}</Text> : null}
        {showCheck || listeningSurface || readingSurface || writingSurface ? (
          <Stack
            gap={fullBleedStage ? 0 : 4}
            style={{ flex: '1 1 auto', minHeight: 0, height: fullBleedStage ? '100%' : undefined }}
          >
            {showCheck && checkSection && paper && snapshot ? (
              <CheckPage
                section={checkSection}
                parts={paper.parts}
                tasks={paper.writing.tasks}
                answers={snapshot.answers}
                flags={snapshot.flags}
                onJump={jumpToQuestion}
                onBack={backToPaper}
                onConfirm={confirmCheck}
              />
            ) : null}
            {listeningSurface && paper && snapshot ? (
              <ListeningStage
                parts={paper.parts}
                playbackPhase={ui.clock?.playbackPhase ?? 'none'}
                font={ui.font}
                answers={snapshot.answers}
                notes={snapshot.notes}
                flags={snapshot.flags}
                focusQuestionId={focusId}
                canCheck={canCheck && (section === 'listening' || section === 'listening_review')}
                onAnswer={changeAnswer}
                onFlag={changeFlag}
                onNotes={changeNotes}
                onOpenCheck={openCheck}
                onFocus={setFocusId}
                initialPartKey={listenPartKey}
                onPartChange={setListenPartKey}
              />
            ) : null}
            {readingSurface && paper && snapshot ? (
              <ReadingStage
                parts={paper.parts}
                font={ui.font}
                answers={snapshot.answers}
                highlights={snapshot.highlights}
                notes={snapshot.notes}
                flags={snapshot.flags}
                focusQuestionId={focusId}
                canCheck={canCheck}
                onAnswer={changeAnswer}
                onFlag={changeFlag}
                onNotes={changeNotes}
                onHighlights={changeHighlights}
                onOpenCheck={openCheck}
                onFocus={setFocusId}
              />
            ) : null}
            {writingSurface && paper && snapshot ? (
              <WritingStage
                writing={paper.writing}
                font={ui.font}
                answers={snapshot.answers}
                highlights={snapshot.highlights}
                notes={snapshot.notes}
                flags={snapshot.flags}
                focusQuestionId={focusId}
                canCheck={canCheck}
                onAnswer={changeAnswer}
                onFlag={changeFlag}
                onNotes={changeNotes}
                onHighlights={changeHighlights}
                onOpenCheck={openCheck}
                onFocus={setFocusId}
              />
            ) : null}
          </Stack>
        ) : null}
      </Stack>
      <Dialog isOpen={leaveOpen} onOpenChange={(open) => (open ? setLeaveOpen(true) : stay())}>
        <DialogHeader title="离开考场" subtitle={LEAVE_MESSAGE} onOpenChange={() => stay()} />
        <Stack direction="horizontal" gap={2} hAlign="end" padding={4}>
          <Button label="留下" variant="secondary" onClick={stay} />
          <Button label="离开" variant="primary" onClick={confirmLeave} />
        </Stack>
      </Dialog>
      <Dialog
        isOpen={listenConfirmOpen && !handedIn}
        onOpenChange={(open) => {
          if (!open) setListenConfirmOpen(false);
        }}
      >
        <DialogHeader
          title="确认交卷听力"
          subtitle="倒计时仍在继续。确认后进入阅读，不能返回听力。"
          onOpenChange={() => setListenConfirmOpen(false)}
        />
        <Stack direction="horizontal" gap={2} hAlign="end" padding={4}>
          <Button
            label="返回检查"
            variant="secondary"
            onClick={() => setListenConfirmOpen(false)}
          />
          <Button
            label="确认交卷"
            variant="primary"
            onClick={() => {
              const current = ui.clock?.section;
              if (current === 'listening' || current === 'listening_review') runAdvance(current);
            }}
          />
        </Stack>
      </Dialog>
    </Stack>
  );
}
