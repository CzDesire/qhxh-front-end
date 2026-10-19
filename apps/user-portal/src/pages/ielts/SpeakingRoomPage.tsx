import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useBeforeUnload, useBlocker, useNavigate, useParams } from 'react-router-dom';
import { BusinessError } from '@qhxh/api';
import {
  clearAudio,
  formatRemain,
  getAudioBlob,
  isSealedConflict,
  isTakenOverError,
  nextClientSeq,
  putAudioBlob,
  useExamSession,
  type ExamClock,
  type ExamPaper,
  type ExamSection,
  type ExamSpeakingPaper,
  type ExamSpeakingQuestion,
} from '@qhxh/ielts-exam';
import {
  Button,
  Card,
  CheckboxInput,
  Dialog,
  DialogHeader,
  Heading,
  Stack,
  Text,
  TextArea,
} from '@qhxh/ui';
import { RadioList, RadioListItem } from '@astryxdesign/core';
import {
  ackExamPlayback,
  fetchExamClock,
  fetchExamPaper,
  fetchExamReport,
  fetchExamRecords,
  fetchSpeakingConsent,
  heartbeatExam,
  openExamSessionOnce,
  readExamClientId,
  reportExamAudioPosition,
  saveExamAnswers,
  speakingEvent,
  startSpeakingExam,
  type ExamRecord,
  type SpeakingConsent,
} from '../../features/ielts/exam/api';
import {
  EARLY_STOP_MIN_MS,
  PART2_LONG_TURN_ID,
  PART_ADVANCE_MIN_MS,
  UNDO_WINDOW_MS,
  canArmUndo,
  elapsedSinceEntered,
  filterPairingCandidates,
  findSpeakingPart,
  firstSpeakingStep,
  isSpeakingCaptureSection,
  isSpeakingRecordingSection,
  isSpeakingTimedSection,
  speakingCapMs,
  speakingQuestionForSection,
  speakingRemainMs,
  speakingSectionLabel,
  speakingSetupReady,
  speakingStartChoice,
  SPEAKING_UNLINKED,
} from '../../features/ielts/exam/speaking';
import { useSpeakingRecorder } from '../../features/ielts/exam/useSpeakingRecorder';
import { useSpeakingUploadQueue } from '../../features/ielts/exam/useSpeakingUploadQueue';
import { examAttemptStatusLabel, formatEpochMs } from '../../features/ielts/exam/display';
import '../../features/ielts/exam.css';

const LEAVE_MESSAGE = '时钟仍在走，时限内可以回来。';
const RETRY_SYNC_MS = 2_000;
const NOTES_SAVE_DEBOUNCE_MS = 2_000;

type Mode = 'loading' | 'setup' | 'pending' | 'live' | 'closing' | 'terminal';
type ExaminerState = 'none' | 'loading' | 'playing' | 'ended' | 'blocked' | 'error';
type TestState = 'idle' | 'recording' | 'ready';
type NotesSaveState = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

function releaseAudio(audio: HTMLAudioElement | null) {
  if (!audio) return;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
}

function clockKey(clock: ExamClock | null): string {
  if (!clock) return '';
  return [
    clock.status,
    clock.section ?? '',
    clock.sectionDeadline ?? '',
    clock.uploadDeadline ?? '',
    clock.sealed ? 1 : 0,
  ].join(':');
}

function stageKey(
  section: ExamSection | null | undefined,
  enteredAt: number | null | undefined,
  questionId: string | null | undefined,
): string {
  return `${section ?? ''}:${enteredAt ?? ''}:${questionId ?? ''}`;
}

/** Undo suppression ignores the question id: the paper may still be stale. */
function suppressionKey(
  section: ExamSection | null | undefined,
  enteredAt: number | null | undefined,
): string {
  return `${section ?? ''}:${enteredAt ?? ''}`;
}

function modeFromClock(clock: ExamClock): Mode {
  if (clock.status === 'cancelled' || clock.status === 'preview_ended') return 'terminal';
  if (clock.status === 'pending_playback') return 'pending';
  if (clock.status === 'in_progress' && !clock.sealed) {
    return clock.section === 'upload_wait' ? 'closing' : 'live';
  }
  return 'closing';
}

function playbackKeyOf(question: ExamSpeakingQuestion | null, nonce: number): string | null {
  const url = question?.audio?.url;
  if (!url) return null;
  return `${question?.questionId ?? ''}:${url}:${nonce}`;
}

function candidateTitle(record: ExamRecord): string {
  const title = record.setTitle?.trim() || `套题 ${record.setId}`;
  const submitted =
    typeof record.submittedAt === 'number' ? formatEpochMs(record.submittedAt) : '交卷时间未知';
  return `${title} · ${examAttemptStatusLabel(record.status)} · ${submitted}`;
}

function cueCardOf(paper: ExamSpeakingPaper | null) {
  return findSpeakingPart(paper, 2)?.cueCard ?? null;
}

export default function SpeakingRoomPage() {
  const { attemptId = '' } = useParams();
  const navigate = useNavigate();

  const [mode, setMode] = useState<Mode>('loading');
  const [paper, setPaper] = useState<ExamSpeakingPaper | null>(null);
  const [clock, setClock] = useState<ExamClock | null>(null);
  const [fetchedAt, setFetchedAt] = useState<number | null>(null);
  const [sessionEpoch, setSessionEpoch] = useState<number | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadErrorLrw, setLoadErrorLrw] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [terminalMessage, setTerminalMessage] = useState<string | null>(null);
  const [takenOver, setTakenOver] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [audioNonce, setAudioNonce] = useState(0);
  const [examinerState, setExaminerState] = useState<ExaminerState>('none');
  const [examinerKey, setExaminerKey] = useState<string | null>(null);

  // Setup (entered from an LRW attempt route).
  const [setupRouteRecord, setSetupRouteRecord] = useState<ExamRecord | null>(null);
  const [setupSetId, setSetupSetId] = useState('');
  const [consent, setConsent] = useState<SpeakingConsent>({ text: '', retentionDays: 0 });
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [candidates, setCandidates] = useState<ExamRecord[] | null>(null);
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

  // Speaking room.
  const [busy, setBusy] = useState(false);
  const [waitingForAdvance, setWaitingForAdvance] = useState(false);
  const [recordedFor, setRecordedFor] = useState<string | null>(null);
  const [recordedCheckKey, setRecordedCheckKey] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [notesSaveState, setNotesSaveState] = useState<NotesSaveState>('idle');
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [earlyStopOpen, setEarlyStopOpen] = useState(false);
  const [advanceNoRecordingOpen, setAdvanceNoRecordingOpen] = useState(false);
  const [tick, setTick] = useState(0);

  const modeRef = useRef<Mode>(mode);
  modeRef.current = mode;
  const paperRef = useRef<ExamSpeakingPaper | null>(paper);
  paperRef.current = paper;
  const clockRef = useRef<ExamClock | null>(clock);
  clockRef.current = clock;
  const fetchedAtRef = useRef<number | null>(fetchedAt);
  fetchedAtRef.current = fetchedAt;
  const sessionEpochRef = useRef<number | null>(sessionEpoch);
  sessionEpochRef.current = sessionEpoch;
  const disposedRef = useRef(false);
  const takenOverRef = useRef(false);
  const sealedRef = useRef(false);
  const allowLeaveRef = useRef(false);
  const guardRef = useRef(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastClockKeyRef = useRef('');
  const refreshForClockRef = useRef<string | null>(null);
  const refreshInflightRef = useRef(false);
  const refreshAgainRef = useRef(false);
  const refreshTimerRef = useRef<number | null>(null);
  const refreshRef = useRef<() => Promise<boolean>>(async () => false);
  const sendAckRef = useRef<() => void>(() => {});
  const ackSentRef = useRef(false);
  const ackInflightRef = useRef(false);
  const ackRetryRef = useRef<number | null>(null);
  const autoStartedRef = useRef<string | null>(null);
  const suppressAutoRef = useRef<string | null>(null);
  const suppressUntilSyncRef = useRef<boolean>(false);
  const deadlineStopKeyRef = useRef<string | null>(null);
  const recordedEverRef = useRef<Set<string>>(new Set());
  const testTimerRef = useRef<number | null>(null);
  const queueKickRef = useRef<() => void>(() => {});
  const notesRef = useRef('');
  const notesDirtyRef = useRef(false);
  const notesHydratedRef = useRef(false);
  const notesInflightRef = useRef(false);
  const notesSaveTimerRef = useRef<number | null>(null);
  const notesRetryTimerRef = useRef<number | null>(null);
  const notesFlushRef = useRef<() => Promise<void>>(async () => {});
  const notesSectionRef = useRef<ExamSection | null | undefined>(undefined);
  const clientSeqRef = useRef(0);

  const recorder = useSpeakingRecorder(attemptId);
  const {
    start: startRecording,
    stop: stopRecording,
    startTest,
    stopTest,
    cancel: cancelRecording,
    release: releaseRecorder,
    clearError: clearRecorderError,
  } = recorder;
  const recordCancelRef = useRef(cancelRecording);
  recordCancelRef.current = cancelRecording;
  const recordReleaseRef = useRef(releaseRecorder);
  recordReleaseRef.current = releaseRecorder;

  const takeOverRef = useRef<() => void>(() => {});
  const onSealedRef = useRef<() => void>(() => {});
  const uploadQueue = useSpeakingUploadQueue({
    attemptId,
    enabled:
      (mode === 'live' || mode === 'closing') &&
      clock?.status === 'in_progress' &&
      !clock.sealed &&
      !takenOver,
    onTakenOver: () => takeOverRef.current(),
    onSealed: () => onSealedRef.current(),
  });
  queueKickRef.current = uploadQueue.kick;

  const takeOver = useCallback(() => {
    if (takenOverRef.current) return;
    takenOverRef.current = true;
    allowLeaveRef.current = true;
    if (refreshTimerRef.current != null) {
      window.clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
    recordReleaseRef.current();
    releaseAudio(audioRef.current);
    audioRef.current = null;
    setExaminerState('none');
    setExaminerKey(null);
    setAutoplayBlocked(false);
    setNotice(null);
    setTakenOver(true);
    setMode('terminal');
  }, []);

  const goReport = useCallback(() => {
    allowLeaveRef.current = true;
    // Best effort: the section transition flush usually already finished.
    void notesFlushRef.current();
    navigate(`/ielts/records/${attemptId}`, { replace: true });
  }, [attemptId, navigate]);

  const goSealed = useCallback(() => {
    if (sealedRef.current) return;
    sealedRef.current = true;
    allowLeaveRef.current = true;
    if (refreshTimerRef.current != null) {
      window.clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
    recordReleaseRef.current();
    releaseAudio(audioRef.current);
    audioRef.current = null;
    setExaminerState('none');
    void clearAudio(attemptId).catch(() => undefined);
    goReport();
  }, [attemptId, goReport]);

  const handleError = useCallback(
    (error: unknown, fallback = '网络异常，请稍后重试。') => {
      if (isTakenOverError(error)) {
        takeOver();
        return;
      }
      if (isSealedConflict(error)) {
        goSealed();
        return;
      }
      if (error instanceof BusinessError) {
        if (error.code === 41001) {
          setTerminalMessage(error.message);
          setMode('terminal');
          return;
        }
        setNotice(error.message);
        return;
      }
      setNotice(fallback);
    },
    [goSealed, takeOver],
  );

  const flushNotes = useCallback(async () => {
    if (!attemptId || disposedRef.current || sealedRef.current) return;
    if (!notesDirtyRef.current || notesInflightRef.current) return;
    const epoch = sessionEpochRef.current;
    const currentClock = clockRef.current;
    const currentMode = modeRef.current;
    if (epoch == null || !currentClock) return;
    if (currentClock.status !== 'in_progress' || currentClock.sealed) return;
    if (currentMode === 'loading' || currentMode === 'setup' || currentMode === 'terminal') return;
    notesInflightRef.current = true;
    setNotesSaveState('saving');
    const sentNotes = notesRef.current;
    let resave = false;
    try {
      // Reserve the seq in IndexedDB first: a reload continues above the
      // server's last stored seq instead of sending an ignored value.
      const storedSeq = await nextClientSeq(attemptId);
      const clientSeq = Math.max(storedSeq, clientSeqRef.current + 1);
      clientSeqRef.current = clientSeq;
      const result = await saveExamAnswers(attemptId, {
        sessionEpoch: epoch,
        clientSeq,
        answers: {},
        highlights: [],
        notes: '',
        flags: {},
        part2Notes: notesRef.current,
      });
      if (disposedRef.current) return;
      if (result.ignored) {
        setNotesSaveState('error');
        if (notesRetryTimerRef.current == null) {
          notesRetryTimerRef.current = window.setTimeout(() => {
            notesRetryTimerRef.current = null;
            void notesFlushRef.current();
          }, RETRY_SYNC_MS);
        }
        return;
      }
      if (notesRef.current === sentNotes) {
        notesDirtyRef.current = false;
        setNotesSaveState('saved');
      } else {
        notesDirtyRef.current = true;
        setNotesSaveState('pending');
        resave = true;
      }
    } catch (error) {
      if (disposedRef.current) return;
      if (isTakenOverError(error)) {
        takeOver();
        return;
      }
      if (isSealedConflict(error)) {
        goSealed();
        return;
      }
      const stillLive =
        clockRef.current?.status === 'in_progress' && clockRef.current.sealed === false;
      if (!stillLive) {
        notesDirtyRef.current = false;
        setNotesSaveState('error');
        return;
      }
      setNotesSaveState('error');
      if (notesRetryTimerRef.current == null) {
        notesRetryTimerRef.current = window.setTimeout(() => {
          notesRetryTimerRef.current = null;
          void notesFlushRef.current();
        }, RETRY_SYNC_MS);
      }
    } finally {
      notesInflightRef.current = false;
      if (resave && !disposedRef.current && notesDirtyRef.current) {
        if (notesSaveTimerRef.current == null) {
          notesSaveTimerRef.current = window.setTimeout(() => {
            notesSaveTimerRef.current = null;
            void notesFlushRef.current();
          }, 0);
        }
      }
    }
  }, [attemptId, goSealed, takeOver]);
  notesFlushRef.current = flushNotes;

  const flushNotesNow = useCallback(() => {
    if (notesSaveTimerRef.current != null) {
      window.clearTimeout(notesSaveTimerRef.current);
      notesSaveTimerRef.current = null;
    }
    void notesFlushRef.current();
  }, []);

  const handleNotesChange = useCallback((value: string) => {
    notesRef.current = value;
    notesDirtyRef.current = true;
    setNotes(value);
    setNotesSaveState('pending');
    if (notesSaveTimerRef.current != null) {
      window.clearTimeout(notesSaveTimerRef.current);
    }
    notesSaveTimerRef.current = window.setTimeout(() => {
      notesSaveTimerRef.current = null;
      void notesFlushRef.current();
    }, NOTES_SAVE_DEBOUNCE_MS);
  }, []);

  const applyPaper = useCallback(
    (nextPaper: ExamSpeakingPaper, clockOverride?: ExamClock) => {
      if (disposedRef.current) return;
      const nextClock = clockOverride ?? nextPaper.clock;
      const expectedEpoch = sessionEpochRef.current;
      if (expectedEpoch != null && nextClock.sessionEpoch !== expectedEpoch) {
        takeOver();
        return;
      }
      setPaper(nextPaper);
      if (!notesHydratedRef.current && !notesDirtyRef.current) {
        const serverNotes = typeof nextPaper.part2Notes === 'string' ? nextPaper.part2Notes : '';
        notesHydratedRef.current = true;
        notesRef.current = serverNotes;
        setNotes(serverNotes);
        if (serverNotes) setNotesSaveState('saved');
      }
      lastClockKeyRef.current = clockKey(nextClock);
      refreshForClockRef.current = null;
      suppressUntilSyncRef.current = false;
      setClock(nextClock);
      setFetchedAt(Date.now());
      const nextMode = modeFromClock(nextClock);
      setMode((prev) => {
        if (prev === 'terminal') return prev;
        if (prev === 'closing') return nextMode === 'terminal' ? 'terminal' : prev;
        if (prev === 'setup') return prev;
        return nextMode;
      });
      if (nextClock.status === 'cancelled' || nextClock.status === 'preview_ended') {
        setTerminalMessage(
          nextClock.status === 'cancelled' ? '播放回执窗口已过，场次已取消' : '考试已结束',
        );
      }
    },
    [takeOver],
  );

  const applyClockOnly = useCallback(
    (nextClock: ExamClock, at: number) => {
      if (disposedRef.current) return;
      const expectedEpoch = sessionEpochRef.current;
      if (expectedEpoch != null && nextClock.sessionEpoch !== expectedEpoch) {
        takeOver();
        return;
      }
      setClock(nextClock);
      setFetchedAt(at);
      const nextMode = modeFromClock(nextClock);
      setMode((prev) => {
        if (prev === 'terminal') return prev;
        if (prev === 'loading' || prev === 'setup') return prev;
        if (prev === 'closing') return nextMode === 'terminal' ? 'terminal' : prev;
        return nextMode;
      });
      if (nextClock.status === 'cancelled' || nextClock.status === 'preview_ended') {
        setTerminalMessage(
          nextClock.status === 'cancelled' ? '播放回执窗口已过，场次已取消' : '考试已结束',
        );
      }
    },
    [takeOver],
  );

  const refreshSnapshot = useCallback(async (): Promise<boolean> => {
    if (!attemptId || disposedRef.current) return false;
    if (modeRef.current === 'terminal' || modeRef.current === 'setup') return false;
    if (refreshInflightRef.current) {
      refreshAgainRef.current = true;
      return false;
    }
    refreshInflightRef.current = true;
    try {
      const [nextClock, nextPaper] = await Promise.all([
        fetchExamClock(attemptId),
        fetchExamPaper<ExamSpeakingPaper>(attemptId),
      ]);
      if (disposedRef.current) return false;
      applyPaper(nextPaper, nextClock);
      if (refreshTimerRef.current != null) {
        window.clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
      return true;
    } catch (error) {
      if (disposedRef.current) return false;
      if (isTakenOverError(error)) {
        takeOver();
        return false;
      }
      if (isSealedConflict(error)) {
        goSealed();
        return false;
      }
      if (error instanceof BusinessError && error.code === 41001) {
        setTerminalMessage(error.message);
        setMode('terminal');
        return false;
      }
      if (error instanceof BusinessError) setNotice(error.message);
      else setNotice('状态同步中，正在重试…');
      if (refreshTimerRef.current == null) {
        refreshTimerRef.current = window.setTimeout(() => {
          refreshTimerRef.current = null;
          void refreshRef.current();
        }, RETRY_SYNC_MS);
      }
      return false;
    } finally {
      refreshInflightRef.current = false;
      if (refreshAgainRef.current && !disposedRef.current) {
        refreshAgainRef.current = false;
        void refreshRef.current();
      }
    }
  }, [applyPaper, attemptId, goSealed, takeOver]);
  refreshRef.current = refreshSnapshot;

  const sendAck = useCallback(() => {
    if (modeRef.current !== 'pending' || ackSentRef.current || ackInflightRef.current) return;
    const epoch = sessionEpochRef.current;
    if (epoch == null) return;
    ackInflightRef.current = true;
    void ackExamPlayback(attemptId, { sessionEpoch: epoch }).then(
      (nextClock) => {
        ackInflightRef.current = false;
        ackSentRef.current = true;
        if (disposedRef.current) return;
        if (ackRetryRef.current != null) {
          window.clearTimeout(ackRetryRef.current);
          ackRetryRef.current = null;
        }
        setAutoplayBlocked(false);
        // Do not refresh the paper here: a new signed URL would restart the
        // examiner audio. Only the clock is applied.
        lastClockKeyRef.current = clockKey(nextClock);
        applyClockOnly(nextClock, Date.now());
      },
      (error: unknown) => {
        ackInflightRef.current = false;
        if (disposedRef.current) return;
        if (isTakenOverError(error)) {
          takeOver();
          return;
        }
        if (isSealedConflict(error)) {
          goSealed();
          return;
        }
        if (error instanceof BusinessError && error.code === 41001) {
          setTerminalMessage(error.message);
          setMode('terminal');
          return;
        }
        setNotice('回执未确认，正在重试…');
        if (ackRetryRef.current == null) {
          ackRetryRef.current = window.setTimeout(() => {
            ackRetryRef.current = null;
            sendAckRef.current();
          }, 1_500);
        }
      },
    );
  }, [applyClockOnly, attemptId, goSealed, takeOver]);
  sendAckRef.current = sendAck;

  const loadSetupData = useCallback(async (record: ExamRecord) => {
    setSetupError(null);
    setCandidates(null);
    try {
      const [consentValue, records] = await Promise.all([
        fetchSpeakingConsent(),
        fetchExamRecords({ setId: record.setId, pageSize: 50 }),
      ]);
      setConsent(consentValue);
      const containsRoute = records.rows.some((row) => row.attemptId === record.attemptId);
      const merged = containsRoute ? records.rows : [record, ...records.rows];
      setCandidates(filterPairingCandidates(merged, record.setId, Date.now()));
    } catch (error) {
      if (error instanceof BusinessError) setSetupError(error.message);
      else setSetupError('无法加载开考信息，请检查网络后重试。');
      setCandidates([]);
    }
  }, []);

  // Mount / attempt switch.
  useEffect(() => {
    let cancelledLoad = false;
    disposedRef.current = false;
    takenOverRef.current = false;
    sealedRef.current = false;
    allowLeaveRef.current = false;
    ackSentRef.current = false;
    ackInflightRef.current = false;
    autoStartedRef.current = null;
    suppressAutoRef.current = null;
    suppressUntilSyncRef.current = false;
    deadlineStopKeyRef.current = null;
    recordedEverRef.current = new Set();
    lastClockKeyRef.current = '';
    refreshForClockRef.current = null;

    setMode('loading');
    setPaper(null);
    setClock(null);
    setFetchedAt(null);
    setSessionEpoch(null);
    setLoadError(null);
    setLoadErrorLrw(false);
    setNotice(null);
    setTerminalMessage(null);
    setTakenOver(false);
    setAutoplayBlocked(false);
    setExaminerState('none');
    setExaminerKey(null);
    setSetupRouteRecord(null);
    setSetupSetId('');
    setConsent({ text: '', retentionDays: 0 });
    setConsentAccepted(false);
    setCandidates(null);
    setPairingChoice('');
    setTestState('idle');
    setTestBlobUrl(null);
    setTestConfirmed(false);
    setStarting(false);
    setSetupError(null);
    setActiveAttempt(null);
    setBusy(false);
    setWaitingForAdvance(false);
    setRecordedFor(null);
    setRecordedCheckKey(null);
    setNotes('');
    setNotesSaveState('idle');
    notesRef.current = '';
    notesDirtyRef.current = false;
    notesHydratedRef.current = false;
    notesInflightRef.current = false;
    notesSectionRef.current = undefined;
    clientSeqRef.current = 0;
    if (notesSaveTimerRef.current != null) {
      window.clearTimeout(notesSaveTimerRef.current);
      notesSaveTimerRef.current = null;
    }
    if (notesRetryTimerRef.current != null) {
      window.clearTimeout(notesRetryTimerRef.current);
      notesRetryTimerRef.current = null;
    }
    setLeaveOpen(false);
    setEarlyStopOpen(false);
    setAdvanceNoRecordingOpen(false);

    if (testTimerRef.current != null) {
      window.clearTimeout(testTimerRef.current);
      testTimerRef.current = null;
    }
    if (ackRetryRef.current != null) {
      window.clearTimeout(ackRetryRef.current);
      ackRetryRef.current = null;
    }

    if (!attemptId) {
      setLoadError('缺少场次');
      return;
    }

    void (async () => {
      try {
        const routePaper = await fetchExamPaper<ExamPaper | ExamSpeakingPaper>(attemptId);
        if (cancelledLoad) return;

        if (routePaper.kind === 'speaking') {
          const speakingPaper = routePaper as ExamSpeakingPaper;
          const provisional = speakingPaper.clock;
          if (provisional.status === 'cancelled') {
            setTerminalMessage('播放回执窗口已过，场次已取消');
            setMode('terminal');
            return;
          }
          const open =
            provisional.status === 'pending_playback' ||
            (provisional.status === 'in_progress' && !provisional.sealed);
          if (!open) {
            applyPaper(speakingPaper);
            return;
          }
          const session = await openExamSessionOnce(attemptId, readExamClientId());
          if (cancelledLoad) return;
          const nextPaper = await fetchExamPaper<ExamSpeakingPaper>(attemptId);
          if (cancelledLoad) return;
          if (session.readOnly) {
            applyPaper(nextPaper);
            return;
          }
          sessionEpochRef.current = session.sessionEpoch;
          setSessionEpoch(session.sessionEpoch);
          applyPaper(nextPaper);
          return;
        }

        if (routePaper.kind === 'preview') {
          setLoadError('试考场次不能进入口语考试。');
          return;
        }

        // An LRW attempt is the entry point: its report carries the setId and
        // pairing status. The server still validates the 7-day link window.
        let report;
        try {
          report = await fetchExamReport(attemptId);
        } catch (error) {
          if (cancelledLoad) return;
          if (error instanceof BusinessError) {
            if (error.code === 40906) {
              setLoadError('请先完成笔试，再开始口语考试。');
              setLoadErrorLrw(true);
              return;
            }
            setLoadError(error.message);
            return;
          }
          setLoadError('无法读取笔试场次，请稍后重试。');
          return;
        }
        if (cancelledLoad) return;
        if (!report.setId) {
          setLoadError('笔试场次缺少套题信息。');
          return;
        }
        const routeRecord: ExamRecord = {
          attemptId,
          setId: report.setId,
          setTitle: null,
          examType: report.examType,
          kind: report.kind,
          status: report.status,
          submittedAt: report.submittedAt,
          durationMs: report.durationMs,
          countsForPortrait: false,
          scores: report.scores,
          voidReason: report.voidReason,
        };
        setSetupRouteRecord(routeRecord);
        setSetupSetId(report.setId);
        setMode('setup');
        void loadSetupData(routeRecord);
      } catch (error) {
        if (cancelledLoad) return;
        if (isTakenOverError(error)) {
          takeOver();
          return;
        }
        if (isSealedConflict(error)) {
          goSealed();
          return;
        }
        if (error instanceof BusinessError) {
          if (error.code === 41001) {
            setTerminalMessage(error.message);
            setMode('terminal');
            return;
          }
          setLoadError(error.message);
          return;
        }
        setLoadError('无法进入口语考试，请稍后重试。');
      }
    })();

    return () => {
      cancelledLoad = true;
    };
  }, [applyPaper, attemptId, goSealed, loadSetupData, takeOver]);

  // Unmount cleanup.
  useEffect(() => {
    return () => {
      if (notesSaveTimerRef.current != null) {
        window.clearTimeout(notesSaveTimerRef.current);
        notesSaveTimerRef.current = null;
      }
      if (notesRetryTimerRef.current != null) {
        window.clearTimeout(notesRetryTimerRef.current);
        notesRetryTimerRef.current = null;
      }
      // Fire before marking the page disposed; the response is ignored after.
      void notesFlushRef.current();
      disposedRef.current = true;
      if (testTimerRef.current != null) window.clearTimeout(testTimerRef.current);
      if (ackRetryRef.current != null) window.clearTimeout(ackRetryRef.current);
      if (refreshTimerRef.current != null) window.clearTimeout(refreshTimerRef.current);
    };
  }, []);

  // Leaving Part 2 prep (advance or deadline) saves the notes once.
  useEffect(() => {
    const previous = notesSectionRef.current;
    const next = clock?.section;
    notesSectionRef.current = next;
    if (previous === 'part2_prep' && next !== 'part2_prep') flushNotesNow();
  }, [clock?.section, flushNotesNow]);

  // Tab hide / page close is the last chance before the debounce expires.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushNotesNow();
    };
    const onPageHide = () => flushNotesNow();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [flushNotesNow]);

  useEffect(() => {
    if (!testBlobUrl) return;
    return () => URL.revokeObjectURL(testBlobUrl);
  }, [testBlobUrl]);

  const pendingFirst = useMemo(() => (paper ? firstSpeakingStep(paper) : null), [paper]);
  const currentQuestionId = paper?.speaking.currentQuestionId ?? null;
  const liveQuestion = useMemo<ExamSpeakingQuestion | null>(() => {
    if (!paper || !clock) return null;
    const direct = speakingQuestionForSection(paper, clock.section, currentQuestionId);
    if (direct) return direct;
    // After playback-ack the paper is intentionally stale. Mirror enterStart.
    if (
      pendingFirst?.kind === 'question' &&
      (clock.section === 'part1' || clock.section === 'part3')
    ) {
      return pendingFirst.question;
    }
    return null;
  }, [clock, currentQuestionId, paper, pendingFirst]);
  const currentQuestion =
    mode === 'pending'
      ? pendingFirst?.kind === 'question'
        ? pendingFirst.question
        : null
      : mode === 'live'
        ? liveQuestion
        : null;
  const currentStage = stageKey(
    clock?.section,
    paper?.speaking.sectionEnteredAt,
    currentQuestion?.questionId ?? currentQuestionId,
  );
  const playbackUrl = currentQuestion?.audio?.url ?? null;
  const playbackKey = playbackKeyOf(currentQuestion, audioNonce);
  const currentSuppressionKey = suppressionKey(clock?.section, paper?.speaking.sectionEnteredAt);
  const autoSuppressed =
    suppressUntilSyncRef.current ||
    (suppressAutoRef.current != null && suppressAutoRef.current === currentSuppressionKey);
  // Latest-value ref so the audio effect does not restart when suppression flips.
  const autoSuppressedRef = useRef(false);
  autoSuppressedRef.current = autoSuppressed;
  const recordQuestionId = liveQuestion?.questionId ?? null;
  const recordingCheckReady = recordQuestionId != null && recordedCheckKey === recordQuestionId;

  const nowMs = Date.now();
  const capMs = speakingCapMs(paper, clock?.section, liveQuestion);
  const remain =
    mode === 'live' && clock
      ? speakingRemainMs(clock, fetchedAt, nowMs, capMs)
      : mode === 'closing' && clock && !clock.sealed && clock.section === 'upload_wait'
        ? speakingRemainMs(clock, fetchedAt, nowMs)
        : null;
  // `sectionEnteredAt` is per question/stage (the server rewrites it on every
  // advance). The pending paper is intentionally not refreshed after ack, so
  // its first stage falls back to the server's playbackAckAt.
  const paperStageMatches =
    paper?.speaking.section != null && paper.speaking.section === clock?.section;
  const enteredAt =
    paperStageMatches && typeof paper.speaking.sectionEnteredAt === 'number'
      ? paper.speaking.sectionEnteredAt
      : paper?.speaking.section == null &&
          (clock?.section === 'part1' || clock?.section === 'part3')
        ? (clock?.playbackAckAt ?? null)
        : null;
  const elapsed = elapsedSinceEntered(clock, fetchedAt, nowMs, enteredAt);
  const undoAvailable =
    mode === 'live' &&
    !busy &&
    !waitingForAdvance &&
    canArmUndo(paper, clock?.section, liveQuestion?.questionId ?? currentQuestionId) &&
    elapsed != null &&
    elapsed <= UNDO_WINDOW_MS;
  const advanceAvailable = elapsed == null || elapsed >= PART_ADVANCE_MIN_MS;
  const earlyStopAvailable =
    mode === 'live' &&
    clock?.section === 'part2_speak' &&
    !waitingForAdvance &&
    elapsed != null &&
    elapsed >= EARLY_STOP_MIN_MS;

  // Examiner audio. `mode` is deliberately not a dependency: ack turning
  // pending into live must not recreate and restart the same audio.
  useEffect(() => {
    if (modeRef.current !== 'pending' && modeRef.current !== 'live') return;
    if (!playbackKey || !playbackUrl) {
      setExaminerState('none');
      setExaminerKey(null);
      return;
    }
    const audio = new Audio(playbackUrl);
    audio.preload = 'auto';
    audioRef.current = audio;
    setExaminerKey(playbackKey);
    setExaminerState('loading');
    let stopped = false;
    const onPlaying = () => {
      if (stopped) return;
      setAutoplayBlocked(false);
      setExaminerState('playing');
      if (modeRef.current === 'pending') sendAckRef.current();
    };
    const onEnded = () => {
      if (!stopped) setExaminerState('ended');
    };
    const onError = () => {
      if (!stopped) setExaminerState('error');
    };
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);
    if (autoSuppressedRef.current) {
      setExaminerState('none');
    } else {
      void audio.play().catch(() => {
        if (stopped) return;
        setExaminerState('blocked');
        setAutoplayBlocked(true);
      });
    }
    return () => {
      stopped = true;
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      releaseAudio(audio);
      if (audioRef.current === audio) audioRef.current = null;
    };
  }, [audioNonce, playbackKey, playbackUrl]);

  // Stop audio/mic outside the live stages.
  useEffect(() => {
    if (mode === 'pending' || mode === 'live') return;
    releaseAudio(audioRef.current);
    audioRef.current = null;
    setExaminerState('none');
    setExaminerKey(null);
    setAutoplayBlocked(false);
  }, [mode]);

  useEffect(() => {
    if (mode === 'terminal') releaseRecorder();
  }, [mode, releaseRecorder]);

  useEffect(() => {
    if (mode !== 'live' && mode !== 'closing') return;
    const id = window.setInterval(() => setTick((value) => value + 1), 500);
    return () => window.clearInterval(id);
  }, [mode]);

  // Reset per-stage stop state when the server stage advances.
  useEffect(() => {
    setWaitingForAdvance(false);
    deadlineStopKeyRef.current = null;
  }, [currentStage]);

  // A changed server clock key means a question/section advanced. Refresh the
  // paper so the next examiner audio and currentQuestionId are current.
  useEffect(() => {
    if (mode !== 'live' || !clock) return;
    const key = clockKey(clock);
    if (lastClockKeyRef.current === key) return;
    if (refreshForClockRef.current === key) return;
    refreshForClockRef.current = key;
    void refreshRef.current().then((ok) => {
      if (!ok) refreshForClockRef.current = null;
    });
  }, [clock, mode]);

  // While waiting for a server auto-advance, poll faster than the 30s clock.
  useEffect(() => {
    if (!waitingForAdvance || mode !== 'live') return;
    let stopped = false;
    const poll = async () => {
      try {
        const nextClock = await fetchExamClock(attemptId);
        if (stopped) return;
        const changed = clockKey(clockRef.current) !== clockKey(nextClock);
        applyClockOnly(nextClock, Date.now());
        if (nextClock.status !== 'in_progress' || nextClock.sealed) return;
        if (changed) await refreshRef.current();
      } catch (error) {
        if (stopped) return;
        if (isTakenOverError(error)) takeOver();
      }
    };
    void poll();
    const id = window.setInterval(poll, 1_000);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [applyClockOnly, attemptId, mode, takeOver, waitingForAdvance]);

  // Deadline auto-stop. The countdown itself is derived from the server clock;
  // the interval only re-renders and retries this check.
  useEffect(() => {
    if (mode !== 'live' || !clock || !isSpeakingTimedSection(clock.section)) return;
    if (remain == null || remain > 0) return;
    const key = stageKey(clock.section, paper?.speaking.sectionEnteredAt, recordQuestionId);
    if (deadlineStopKeyRef.current === key) return;
    deadlineStopKeyRef.current = key;
    setWaitingForAdvance(true);
    if (recorder.recording) {
      void stopRecording().then(async (result) => {
        if (!result) return;
        let saved = result.saved;
        if (!saved && recordQuestionId && result.blob.size > 0) {
          try {
            await putAudioBlob({
              attemptId,
              questionId: recordQuestionId,
              blob: result.blob,
              durationMs: result.durationMs,
              createdAt: Date.now(),
            });
            saved = true;
          } catch {
            // Fall through to the notice below.
          }
        }
        if (saved) {
          if (recordQuestionId) {
            recordedEverRef.current.add(recordQuestionId);
            setRecordedFor(recordQuestionId);
            setRecordedCheckKey(recordQuestionId);
          }
          queueKickRef.current();
        } else if (result.blob.size > 0) {
          setNotice('录音暂存失败，请保持页面打开。');
        }
      });
    }
  }, [
    attemptId,
    clock,
    mode,
    paper?.speaking.sectionEnteredAt,
    recordQuestionId,
    recorder.recording,
    remain,
    stopRecording,
    tick,
  ]);

  // An existing local blob means this question was already recorded (refresh,
  // or the queue has not uploaded it yet). Never silently overwrite it.
  useEffect(() => {
    if (!attemptId || !recordQuestionId) {
      setRecordedFor(null);
      setRecordedCheckKey(null);
      return;
    }
    let cancelled = false;
    setRecordedCheckKey(null);
    void getAudioBlob(attemptId, recordQuestionId).then(
      (row) => {
        if (cancelled) return;
        if (row) recordedEverRef.current.add(recordQuestionId);
        setRecordedFor(row ? recordQuestionId : null);
        setRecordedCheckKey(recordQuestionId);
      },
      () => {
        if (cancelled) return;
        setRecordedFor(null);
        setRecordedCheckKey(recordQuestionId);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [attemptId, recordQuestionId]);

  // Auto-start recording once the examiner audio has ended.
  useEffect(() => {
    if (mode !== 'live') return;
    if (waitingForAdvance) return;
    if (!isSpeakingCaptureSection(clock?.section)) return;
    const question = liveQuestion;
    if (!question) return;
    const qid = question.questionId;
    const stage = stageKey(
      clockRef.current?.section,
      paperRef.current?.speaking.sectionEnteredAt,
      qid,
    );
    if (autoStartedRef.current === stage) return;
    if (recorder.recording || recorder.starting) return;
    if (suppressUntilSyncRef.current) return;
    if (
      suppressAutoRef.current != null &&
      suppressAutoRef.current ===
        suppressionKey(clockRef.current?.section, paperRef.current?.speaking.sectionEnteredAt)
    ) {
      return;
    }
    if (!recordingCheckReady) return;
    if (recordedFor === qid || recordedEverRef.current.has(qid)) return;
    if (question.audio?.url) {
      const expectedKey = playbackKeyOf(question, audioNonce);
      if (examinerKey !== expectedKey) return;
      if (examinerState !== 'ended') return;
    }
    autoStartedRef.current = stage;
    void startRecording(qid);
  }, [
    audioNonce,
    clock?.section,
    examinerKey,
    examinerState,
    liveQuestion,
    mode,
    paper?.speaking.sectionEnteredAt,
    recordedFor,
    recordingCheckReady,
    recorder.recording,
    recorder.starting,
    startRecording,
    waitingForAdvance,
  ]);

  // Poll report while upload_wait/sealed; the server seals automatically once
  // every required recording is stored.
  useEffect(() => {
    if (mode !== 'closing') return;
    let stopped = false;
    let navigating = false;
    const poll = async () => {
      if (navigating) return;
      try {
        const [nextClock, report] = await Promise.all([
          fetchExamClock(attemptId),
          fetchExamReport(attemptId).catch((error: unknown) => {
            if (error instanceof BusinessError && error.code === 40906) return null;
            throw error;
          }),
        ]);
        if (stopped) return;
        applyClockOnly(nextClock, Date.now());
        if (report) {
          navigating = true;
          await clearAudio(attemptId).catch(() => undefined);
          if (!stopped) goReport();
        }
      } catch (error) {
        if (stopped) return;
        if (isTakenOverError(error)) {
          takeOver();
          return;
        }
        if (isSealedConflict(error)) {
          goSealed();
          return;
        }
        if (error instanceof BusinessError && error.code === 41001) {
          setTerminalMessage(error.message);
          setMode('terminal');
        }
      }
    };
    void poll();
    const id = window.setInterval(poll, 2_000);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [applyClockOnly, attemptId, goReport, goSealed, mode, takeOver]);

  takeOverRef.current = takeOver;
  onSealedRef.current = goSealed;

  const sessionTransport = useMemo(
    () => ({
      fetchClock: async (id: string) => {
        try {
          return await fetchExamClock(id);
        } catch (error) {
          if (isSealedConflict(error)) onSealedRef.current();
          throw error;
        }
      },
      heartbeat: async (id: string, body: Parameters<typeof heartbeatExam>[1]) => {
        try {
          return await heartbeatExam(id, body);
        } catch (error) {
          if (isSealedConflict(error)) onSealedRef.current();
          throw error;
        }
      },
      reportAudioPosition: async (
        id: string,
        body: Parameters<typeof reportExamAudioPosition>[1],
      ) => {
        try {
          return await reportExamAudioPosition(id, body);
        } catch (error) {
          if (isSealedConflict(error)) onSealedRef.current();
          throw error;
        }
      },
    }),
    [],
  );
  const sessionActive = mode === 'pending' || mode === 'live' || mode === 'closing';
  useExamSession({
    attemptId: sessionActive ? attemptId : '',
    sessionEpoch,
    section: clock?.section ?? null,
    playbackPhase: clock?.playbackPhase ?? null,
    autoplayBlocked,
    queuePending: uploadQueue.pendingCount > 0,
    playing: false,
    getAudioPositionMs: () => null,
    transport: sessionTransport,
    onClock: applyClockOnly,
    onTakenOver: takeOver,
  });

  // Cheap safety net: if the heartbeat path is disabled (sealed), the closing
  // poll still notices a newer session epoch.
  useEffect(() => {
    if (mode !== 'live' || sessionEpoch == null) return;
    if (clock && clock.sessionEpoch !== sessionEpoch) takeOver();
  }, [clock, mode, sessionEpoch, takeOver]);

  const guard = mode === 'live' || mode === 'closing';
  guardRef.current = guard;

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
    if (guard || blocker.state !== 'blocked') return;
    setLeaveOpen(false);
    blocker.reset();
  }, [blocker, guard]);

  const stay = useCallback(() => {
    setLeaveOpen(false);
    if (blocker.state === 'blocked') blocker.reset();
  }, [blocker]);

  const confirmLeave = useCallback(() => {
    allowLeaveRef.current = true;
    flushNotesNow();
    releaseAudio(audioRef.current);
    audioRef.current = null;
    setLeaveOpen(false);
    if (blocker.state === 'blocked') blocker.proceed();
  }, [blocker, flushNotesNow]);

  const playExaminer = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setExaminerState('loading');
    void audio.play().catch(() => {
      setExaminerState('blocked');
      setAutoplayBlocked(true);
    });
  }, []);

  const reloadExaminer = useCallback(() => {
    setAudioNonce((value) => value + 1);
    void refreshRef.current();
  }, []);

  const manualStartRecording = useCallback(() => {
    const question = liveQuestion;
    if (!question || recorder.recording || recorder.starting) return;
    autoStartedRef.current = stageKey(
      clockRef.current?.section,
      paperRef.current?.speaking.sectionEnteredAt,
      question.questionId,
    );
    clearRecorderError();
    void startRecording(question.questionId);
  }, [clearRecorderError, liveQuestion, recorder.recording, recorder.starting, startRecording]);

  const stopAndSave = useCallback(async (): Promise<boolean> => {
    const question = liveQuestion;
    const qid = question?.questionId ?? null;
    if (!recorder.recording) return qid != null && recordedEverRef.current.has(qid);
    const result = await stopRecording();
    if (!result) return false;
    if (!result.saved && qid && result.blob.size > 0) {
      try {
        await putAudioBlob({
          attemptId,
          questionId: qid,
          blob: result.blob,
          durationMs: result.durationMs,
          createdAt: Date.now(),
        });
        result.saved = true;
      } catch {
        // The hook already surfaced a storage error; keep the blob unsaved.
      }
    }
    if (!result.saved) return false;
    if (qid) {
      recordedEverRef.current.add(qid);
      setRecordedFor(qid);
      setRecordedCheckKey(qid);
    }
    queueKickRef.current();
    return true;
  }, [attemptId, liveQuestion, recordedEverRef, recorder.recording, stopRecording]);

  // The server can enter upload_wait before the local deadline tick. Stop and
  // persist whatever was being recorded instead of discarding it on release.
  useEffect(() => {
    if (mode !== 'closing' || !recorder.recording) return;
    void stopAndSave();
  }, [mode, recorder.recording, stopAndSave]);

  const finishQuestion = useCallback(
    async (force = false) => {
      if (busy || waitingForAdvance) return;
      const section = clockRef.current?.section;
      if (!isSpeakingRecordingSection(section) || section === 'part2_speak') return;
      const question = liveQuestion;
      const qid = question?.questionId ?? null;
      const epoch = sessionEpochRef.current;
      if (!qid || epoch == null) {
        setNotice('题目状态未同步，请稍候重试。');
        return;
      }
      if (!force && !recorder.recording) {
        const known = recordedFor === qid || recordedEverRef.current.has(qid);
        if (!known) {
          setAdvanceNoRecordingOpen(true);
          return;
        }
      }
      setBusy(true);
      setNotice(null);
      try {
        if (recorder.recording) {
          const saved = await stopAndSave();
          if (!saved) {
            setNotice('录音暂存失败，请重试本题录音后再结束。');
            return;
          }
        }
        setWaitingForAdvance(true);
        await speakingEvent(attemptId, {
          sessionEpoch: epoch,
          type: 'part_advance',
          questionId: qid,
        });
        await refreshRef.current();
      } catch (error) {
        setWaitingForAdvance(false);
        handleError(error);
        if (error instanceof BusinessError && error.code === 40912) {
          void refreshRef.current();
        }
      } finally {
        setBusy(false);
      }
    },
    [
      attemptId,
      busy,
      handleError,
      liveQuestion,
      recordedFor,
      recorder.recording,
      stopAndSave,
      waitingForAdvance,
    ],
  );

  const runEarlyStop = useCallback(async () => {
    if (busy || waitingForAdvance) return;
    if (clockRef.current?.section !== 'part2_speak') return;
    const epoch = sessionEpochRef.current;
    if (epoch == null) return;
    setEarlyStopOpen(false);
    setBusy(true);
    setNotice(null);
    try {
      if (recorder.recording) {
        const saved = await stopAndSave();
        if (!saved) {
          setNotice('录音暂存失败，请重试后再提前结束。');
          return;
        }
      }
      setWaitingForAdvance(true);
      await speakingEvent(attemptId, {
        sessionEpoch: epoch,
        type: 'early_stop',
        questionId: PART2_LONG_TURN_ID,
      });
      await refreshRef.current();
    } catch (error) {
      setWaitingForAdvance(false);
      handleError(error);
    } finally {
      setBusy(false);
    }
  }, [attemptId, busy, handleError, recorder.recording, stopAndSave, waitingForAdvance]);

  const runUndo = useCallback(async () => {
    if (busy || waitingForAdvance) return;
    const section = clockRef.current?.section;
    const qid = liveQuestion?.questionId ?? paperRef.current?.speaking.currentQuestionId ?? null;
    const epoch = sessionEpochRef.current;
    if (!qid || epoch == null || !canArmUndo(paperRef.current, section, qid)) return;
    setBusy(true);
    setNotice(null);
    try {
      const result = await speakingEvent(attemptId, {
        sessionEpoch: epoch,
        type: 'undo',
        questionId: qid,
      });
      suppressAutoRef.current = suppressionKey(result.section, result.sectionEnteredAt);
      suppressUntilSyncRef.current = true;
      if (recorder.recording) cancelRecording();
      setWaitingForAdvance(false);
      setNotice('已撤回上一题，原录音保留。');
      await refreshRef.current();
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(false);
    }
  }, [
    attemptId,
    busy,
    cancelRecording,
    handleError,
    liveQuestion,
    recorder.recording,
    waitingForAdvance,
  ]);

  const runTestRecording = useCallback(async () => {
    if (testState === 'recording') return;
    if (testTimerRef.current != null) {
      window.clearTimeout(testTimerRef.current);
      testTimerRef.current = null;
    }
    setTestConfirmed(false);
    setTestBlobUrl(null);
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
    }, 3_000);
  }, [startTest, stopTest, testState]);

  const setupReady = speakingSetupReady({
    consentAccepted,
    pairingChoice,
    testConfirmed,
    supported: recorder.supported,
    candidatesLoaded: candidates != null,
    starting,
  });

  const startExam = useCallback(async () => {
    if (starting || !setupReady || !setupSetId) return;
    setStarting(true);
    setSetupError(null);
    setActiveAttempt(null);
    try {
      const choice = speakingStartChoice(pairingChoice);
      if (!choice) return;
      const result = await startSpeakingExam({
        setId: setupSetId,
        linkedLrwAttemptId: choice.linkedLrwAttemptId,
        confirmUnlinked: choice.confirmUnlinked,
        consent: true,
      });
      allowLeaveRef.current = true;
      navigate(`/ielts/exam/${result.attemptId}/speaking`, { replace: true });
    } catch (error) {
      if (isTakenOverError(error)) {
        takeOver();
        return;
      }
      if (error instanceof BusinessError) {
        if (error.code === 40901) {
          const data =
            error.data && typeof error.data === 'object'
              ? (error.data as { activeAttemptId?: unknown; activeKind?: unknown })
              : null;
          const activeId = data && data.activeAttemptId != null ? String(data.activeAttemptId) : '';
          const activeKind = data && data.activeKind != null ? String(data.activeKind) : '';
          if (activeId) setActiveAttempt({ attemptId: activeId, kind: activeKind });
          setSetupError(error.message);
          return;
        }
        if (error.code === 40904) {
          setSetupError(error.message);
          if (setupRouteRecord) void loadSetupData(setupRouteRecord);
          return;
        }
        setSetupError(error.message);
        return;
      }
      setSetupError('开考失败，请检查网络后重试。');
    } finally {
      setStarting(false);
    }
  }, [
    loadSetupData,
    navigate,
    pairingChoice,
    setupReady,
    setupRouteRecord,
    setupSetId,
    starting,
    takeOver,
  ]);

  const topLabel =
    mode === 'setup'
      ? '口语入场准备'
      : mode === 'pending'
        ? '待开始'
        : mode === 'live'
          ? speakingSectionLabel(clock?.section)
          : mode === 'closing'
            ? '录音上传'
            : '口语考试';
  const topStatus =
    mode === 'setup'
      ? '入场准备'
      : mode === 'pending'
        ? '等待开始'
        : mode === 'live'
          ? recorder.recording
            ? '录音中'
            : uploadQueue.pendingCount > 0 || uploadQueue.uploading
              ? `录音保存中（${uploadQueue.pendingCount} 段）`
              : '录音已保存'
          : mode === 'closing'
            ? uploadQueue.pendingCount > 0 || uploadQueue.uploading
              ? `录音保存中（${uploadQueue.pendingCount} 段）`
              : '录音已保存'
            : takenOver
              ? '已在另一窗口继续'
              : '已结束';

  const examinerHint =
    examinerState === 'loading'
      ? '考官音频加载中…'
      : examinerState === 'playing'
        ? '正在播放考官音频，请先听题…'
        : examinerState === 'ended'
          ? '考官音频播放完毕。'
          : examinerState === 'blocked'
            ? '浏览器拦截了自动播放，请点击播放。'
            : examinerState === 'error'
              ? '考官音频加载失败。'
              : playbackUrl
                ? '考官音频待播放。'
                : '本题没有考官音频。';

  const cueCard = cueCardOf(paper);
  const section = clock?.section ?? null;
  const notesSaveHint =
    notesSaveState === 'saving'
      ? '正在保存笔记…'
      : notesSaveState === 'saved'
        ? '笔记已保存'
        : notesSaveState === 'error'
          ? '笔记暂未保存，将自动重试'
          : notesSaveState === 'pending'
            ? '笔记将在 2 秒内自动保存'
            : null;

  const renderCueCard = () =>
    cueCard ? (
      <Card padding={4}>
        <Stack gap={2}>
          <Text type="large" weight="medium">
            {cueCard.topic}
          </Text>
          {cueCard.prompts.length > 0 ? (
            <ul
              style={{
                margin: 0,
                paddingLeft: 20,
                color: 'var(--color-text-secondary)',
              }}
            >
              {cueCard.prompts.map((prompt) => (
                <li key={prompt}>{prompt}</li>
              ))}
            </ul>
          ) : null}
        </Stack>
      </Card>
    ) : null;

  const renderRecorderStatus = () => {
    if (recorder.recording) return '正在录音…';
    if (recorder.starting) return '正在启动麦克风…';
    if (recordQuestionId && recordedFor === recordQuestionId) return '本题录音已保存。';
    if (examinerState === 'playing' || examinerState === 'loading') {
      return '考官音频结束后自动开始录音。';
    }
    return '等待开始录音。';
  };

  return (
    <Stack
      gap={0}
      style={{
        minHeight: '100vh',
        background: 'var(--color-background-body)',
        color: 'var(--color-text-primary)',
      }}
    >
      <Stack
        direction="horizontal"
        gap={3}
        hAlign="between"
        vAlign="center"
        wrap="wrap"
        padding={3}
        style={{
          background: 'var(--color-background-surface)',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <Stack direction="horizontal" gap={3} vAlign="center" wrap="wrap">
          <Text type="label">{topLabel}</Text>
          {remain != null ? (
            <Text type="body" hasTabularNumbers>
              {formatRemain(remain)}
            </Text>
          ) : null}
        </Stack>
        <Text type="supporting" role="status">
          {topStatus}
        </Text>
      </Stack>

      <Stack
        gap={4}
        padding={4}
        style={{ width: '100%', maxWidth: 880, margin: '0 auto', boxSizing: 'border-box' }}
      >
        {loadError ? (
          <Card padding={4}>
            <Stack gap={3}>
              <Heading level={3}>无法进入口语考试</Heading>
              <Text type="body">{loadError}</Text>
              <Stack direction="horizontal" gap={3} wrap="wrap">
                {loadErrorLrw ? (
                  <Link to={`/ielts/exam/${attemptId}`} className="shell-link">
                    继续笔试
                  </Link>
                ) : null}
                <Link to="/ielts/records" className="shell-link">
                  返回考试记录
                </Link>
              </Stack>
            </Stack>
          </Card>
        ) : null}

        {!loadError && takenOver ? (
          <Card padding={4}>
            <Stack gap={3}>
              <Heading level={2}>考试已在另一窗口继续</Heading>
              <Text type="body">本窗口已停止录音并释放麦克风。请回到另一个窗口继续考试。</Text>
              <Link to="/ielts/records" className="shell-link">
                返回考试记录
              </Link>
            </Stack>
          </Card>
        ) : null}

        {!loadError && !takenOver && mode === 'terminal' ? (
          <Card padding={4}>
            <Stack gap={3}>
              <Heading level={2}>
                {clock?.status === 'cancelled' ? '场次已取消' : '口语考试已结束'}
              </Heading>
              <Text type="body">{terminalMessage ?? '本场考试已结束。'}</Text>
              <Link to="/ielts/records" className="shell-link">
                返回考试记录
              </Link>
            </Stack>
          </Card>
        ) : null}

        {!loadError && !takenOver && mode === 'loading' ? (
          <Text type="body">正在进入口语考场…</Text>
        ) : null}

        {!loadError && !takenOver && mode === 'setup' ? (
          <Stack gap={4}>
            <Heading level={1}>口语考试入场准备</Heading>
            <Text type="body">
              本场口语会全程录音。请先阅读录音条款、确认关联场次，并完成麦克风试录。
            </Text>

            <Card padding={4}>
              <Stack gap={3}>
                <Heading level={3}>录音同意</Heading>
                <Text type="body">{consent.text || '正在获取录音条款…'}</Text>
                {consent.retentionDays > 0 ? (
                  <Text type="supporting">
                    录音默认保留 {consent.retentionDays} 天，仅用于判分、教师复盘和考后回放。
                  </Text>
                ) : null}
                <CheckboxInput
                  label="我已阅读并同意上述录音条款"
                  value={consentAccepted}
                  onChange={setConsentAccepted}
                />
              </Stack>
            </Card>

            <Card padding={4}>
              <Stack gap={3}>
                <Heading level={3}>关联笔试场次</Heading>
                <Text type="supporting">
                  关联后口语成绩可并入同一套题。选择“不计入总分”时，本场口语单独成记录。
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
                {candidates != null &&
                setupRouteRecord &&
                !candidates.some((row) => row.attemptId === setupRouteRecord.attemptId) ? (
                  <Text type="supporting">
                    本场笔试不能关联（未交卷、已作废或超过 7 天）。你仍可选择“不计入总分”单独考试。
                  </Text>
                ) : null}
              </Stack>
            </Card>

            <Card padding={4}>
              <Stack gap={3}>
                <Heading level={3}>麦克风检查</Heading>
                {!recorder.supported ? (
                  <Text type="body" style={{ color: 'var(--color-error)' }}>
                    当前浏览器不支持录音，请使用 Chrome 或 Edge。
                  </Text>
                ) : (
                  <Text type="supporting">试录 3 秒并回放。试录音不会进入正式考试录音。</Text>
                )}
                <Stack direction="horizontal" gap={2} wrap="wrap" vAlign="center">
                  <Button
                    label={testState === 'ready' ? '重新试录' : '试录 3 秒'}
                    variant="secondary"
                    isDisabled={!recorder.supported || testState === 'recording'}
                    isLoading={testState === 'recording'}
                    onClick={() => void runTestRecording()}
                  />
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
                {recorder.error ? (
                  <Stack gap={2}>
                    <Text type="body" style={{ color: 'var(--color-error)' }}>
                      {recorder.error}
                    </Text>
                    <Button
                      label="知道了"
                      variant="secondary"
                      size="sm"
                      onClick={clearRecorderError}
                    />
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
              <Button
                label="开始口语考试"
                variant="primary"
                size="lg"
                isDisabled={!setupReady}
                isLoading={starting}
                onClick={() => void startExam()}
              />
              <Button
                label="重新加载"
                variant="secondary"
                isDisabled={starting || !setupRouteRecord}
                onClick={() => {
                  if (setupRouteRecord) void loadSetupData(setupRouteRecord);
                }}
              />
            </Stack>
          </Stack>
        ) : null}

        {!loadError && !takenOver && mode === 'pending' ? (
          <Stack gap={4}>
            <Heading level={1}>口语考试待开始</Heading>
            <Text type="body">
              考官音频开始播放后自动计时。请确认已佩戴耳机，并保持麦克风开启。
            </Text>
            <Text type="body">{examinerHint}</Text>
            {examinerState === 'blocked' || (playbackUrl && examinerState === 'none') ? (
              <Button label="播放考官音频" variant="primary" onClick={playExaminer} />
            ) : null}
            {examinerState === 'error' ? (
              <Button label="重新加载音频" variant="secondary" onClick={reloadExaminer} />
            ) : null}
            {!playbackUrl ? (
              <Button label="开始口语考试" variant="primary" onClick={sendAck} />
            ) : null}
            {notice ? (
              <Text type="supporting" role="status">
                {notice}
              </Text>
            ) : null}
          </Stack>
        ) : null}

        {!loadError && !takenOver && mode === 'live' ? (
          <Stack gap={4}>
            {section === 'part2_prep' ? (
              <Stack gap={4}>
                <Heading level={2}>Part 2 · 准备时间</Heading>
                <Text type="body">你有 60 秒准备时间。准备结束后自动进入陈述；此阶段不录音。</Text>
                {renderCueCard()}
                <TextArea
                  label="准备笔记（自动保存）"
                  value={notes}
                  onChange={handleNotesChange}
                  onBlur={flushNotesNow}
                  rows={6}
                  placeholder="可以在这里记录关键词…"
                />
                {notesSaveHint ? (
                  <Text type="supporting" role="status">
                    {notesSaveHint}
                  </Text>
                ) : null}
                <Text type="body" hasTabularNumbers>
                  准备剩余：{remain != null ? formatRemain(remain) : '同步中'}
                </Text>
                {waitingForAdvance ? (
                  <Text type="body">准备时间到，等待服务端进入陈述…</Text>
                ) : null}
              </Stack>
            ) : section === 'part2_speak' ? (
              <Stack gap={4}>
                <Heading level={2}>Part 2 · 陈述</Heading>
                <Text type="body">请在 2 分钟内完成陈述。录音自动开始，满 60 秒后可提前结束。</Text>
                {renderCueCard()}
                {notes.trim() ? (
                  <Card padding={3}>
                    <Stack gap={1}>
                      <Text type="label" color="secondary">
                        你的准备笔记
                      </Text>
                      <Text type="body" style={{ whiteSpace: 'pre-line' }}>
                        {notes}
                      </Text>
                    </Stack>
                  </Card>
                ) : null}
                <Text type="body" hasTabularNumbers>
                  陈述剩余：{remain != null ? formatRemain(remain) : '同步中'}
                </Text>
                <Text type="body" role="status">
                  {renderRecorderStatus()}
                </Text>
                {recorder.error ? (
                  <Stack gap={2}>
                    <Text type="body" style={{ color: 'var(--color-error)' }}>
                      {recorder.error}
                    </Text>
                    <Button
                      label="知道了"
                      variant="secondary"
                      size="sm"
                      onClick={clearRecorderError}
                    />
                  </Stack>
                ) : null}
                <Stack direction="horizontal" gap={2} wrap="wrap">
                  {!recorder.recording && !waitingForAdvance ? (
                    <Button
                      label={recorder.starting ? '正在启动麦克风…' : '开始录音'}
                      variant="secondary"
                      isDisabled={recorder.starting || !recordingCheckReady}
                      onClick={manualStartRecording}
                    />
                  ) : null}
                  {earlyStopAvailable ? (
                    <Button
                      label="提前结束"
                      variant="secondary"
                      isDisabled={busy}
                      onClick={() => setEarlyStopOpen(true)}
                    />
                  ) : (
                    <Text type="supporting">长谈满 60 秒后可提前结束。</Text>
                  )}
                </Stack>
                {waitingForAdvance ? <Text type="body">等待服务端进入下一阶段…</Text> : null}
              </Stack>
            ) : (
              <Stack gap={4}>
                <Stack gap={1}>
                  <Heading level={2}>{speakingSectionLabel(section)}</Heading>
                  {liveQuestion ? (
                    <Text type="label" color="secondary">
                      第 {liveQuestion.qNo} 题
                    </Text>
                  ) : null}
                  <Text type="body" hasTabularNumbers>
                    本题剩余：{remain != null ? formatRemain(remain) : '同步中'}
                  </Text>
                </Stack>

                <Card padding={4}>
                  <Stack gap={3}>
                    <Text type="body" role="status">
                      {examinerHint}
                    </Text>
                    {examinerState === 'blocked' || (playbackUrl && examinerState === 'none') ? (
                      <Button label="播放考官音频" variant="primary" onClick={playExaminer} />
                    ) : null}
                    {examinerState === 'error' ? (
                      <Button label="重新加载音频" variant="secondary" onClick={reloadExaminer} />
                    ) : null}
                  </Stack>
                </Card>

                <Card padding={4}>
                  <Stack gap={3}>
                    <Text type="body" role="status">
                      {renderRecorderStatus()}
                    </Text>
                    {recorder.error ? (
                      <Stack gap={2}>
                        <Text type="body" style={{ color: 'var(--color-error)' }}>
                          {recorder.error}
                        </Text>
                        <Button
                          label="知道了"
                          variant="secondary"
                          size="sm"
                          onClick={clearRecorderError}
                        />
                      </Stack>
                    ) : null}
                    <Stack direction="horizontal" gap={2} wrap="wrap">
                      {!recorder.recording && !waitingForAdvance ? (
                        <Button
                          label={recorder.starting ? '正在启动麦克风…' : '开始录音'}
                          variant="secondary"
                          isDisabled={recorder.starting || !recordingCheckReady}
                          onClick={manualStartRecording}
                        />
                      ) : null}
                      <Button
                        label={
                          advanceAvailable
                            ? '结束本题'
                            : `结束本题（${Math.ceil((PART_ADVANCE_MIN_MS - (elapsed ?? 0)) / 1000)} 秒后）`
                        }
                        variant="primary"
                        isDisabled={busy || waitingForAdvance || !advanceAvailable || !liveQuestion}
                        isLoading={busy}
                        onClick={() => void finishQuestion()}
                      />
                      {undoAvailable ? (
                        <Button
                          label="撤回上一题"
                          variant="secondary"
                          isDisabled={busy}
                          onClick={() => void runUndo()}
                        />
                      ) : null}
                    </Stack>
                    {waitingForAdvance ? (
                      <Text type="body">本题时间到，等待服务端进入下一题…</Text>
                    ) : null}
                  </Stack>
                </Card>

                <Text type="supporting">
                  录音先保存在本机 IndexedDB，再在后台逐段上传；上传成功后才删除本地副本。
                </Text>
                {uploadQueue.error ? (
                  <Stack gap={2}>
                    <Text type="body" style={{ color: 'var(--color-error)' }}>
                      {uploadQueue.error}
                    </Text>
                    <Button
                      label="重试上传"
                      variant="secondary"
                      size="sm"
                      onClick={uploadQueue.retry}
                    />
                  </Stack>
                ) : null}
              </Stack>
            )}

            {notice ? (
              <Text type="supporting" role="status">
                {notice}
              </Text>
            ) : null}
          </Stack>
        ) : null}

        {!loadError && !takenOver && mode === 'closing' ? (
          <Stack gap={4}>
            <Heading level={1}>录音上传</Heading>
            {clock?.sealed ? (
              <Text type="body">本场已封存，正在打开考试报告…</Text>
            ) : (
              <Stack gap={3}>
                <Text type="body">
                  考试已结束。请保持页面打开，所有录音上传成功后服务端会自动封存并打开报告。
                </Text>
                {remain != null ? (
                  <Text type="body" hasTabularNumbers>
                    上传剩余：{formatRemain(remain)}
                  </Text>
                ) : null}
                <Text type="body" role="status">
                  {uploadQueue.pendingCount > 0 || uploadQueue.uploading
                    ? `录音保存中（${uploadQueue.pendingCount} 段）…`
                    : '录音已保存，正在等待服务端封存…'}
                </Text>
                {uploadQueue.error ? (
                  <Stack gap={2}>
                    <Text type="body" style={{ color: 'var(--color-error)' }}>
                      {uploadQueue.error}
                    </Text>
                    <Button label="重试上传" variant="secondary" onClick={uploadQueue.retry} />
                  </Stack>
                ) : null}
              </Stack>
            )}
            <Link to="/ielts/records" className="shell-link">
              返回考试记录
            </Link>
          </Stack>
        ) : null}
      </Stack>

      <Dialog isOpen={leaveOpen} onOpenChange={(open) => (open ? setLeaveOpen(true) : stay())}>
        <DialogHeader
          title="离开口语考场？"
          subtitle={LEAVE_MESSAGE}
          onOpenChange={(open) => (open ? setLeaveOpen(true) : stay())}
        />
        <Stack direction="horizontal" gap={2} padding={2} hAlign="end" wrap="wrap">
          <Button label="留在本页" variant="primary" onClick={stay} />
          <Button label="离开" variant="secondary" onClick={confirmLeave} />
        </Stack>
      </Dialog>

      <Dialog isOpen={earlyStopOpen} onOpenChange={setEarlyStopOpen}>
        <DialogHeader
          title="提前结束 Part 2 长谈？"
          subtitle="结束后将进入追问或 Part 3，本题不能再补录。"
          onOpenChange={setEarlyStopOpen}
        />
        <Stack direction="horizontal" gap={2} padding={2} hAlign="end" wrap="wrap">
          <Button label="继续陈述" variant="primary" onClick={() => setEarlyStopOpen(false)} />
          <Button
            label="确认提前结束"
            variant="destructive"
            isDisabled={busy}
            isLoading={busy}
            onClick={() => void runEarlyStop()}
          />
        </Stack>
      </Dialog>

      <Dialog isOpen={advanceNoRecordingOpen} onOpenChange={setAdvanceNoRecordingOpen}>
        <DialogHeader
          title="本题还没有本地录音"
          subtitle="如果已上传过录音，可以继续；否则请先录音。确认结束本题？"
          onOpenChange={setAdvanceNoRecordingOpen}
        />
        <Stack direction="horizontal" gap={2} padding={2} hAlign="end" wrap="wrap">
          <Button
            label="返回录音"
            variant="primary"
            onClick={() => setAdvanceNoRecordingOpen(false)}
          />
          <Button
            label="确认结束本题"
            variant="secondary"
            onClick={() => {
              setAdvanceNoRecordingOpen(false);
              void finishQuestion(true);
            }}
          />
        </Stack>
      </Dialog>
    </Stack>
  );
}
