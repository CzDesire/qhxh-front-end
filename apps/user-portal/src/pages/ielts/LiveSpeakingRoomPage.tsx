import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useBeforeUnload, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BusinessError, UnauthorizedError } from '@qhxh/api';
import {
  deleteAudioBlob,
  formatRemain,
  getAudioBlob,
  putAudioBlob,
  type ExamSpeakingPaper,
} from '@qhxh/ielts-exam';
import { Button, Card, CheckboxInput, Dialog, DialogHeader, Heading, Stack, Text } from '@qhxh/ui';
import {
  endSpeakingSession,
  fetchSpeakingSession,
  fetchSpeakingSessionStatus,
  fetchSpeakingTicket,
  speakingLiveErrorMessage,
  uploadSpeakingRecording,
  type SpeakingSessionDetail,
  type SpeakingSessionStatus,
} from '../../features/ielts/speaking-live/api';
import {
  fetchExamClock,
  fetchExamPaper,
  fetchSpeakingConsent,
  type SpeakingConsent,
} from '../../features/ielts/exam/api';
import { PcmPlayer } from '../../features/ielts/speaking-live/audio/player';
import { startMicCapture, type MicCapture } from '../../features/ielts/speaking-live/audio/capture';
import {
  startRecording,
  type SpeakingRecordingResult,
  type StreamRecorder,
} from '../../features/ielts/speaking-live/audio/recorder';
import { DeviceCheck } from '../../features/ielts/speaking-live/components/DeviceCheck';
import { ExaminerStage } from '../../features/ielts/speaking-live/components/ExaminerStage';
import { MicMeter } from '../../features/ielts/speaking-live/components/MicMeter';
import { PartProgress } from '../../features/ielts/speaking-live/components/PartProgress';
import { useSpeakingLiveSession } from '../../features/ielts/speaking-live/useSpeakingLiveSession';
import type { LiveServerEvent, SpeakingLiveConfig } from '../../features/ielts/speaking-live/types';

type Phase =
  'loading' | 'device' | 'consent' | 'connecting' | 'live' | 'ending' | 'uploading' | 'error';
type ErrorKind = 'load' | 'connect' | 'mic' | 'fatal';

interface RoomData {
  paper: ExamSpeakingPaper & { live?: SpeakingLiveConfig };
  sessionId: string;
  status: string;
  sessionStatus: string | null;
  section: string | null;
  reportReady: boolean;
  failureReason: string | null;
}

const LIVE_RECORDING_KEY = 'live';
const REPORT_BASE = '/ielts/speaking/report/';
const POLL_INTERVAL_MS = 2_000;
const POLL_TIMEOUT_MS = 90_000;

function reportPath(attemptId: string): string {
  return `${REPORT_BASE}${attemptId}`;
}

function notesKey(attemptId: string): string {
  return `qhxh:speaking-live:notes:${attemptId}`;
}

function readNotes(attemptId: string): string {
  if (!attemptId) return '';
  try {
    return localStorage.getItem(notesKey(attemptId)) ?? '';
  } catch {
    return '';
  }
}

function partOfSection(section: string | null | undefined): number {
  if (section === 'part2_prep' || section === 'part2_speak' || section === 'part2_followup') {
    return 2;
  }
  if (section === 'part3') return 3;
  return 1;
}

function liveConfigOf(
  paper: ExamSpeakingPaper & { live?: SpeakingLiveConfig },
): SpeakingLiveConfig {
  if (paper.live) return paper.live;
  const parts = (paper.parts ?? []).map((part) => {
    if (part.part === 2) {
      return {
        part: 2,
        prepSeconds: part.prepSeconds ?? paper.speaking?.prepSeconds ?? 60,
        speakSeconds: part.speakMaxSeconds ?? paper.speaking?.speakMaxSeconds ?? 120,
      };
    }
    const questionCount = part.groups.reduce((sum, group) => sum + group.questions.length, 0);
    return {
      part: part.part,
      questionCount,
      totalSeconds: part.part === 1 ? 300 : 300,
    };
  });
  return {
    provider: 'qwen',
    voice: '',
    maxSessionSeconds: 900,
    disclosure: 'AI 考官 · 合成语音',
    parts,
  };
}

function roomFromDetail(detail: SpeakingSessionDetail): RoomData {
  return {
    paper: detail.paper,
    sessionId: detail.sessionId ?? '',
    status: detail.status,
    sessionStatus: detail.sessionStatus,
    section: detail.section,
    reportReady: detail.reportReady,
    failureReason: detail.failureReason,
  };
}

/**
 * `GET /sessions/{id}` is the primary room read. Older backends (or a deleted
 * detail row) still have the paper endpoint + status polling, so fall back to
 * those rather than trapping the candidate on a blank page.
 */
async function loadRoom(attemptId: string): Promise<RoomData> {
  try {
    return roomFromDetail(await fetchSpeakingSession(attemptId));
  } catch (error) {
    if (error instanceof UnauthorizedError) throw error;
    if (error instanceof BusinessError && (error.code === 401 || error.code === 403)) throw error;

    const [paper, status] = await Promise.all([
      fetchExamPaper<ExamSpeakingPaper & { live?: SpeakingLiveConfig }>(attemptId),
      fetchSpeakingSessionStatus(attemptId).catch(() => null),
    ]);
    return {
      paper,
      sessionId: status?.sessionId ?? '',
      status: status?.attemptStatus ?? paper.clock.status,
      sessionStatus: status?.sessionStatus ?? null,
      section: paper.clock.section ?? paper.speaking.section ?? null,
      reportReady: status?.reportReady ?? false,
      failureReason: status?.failureReason ?? null,
    };
  }
}

function micErrorMessage(error: unknown): string {
  const name = (error as { name?: string } | null)?.name;
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return '无法使用麦克风。请在地址栏允许麦克风权限后重试。';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return '未检测到麦克风，请连接麦克风后重试。';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return '麦克风被其他程序占用，请关闭占用程序后重试。';
  }
  if (error instanceof Error && error.message) return error.message;
  return '麦克风启动失败，请重试。';
}

function liveErrorText(error: { code: string; message: string } | null): string {
  if (!error) return '实时连接异常，请重试。';
  const code = Number(error.code);
  if (Number.isFinite(code)) {
    return speakingLiveErrorMessage(new BusinessError(code, error.message));
  }
  return error.message || '实时连接异常，请重试。';
}

function levelFromPcm(pcm: ArrayBuffer): number {
  const sampleCount = Math.floor(pcm.byteLength / 2);
  if (sampleCount <= 0) return 0;
  const view = new DataView(pcm);
  const step = Math.max(1, Math.floor(sampleCount / 160));
  let sum = 0;
  let count = 0;
  for (let index = 0; index < sampleCount; index += step) {
    const sample = view.getInt16(index * 2, true) / 32768;
    sum += sample * sample;
    count += 1;
  }
  if (count === 0) return 0;
  return Math.min(1, Math.sqrt(sum / count) * 6);
}

function connectionLabel(phase: Phase, state: string): string {
  if (phase === 'uploading') return '录音上传 / 评分中';
  if (phase === 'ending') return '正在收尾';
  if (phase === 'connecting') return '连接中…';
  if (phase === 'live') {
    if (state === 'ready') return '麦克风准备中…';
    if (state === 'live') return '已连接';
    return '连接中…';
  }
  return '未连接';
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export default function LiveSpeakingRoomPage() {
  const { attemptId = '' } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();
  const roomQuery = useQuery({
    queryKey: ['speaking-live-room', attemptId],
    queryFn: () => loadRoom(attemptId),
    enabled: attemptId.length > 0,
    retry: 0,
  });
  const room = roomQuery.data;

  const [phase, setPhase] = useState<Phase>('loading');
  const [errorKind, setErrorKind] = useState<ErrorKind>('load');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [consent, setConsent] = useState<SpeakingConsent | null>(null);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [consentAgreed, setConsentAgreed] = useState(false);
  const [micReady, setMicReady] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [confirmMode, setConfirmMode] = useState<'end' | 'exit' | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [questionIndex, setQuestionIndex] = useState<number | null>(null);
  const [questionTotal, setQuestionTotal] = useState<number | null>(null);
  const [notes, setNotes] = useState(() => readNotes(attemptId));

  const mountedRef = useRef(true);
  const playerRef = useRef<PcmPlayer | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const captureRef = useRef<MicCapture | null>(null);
  const recorderRef = useRef<StreamRecorder | null>(null);
  const startingCaptureRef = useRef(false);
  const finishingRef = useRef(false);
  const uploadedRef = useRef(false);
  const uploadPendingRef = useRef<SpeakingRecordingResult | null>(null);
  const lastLevelAtRef = useRef(0);
  const roomRef = useRef<RoomData | undefined>(room);
  roomRef.current = room;
  const sendPcmRef = useRef<(pcm: ArrayBuffer) => void>(() => {});
  const finishRef = useRef<() => void>(() => {});

  const onLiveEvent = useCallback((event: LiveServerEvent) => {
    if (event.type === 'warning') {
      setWarning(event.message);
    } else if (event.type === 'state') {
      setQuestionIndex(event.index);
      setQuestionTotal(event.total);
      setWarning(null);
    } else if (event.type === 'ready') {
      setWarning(null);
      setQuestionIndex(null);
      setQuestionTotal(null);
    }
  }, []);

  const onLiveEnded = useCallback(
    (_reason: string, reportReady: boolean) => {
      if (reportReady) {
        navigate(reportPath(attemptId), { replace: true });
        return;
      }
      if (finishingRef.current) return;
      void finishRef.current?.();
    },
    [attemptId, navigate],
  );

  const live = useSpeakingLiveSession(attemptId, {
    sessionId: room?.sessionId,
    player: () => playerRef.current,
    onEvent: onLiveEvent,
    onEnded: onLiveEnded,
  });
  sendPcmRef.current = live.sendPcm;
  const startLive = live.start;
  const endLive = live.end;

  const liveConfig = useMemo(() => (room ? liveConfigOf(room.paper) : null), [room]);
  const currentPart = live.part || partOfSection(live.section ?? room?.section);
  const mainSection = live.section ?? room?.section ?? null;
  const remainMs = live.deadline != null ? Math.max(0, live.remainMs - clockOffsetMs) : null;

  const ensureAudio = useCallback((): PcmPlayer => {
    if (playerRef.current) {
      const current = audioContextRef.current;
      if (current && current.state === 'suspended') {
        void current.resume().catch(() => undefined);
      }
      return playerRef.current;
    }
    if (typeof window === 'undefined') {
      throw new Error('当前环境无法播放考官语音。');
    }
    const legacy = (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
    const Ctor = window.AudioContext ?? legacy;
    if (!Ctor) throw new Error('当前浏览器不支持音频播放，请使用 Chrome 或 Edge。');
    const context = new Ctor();
    audioContextRef.current = context;
    // Created inside the consent click so iOS Safari can unlock playback.
    void context.resume().catch(() => undefined);
    const player = new PcmPlayer(context);
    playerRef.current = player;
    return player;
  }, []);

  const connect = useCallback(async () => {
    if (!attemptId) return;
    setErrorText(null);
    setErrorKind('connect');
    setPhase('connecting');
    try {
      ensureAudio();
    } catch (caught) {
      setErrorText(speakingLiveErrorMessage(caught));
      setErrorKind('fatal');
      setPhase('error');
      return;
    }
    try {
      const ticket = await fetchSpeakingTicket(attemptId);
      if (!mountedRef.current) return;
      startLive(ticket.ticket, ticket.wsUrl, roomRef.current?.sessionId);
    } catch (caught) {
      if (!mountedRef.current) return;
      setErrorText(speakingLiveErrorMessage(caught));
      setErrorKind('connect');
      setPhase('error');
    }
  }, [attemptId, ensureAudio, startLive]);

  const updateLevel = useCallback((pcm: ArrayBuffer) => {
    const now = Date.now();
    if (now - lastLevelAtRef.current < 90) return;
    lastLevelAtRef.current = now;
    setMicLevel(levelFromPcm(pcm));
  }, []);

  const beginCapture = useCallback(async () => {
    if (captureRef.current || startingCaptureRef.current || finishingRef.current) return;
    startingCaptureRef.current = true;
    setMicError(null);
    setMicReady(false);
    let capture: MicCapture | null = null;
    try {
      // Reuse the AudioContext created inside the consent click so iOS Safari
      // treats capture as gesture-initiated as well.
      capture = await startMicCapture((pcm) => {
        sendPcmRef.current(pcm);
        updateLevel(pcm);
      }, audioContextRef.current ?? undefined);
      if (!mountedRef.current || finishingRef.current) {
        await capture.stop();
        return;
      }
      captureRef.current = capture;
      recorderRef.current = startRecording(capture.stream);
      setMicReady(true);
      setMicLevel(0);
    } catch (caught) {
      if (capture) {
        try {
          await capture.stop();
        } catch {
          // Already released.
        }
      }
      captureRef.current = null;
      recorderRef.current = null;
      if (!mountedRef.current || finishingRef.current) return;
      const message = micErrorMessage(caught);
      setMicError(message);
      setErrorText(message);
      setErrorKind('mic');
      setPhase('error');
    } finally {
      startingCaptureRef.current = false;
    }
  }, [updateLevel]);

  const pollStatus = useCallback(async () => {
    const startedAt = Date.now();
    for (;;) {
      if (!mountedRef.current) return;
      try {
        const status: SpeakingSessionStatus = await fetchSpeakingSessionStatus(attemptId);
        if (!mountedRef.current) return;
        if (status.reportReady || status.attemptStatus === 'scored') {
          navigate(reportPath(attemptId), { replace: true });
          return;
        }
        if (
          status.attemptStatus === 'score_failed' ||
          status.attemptStatus === 'voided' ||
          status.attemptStatus === 'cancelled'
        ) {
          navigate(reportPath(attemptId), { replace: true });
          return;
        }
      } catch (caught) {
        if (!mountedRef.current) return;
        setUploadError(speakingLiveErrorMessage(caught));
        setUploadNote('录音已提交，等待评分状态。');
        return;
      }
      if (Date.now() - startedAt >= POLL_TIMEOUT_MS) {
        setUploadNote('评分已排队，稍后刷新报告。');
        return;
      }
      await delay(POLL_INTERVAL_MS);
    }
  }, [attemptId, navigate]);

  const performUpload = useCallback(
    async (recording: SpeakingRecordingResult) => {
      setPhase('uploading');
      setUploadError(null);
      setUploadNote(null);
      try {
        if (!uploadedRef.current) {
          try {
            await endSpeakingSession(attemptId, roomRef.current?.sessionId ?? '');
          } catch (caught) {
            // 40912 means the room already moved to upload_wait; retry the
            // upload. Anything else is surfaced and can be retried by the user.
            if (!(caught instanceof BusinessError && caught.code === 40912)) throw caught;
          }
          if (!mountedRef.current) return;
          await uploadSpeakingRecording(attemptId, recording.blob, recording.durationMs);
          uploadedRef.current = true;
          uploadPendingRef.current = null;
          try {
            await deleteAudioBlob(attemptId, LIVE_RECORDING_KEY);
          } catch {
            // The upload succeeded; a stale local copy is harmless.
          }
        }
        await pollStatus();
      } catch (caught) {
        if (!mountedRef.current) return;
        setUploadError(speakingLiveErrorMessage(caught));
        setUploadNote('录音已保存在本机，可点击重试上传。');
      }
    },
    [attemptId, pollStatus],
  );

  const finishSession = useCallback(async () => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    setPhase('ending');
    setErrorText(null);
    setUploadError(null);
    setUploadNote(null);
    endLive();

    const sessionId = roomRef.current?.sessionId ?? '';
    try {
      await endSpeakingSession(attemptId, sessionId);
    } catch (caught) {
      if (!(caught instanceof BusinessError && caught.code === 40912)) {
        setUploadNote('结束请求未确认，正在保存录音…');
      }
    }

    const recorder = recorderRef.current;
    recorderRef.current = null;
    let recording: SpeakingRecordingResult | null = null;
    try {
      recording = (await recorder?.stop()) ?? null;
    } catch {
      recording = null;
    }
    const capture = captureRef.current;
    captureRef.current = null;
    if (capture) {
      try {
        await capture.stop();
      } catch {
        // Already released.
      }
    }
    setMicReady(false);
    setMicLevel(0);

    if (!recording || recording.blob.size === 0) {
      setPhase('uploading');
      setUploadError('没有录到有效声音，本场无法生成评分。');
      setUploadNote('请检查麦克风权限；如需重考，请返回口语首页重新开始。');
      return;
    }

    uploadPendingRef.current = recording;
    try {
      await putAudioBlob({
        attemptId,
        questionId: LIVE_RECORDING_KEY,
        blob: recording.blob,
        durationMs: recording.durationMs,
        createdAt: Date.now(),
      });
    } catch {
      // Upload still proceeds from memory if IndexedDB is unavailable.
    }
    await performUpload(recording);
  }, [attemptId, endLive, performUpload]);

  const retryUpload = useCallback(async () => {
    setUploadError(null);
    if (uploadedRef.current) {
      setPhase('uploading');
      await pollStatus();
      return;
    }
    let recording = uploadPendingRef.current;
    if (!recording) {
      try {
        const row = await getAudioBlob(attemptId, LIVE_RECORDING_KEY);
        if (row) {
          recording = { blob: row.blob, durationMs: row.durationMs, mimeType: row.blob.type };
        }
      } catch {
        recording = null;
      }
    }
    if (!recording) {
      setUploadError('本机没有找到待上传录音，请刷新页面或查看报告状态。');
      return;
    }
    uploadPendingRef.current = recording;
    await performUpload(recording);
  }, [attemptId, performUpload, pollStatus]);

  const resumePendingUpload = useCallback(async () => {
    setPhase('uploading');
    setUploadError(null);
    setUploadNote('检测到本场已结束，正在恢复录音上传…');
    let recording: SpeakingRecordingResult | null = null;
    try {
      const row = await getAudioBlob(attemptId, LIVE_RECORDING_KEY);
      if (row) {
        recording = { blob: row.blob, durationMs: row.durationMs, mimeType: row.blob.type };
      }
    } catch {
      recording = null;
    }
    if (!recording) {
      setUploadError('本机没有找到待上传录音，可能已在其他窗口上传。');
      setUploadNote('正在检查评分状态…');
      await pollStatus();
      return;
    }
    uploadPendingRef.current = recording;
    await performUpload(recording);
  }, [attemptId, performUpload, pollStatus]);

  const retryMic = useCallback(() => {
    setErrorText(null);
    setErrorKind('mic');
    setPhase('live');
    void beginCapture();
  }, [beginCapture]);

  const retryConnection = useCallback(() => {
    void connect();
  }, [connect]);

  const refetchRoom = roomQuery.refetch;
  const retryLoad = useCallback(() => {
    setErrorText(null);
    setPhase('loading');
    void refetchRoom();
  }, [refetchRoom]);

  // Initial room state. A refresh after `end` restores the pending recording
  // from IndexedDB and resumes upload instead of showing a blank room.
  useEffect(() => {
    if (!room || phase !== 'loading') return;
    if (room.reportReady || room.status === 'scored') {
      navigate(reportPath(attemptId), { replace: true });
      return;
    }
    if (room.status === 'in_progress') {
      if (
        room.sessionStatus === 'ended' ||
        room.sessionStatus === 'ending' ||
        room.section === 'upload_wait'
      ) {
        void resumePendingUpload();
      } else {
        setPhase('device');
      }
      return;
    }
    if (room.status === 'scoring' || room.status === 'submitted') {
      setPhase('uploading');
      setUploadNote('本场录音已提交，正在评分，请稍候…');
      void pollStatus();
      return;
    }
    setErrorKind('load');
    setErrorText(
      room.failureReason
        ? `本场已结束：${room.failureReason}。请到报告页查看结果。`
        : '本场口语考试已结束，请到报告页查看结果。',
    );
    setPhase('error');
  }, [attemptId, navigate, phase, pollStatus, resumePendingUpload, room]);

  useEffect(() => {
    if (!roomQuery.error) return;
    setErrorKind('load');
    setErrorText(speakingLiveErrorMessage(roomQuery.error));
    setPhase('error');
  }, [roomQuery.error]);

  useEffect(() => {
    if (phase !== 'consent') return;
    let cancelled = false;
    setConsent(null);
    setConsentError(null);
    fetchSpeakingConsent()
      .then((value) => {
        if (!cancelled) setConsent(value);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setConsentError(speakingLiveErrorMessage(caught));
      });
    return () => {
      cancelled = true;
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'connecting') return;
    if (live.state === 'ready' || live.state === 'live') {
      setPhase('live');
      void beginCapture();
      return;
    }
    if (live.state === 'error') {
      setErrorKind('connect');
      setErrorText(liveErrorText(live.error));
      setPhase('error');
    }
  }, [beginCapture, live.error, live.state, phase]);

  useEffect(() => {
    if (phase !== 'live' || live.state !== 'error') return;
    setErrorKind('connect');
    setErrorText(liveErrorText(live.error));
    setPhase('error');
  }, [live.error, live.state, phase]);

  // Server clock calibration every 30s; the local countdown stays smooth in
  // between and the offset is applied to the WS deadline.
  useEffect(() => {
    if (phase !== 'connecting' && phase !== 'live') return;
    let cancelled = false;
    const sync = async () => {
      try {
        const clock = await fetchExamClock(attemptId);
        if (cancelled || !mountedRef.current) return;
        if (typeof clock.serverNow === 'number' && Number.isFinite(clock.serverNow)) {
          setClockOffsetMs(clock.serverNow - Date.now());
        }
      } catch {
        // Keep the local countdown if calibration fails.
      }
    };
    void sync();
    const timer = window.setInterval(() => void sync(), 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [attemptId, phase]);

  useEffect(() => {
    try {
      localStorage.setItem(notesKey(attemptId), notes);
    } catch {
      // Private mode / storage quota: notes stay in memory only.
    }
  }, [attemptId, notes]);

  useEffect(() => {
    finishRef.current = () => {
      void finishSession();
    };
  }, [finishSession]);

  const guardRef = useRef(false);
  guardRef.current =
    phase === 'connecting' || phase === 'live' || phase === 'ending' || phase === 'uploading';
  useBeforeUnload(
    useCallback((event: BeforeUnloadEvent) => {
      if (!guardRef.current) return;
      event.preventDefault();
      event.returnValue = '考试仍在进行，离开将结束本场考试。';
    }, []),
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const recorder = recorderRef.current;
      recorderRef.current = null;
      if (recorder) void recorder.stop().catch(() => undefined);
      const capture = captureRef.current;
      captureRef.current = null;
      if (capture) void capture.stop().catch(() => undefined);
      playerRef.current?.close();
      playerRef.current = null;
      const context = audioContextRef.current;
      audioContextRef.current = null;
      if (context && context.state !== 'closed') void context.close().catch(() => undefined);
    };
  }, []);

  const requestFinish = (mode: 'end' | 'exit') => setConfirmMode(mode);
  const confirmFinish = () => {
    setConfirmMode(null);
    void finishSession();
  };

  const connectionText = connectionLabel(phase, live.state);
  const topPart = currentPart;

  if (!attemptId) {
    return (
      <Card padding={4}>
        <Stack gap={3}>
          <Heading level={2}>无法进入口语考场</Heading>
          <Text type="body">缺少场次编号。</Text>
          <Link to="/ielts/speaking">返回口语首页</Link>
        </Stack>
      </Card>
    );
  }

  if (roomQuery.isLoading || phase === 'loading') {
    return (
      <Stack padding={4} style={{ maxWidth: 720, margin: '0 auto' }}>
        <Card padding={4}>
          <Stack gap={2}>
            <Heading level={2}>正在进入口语考场…</Heading>
            <Text type="body" style={{ color: 'var(--color-text-secondary)' }}>
              正在获取试卷与实时会话信息。
            </Text>
          </Stack>
        </Card>
      </Stack>
    );
  }

  if (phase === 'device') {
    return (
      <Stack padding={4} style={{ maxWidth: 760, margin: '0 auto' }}>
        <Stack gap={4}>
          <Stack gap={1}>
            <Text type="label">雅思口语 · AI 考官</Text>
            <Heading level={1}>口语考试入场准备</Heading>
          </Stack>
          <DeviceCheck
            onReady={() => setPhase('consent')}
            onCancel={() => navigate('/ielts/speaking')}
          />
        </Stack>
      </Stack>
    );
  }

  if (phase === 'consent') {
    return (
      <Stack padding={4} style={{ maxWidth: 760, margin: '0 auto' }}>
        <Stack gap={4}>
          <Stack gap={1}>
            <Text type="label">雅思口语 · AI 考官</Text>
            <Heading level={1}>录音与 AI 处理同意</Heading>
          </Stack>
          <Card padding={4}>
            <Stack gap={3}>
              <Text type="body">
                {consent?.text ||
                  '本场口语由 AI 考官进行，考试过程会录音并用于 AI 评分与人工复核。'}
              </Text>
              <Text type="supporting">
                保留期：
                {consent && consent.retentionDays > 0
                  ? `${consent.retentionDays} 天`
                  : '以平台隐私政策为准'}
                。录音仅用于本场评分与必要的质量复核。
              </Text>
              {consentError ? (
                <Text type="body" style={{ color: 'var(--color-error)' }}>
                  {consentError}
                </Text>
              ) : null}
              <CheckboxInput
                label="我已阅读并同意录音、AI 处理与保留期说明"
                value={consentAgreed}
                onChange={setConsentAgreed}
              />
              <Stack direction="horizontal" gap={3} wrap="wrap">
                <Button
                  label="同意并开始考试"
                  variant="primary"
                  isDisabled={!consentAgreed}
                  onClick={() => void connect()}
                />
                <Button label="返回" variant="secondary" onClick={() => setPhase('device')} />
              </Stack>
            </Stack>
          </Card>
        </Stack>
      </Stack>
    );
  }

  if (phase === 'error') {
    const canRetryMic = errorKind === 'mic' && (live.state === 'live' || live.state === 'ready');
    const blockedRetry = live.error?.code === '4002' || live.error?.code === '4004';
    const canRetryConnection = errorKind === 'connect' && live.state !== 'ended' && !blockedRetry;
    const canFinish = errorKind !== 'load';
    return (
      <Stack padding={4} style={{ maxWidth: 760, margin: '0 auto' }}>
        <Card padding={4}>
          <Stack gap={3}>
            <Heading level={2}>口语考场遇到问题</Heading>
            <Text type="body" role="alert">
              {errorText ?? '连接异常，请重试。'}
            </Text>
            {micError && micError !== errorText ? <Text type="supporting">{micError}</Text> : null}
            <Stack direction="horizontal" gap={3} wrap="wrap">
              {errorKind === 'load' ? (
                <Button label="重新加载" variant="primary" onClick={retryLoad} />
              ) : null}
              {canRetryMic ? (
                <Button label="重试麦克风" variant="primary" onClick={retryMic} />
              ) : null}
              {canRetryConnection ? (
                <Button label="重试连接" variant="primary" onClick={retryConnection} />
              ) : null}
              {canFinish ? (
                <Button label="结束本场" variant="secondary" onClick={() => requestFinish('end')} />
              ) : null}
              <Link to={reportPath(attemptId)} className="shell-link">
                查看报告
              </Link>
              <Link to="/ielts/speaking" className="shell-link">
                返回口语首页
              </Link>
            </Stack>
          </Stack>
        </Card>
        <Dialog
          isOpen={confirmMode != null}
          onOpenChange={(open) => {
            if (!open) setConfirmMode(null);
          }}
        >
          <DialogHeader
            title="结束本场口语考试？"
            subtitle="结束后不能继续作答。已有录音会上传并进入评分。"
            onOpenChange={() => setConfirmMode(null)}
          />
          <Stack direction="horizontal" gap={2} hAlign="end" padding={4}>
            <Button label="继续考试" variant="secondary" onClick={() => setConfirmMode(null)} />
            <Button label="确认结束" variant="primary" onClick={confirmFinish} />
          </Stack>
        </Dialog>
      </Stack>
    );
  }

  const showLiveStage = phase === 'live';
  const showEnding = phase === 'ending';
  const showUploading = phase === 'uploading';

  return (
    <Stack
      gap={0}
      style={{
        minHeight: '100vh',
        background: 'var(--color-background-body)',
        color: 'var(--color-text-primary)',
      }}
    >
      <style>{LIVE_STYLES}</style>

      <header className="speaking-live-top">
        <Stack direction="horizontal" gap={3} vAlign="center" wrap="wrap">
          <span className="speaking-live-brand">AI 考官 · 合成语音</span>
          <span className="speaking-live-part-label">
            {showLiveStage ? `Part ${topPart}` : connectionText}
          </span>
        </Stack>
        <div className="speaking-live-timer" aria-live="polite">
          {remainMs != null ? formatRemain(remainMs) : '--:--'}
        </div>
        <Stack direction="horizontal" gap={3} vAlign="center" wrap="wrap">
          <span className="speaking-live-connection" role="status">
            <span
              className={`speaking-live-dot ${
                live.state === 'live' ? 'is-live' : live.state === 'error' ? 'is-error' : ''
              }`}
              aria-hidden
            />
            {connectionText}
          </span>
          {phase === 'connecting' || phase === 'live' ? (
            <Button
              label="退出"
              variant="secondary"
              size="sm"
              onClick={() => requestFinish('exit')}
            />
          ) : null}
        </Stack>
      </header>

      {showLiveStage && liveConfig ? (
        <div className="speaking-live-progress">
          <PartProgress
            parts={liveConfig.parts}
            currentPart={topPart}
            section={mainSection}
            index={questionIndex}
            total={questionTotal}
          />
        </div>
      ) : null}

      <main className="speaking-live-main">
        {warning ? (
          <div className="speaking-live-warning" role="status">
            {warning}
          </div>
        ) : null}

        {phase === 'connecting' ? (
          <Card padding={4}>
            <Stack gap={3}>
              <Heading level={2}>正在连接 AI 考官…</Heading>
              <Text type="body" style={{ color: 'var(--color-text-secondary)' }}>
                请戴上耳机，保持麦克风开启。连接成功后会自动开始 Part 1。
              </Text>
              <Text type="supporting">如果长时间没有开始，请检查网络后退出重试。</Text>
            </Stack>
          </Card>
        ) : null}

        {showLiveStage ? (
          <Stack gap={3}>
            <ExaminerStage
              paper={room?.paper ?? null}
              part={topPart}
              section={mainSection}
              questionId={live.questionId}
              examinerSpeaking={live.examinerSpeaking}
              disclosure={liveConfig?.disclosure}
              notes={notes}
              onNotesChange={setNotes}
            />
            <div className="speaking-live-bottom">
              <MicMeter level={micLevel} active={micReady} />
              <Stack direction="horizontal" gap={3} vAlign="center" wrap="wrap">
                <Text type="supporting">
                  {micReady ? '考试中，请持续作答。' : '正在打开麦克风…'}
                </Text>
                <Button
                  label="结束考试"
                  variant="primary"
                  isDisabled={!micReady}
                  onClick={() => requestFinish('end')}
                />
              </Stack>
            </div>
          </Stack>
        ) : null}

        {showEnding ? (
          <Card padding={4}>
            <Stack gap={2}>
              <Heading level={2}>正在收尾…</Heading>
              <Text type="body" style={{ color: 'var(--color-text-secondary)' }}>
                正在保存本场录音，请保持页面打开。
              </Text>
            </Stack>
          </Card>
        ) : null}

        {showUploading ? (
          <Card padding={4}>
            <Stack gap={3}>
              <Heading level={2}>录音上传 / 评分中</Heading>
              <Text type="body">{uploadError ?? '正在上传录音，请保持页面打开。'}</Text>
              {uploadError ? (
                <Stack direction="horizontal" gap={3} wrap="wrap">
                  <Button label="重试上传" variant="primary" onClick={() => void retryUpload()} />
                  <Link to={reportPath(attemptId)} className="shell-link">
                    查看报告
                  </Link>
                </Stack>
              ) : (
                <Stack direction="horizontal" gap={3} wrap="wrap" vAlign="center">
                  <Text type="supporting" role="status">
                    {uploadNote ?? '评分通常需要 30–60 秒。完成后会自动进入报告页。'}
                  </Text>
                  <Link to={reportPath(attemptId)} className="shell-link">
                    查看报告
                  </Link>
                </Stack>
              )}
            </Stack>
          </Card>
        ) : null}
      </main>

      <Dialog
        isOpen={confirmMode != null}
        onOpenChange={(open) => {
          if (!open) setConfirmMode(null);
        }}
      >
        <DialogHeader
          title={confirmMode === 'exit' ? '退出本场口语考试？' : '结束本场口语考试？'}
          subtitle="结束后不能继续作答。已有录音会上传并进入评分。"
          onOpenChange={() => setConfirmMode(null)}
        />
        <Stack direction="horizontal" gap={2} hAlign="end" padding={4}>
          <Button label="继续考试" variant="secondary" onClick={() => setConfirmMode(null)} />
          <Button
            label={confirmMode === 'exit' ? '退出并结束' : '确认结束'}
            variant="primary"
            onClick={confirmFinish}
          />
        </Stack>
      </Dialog>
    </Stack>
  );
}

const LIVE_STYLES = `
.speaking-live-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding: 12px 20px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-background-surface);
  position: sticky;
  top: 0;
  z-index: 20;
}
.speaking-live-brand {
  font-weight: 650;
  letter-spacing: 0.01em;
}
.speaking-live-part-label {
  font-size: 13px;
  color: var(--color-text-secondary);
}
.speaking-live-timer {
  font-variant-numeric: tabular-nums;
  font-size: 24px;
  font-weight: 650;
  letter-spacing: 0.04em;
}
.speaking-live-connection {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  color: var(--color-text-secondary);
}
.speaking-live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-text-tertiary, #8b96a5);
}
.speaking-live-dot.is-live {
  background: var(--color-success, #1f9d55);
  box-shadow: 0 0 0 4px rgba(31, 157, 85, 0.14);
}
.speaking-live-dot.is-error {
  background: var(--color-error, #d14343);
}
.speaking-live-progress {
  width: 100%;
  max-width: 980px;
  margin: 0 auto;
  padding: 16px 20px 0;
  box-sizing: border-box;
}
.speaking-live-main {
  width: 100%;
  max-width: 980px;
  margin: 0 auto;
  padding: 16px 20px 40px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.speaking-live-warning {
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid rgba(209, 67, 67, 0.35);
  background: rgba(209, 67, 67, 0.07);
  color: var(--color-error, #d14343);
  font-size: 14px;
}
.speaking-live-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding: 14px 16px;
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: var(--color-background-surface);
}
@media (max-width: 640px) {
  .speaking-live-timer {
    font-size: 20px;
  }
  .speaking-live-main,
  .speaking-live-progress {
    padding-left: 14px;
    padding-right: 14px;
  }
}
`;
