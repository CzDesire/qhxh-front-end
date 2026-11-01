import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchSpeakingSession, fetchSpeakingTicket } from './api';
import type { PcmPlayer } from './audio/player';
import type { LiveClientEvent, LiveServerEvent } from './types';

export type SpeakingLiveState =
  'idle' | 'connecting' | 'ready' | 'live' | 'ending' | 'ended' | 'error';

export interface SpeakingLiveError {
  code: string;
  message: string;
  retryable: boolean;
}

export type LivePlayer = Pick<PcmPlayer, 'push' | 'flush'>;

export interface SpeakingLiveSessionOptions {
  /** Known after `GET /sessions/{id}`; falls back to a detail fetch on start. */
  sessionId?: string;
  /** PcmPlayer instance, or a getter so a gesture-created player can attach late. */
  player?: LivePlayer | (() => LivePlayer | null) | null;
  onAudio?: (pcm: ArrayBuffer) => void;
  onReady?: (event: Extract<LiveServerEvent, { type: 'ready' }>) => void;
  onEvent?: (event: LiveServerEvent) => void;
  /** Fired for server-initiated `ended` (timeout/provider), not for local end(). */
  onEnded?: (reason: string, reportReady: boolean) => void;
}

export interface SpeakingLiveSessionApi {
  state: SpeakingLiveState;
  section: string | null;
  part: number;
  questionId: string | null;
  deadline: number | null;
  remainMs: number;
  pausedMs: number;
  examinerSpeaking: boolean;
  error: SpeakingLiveError | null;
  start(ticket: string, wsUrl: string, sessionId?: string): void;
  end(): void;
  sendPcm(pcm: ArrayBuffer): void;
  sendTurnEnd(): void;
}

const HEARTBEAT_MS = 10_000;
const PONG_TIMEOUT_MS = 30_000;
const RECONNECT_DELAYS_MS = [1_000, 2_000, 4_000];
const CLIENT_VERSION = 'user-portal-speaking-live/1.0';
const WS_OPEN = 1;
const WS_CLOSED = 3;

const SERVER_EVENT_TYPES = new Set<LiveServerEvent['type']>([
  'ready',
  'state',
  'examiner.start',
  'examiner.end',
  'candidate.speech.start',
  'candidate.speech.end',
  'transcript',
  'warning',
  'error',
  'ended',
  'pong',
]);

/** Boundary parser: unknown/malformed JSON is ignored, not thrown at the page. */
export function parseLiveServerEvent(raw: unknown): LiveServerEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const type = (raw as { type?: unknown }).type;
  if (typeof type !== 'string') return null;
  if (!SERVER_EVENT_TYPES.has(type as LiveServerEvent['type'])) return null;
  return raw as LiveServerEvent;
}

function withTicket(wsUrl: string, ticket: string): string {
  const separator = wsUrl.includes('?') ? '&' : '?';
  return `${wsUrl}${separator}ticket=${encodeURIComponent(ticket)}`;
}

function timeNow(): number {
  return Date.now();
}

export function useSpeakingLiveSession(
  attemptId: string,
  options: SpeakingLiveSessionOptions = {},
): SpeakingLiveSessionApi {
  const [state, setState] = useState<SpeakingLiveState>('idle');
  const [section, setSection] = useState<string | null>(null);
  const [part, setPart] = useState(1);
  const [questionId, setQuestionId] = useState<string | null>(null);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [remainMs, setRemainMs] = useState(0);
  const [pausedMs, setPausedMs] = useState(0);
  const [examinerSpeaking, setExaminerSpeaking] = useState(false);
  const [error, setError] = useState<SpeakingLiveError | null>(null);

  const optionsRef = useRef(options);
  optionsRef.current = options;

  const mountedRef = useRef(true);
  const disposedRef = useRef(false);
  const intentionalEndRef = useRef(false);
  const endedRef = useRef(false);
  const wasLiveRef = useRef(false);
  const readyRef = useRef(false);
  const socketRef = useRef<WebSocket | null>(null);
  const sessionIdRef = useRef(options.sessionId ?? '');
  const retryAttemptsRef = useRef(0);
  const retryTimerRef = useRef<number | null>(null);
  const heartbeatRef = useRef<number | null>(null);
  const endTimerRef = useRef<number | null>(null);
  const lastPongRef = useRef(0);
  const stateRef = useRef<SpeakingLiveState>('idle');

  useEffect(() => {
    if (options.sessionId) sessionIdRef.current = options.sessionId;
  }, [options.sessionId]);

  const setLiveState = useCallback((next: SpeakingLiveState) => {
    stateRef.current = next;
    if (mountedRef.current) setState(next);
  }, []);

  const clearTimers = useCallback(() => {
    if (retryTimerRef.current != null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    if (heartbeatRef.current != null) {
      window.clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
    if (endTimerRef.current != null) {
      window.clearTimeout(endTimerRef.current);
      endTimerRef.current = null;
    }
  }, []);

  const closeSocket = useCallback(() => {
    if (heartbeatRef.current != null) {
      window.clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
    const socket = socketRef.current;
    socketRef.current = null;
    if (!socket) return;
    socket.onopen = null;
    socket.onmessage = null;
    socket.onclose = null;
    socket.onerror = null;
    try {
      if (socket.readyState !== WS_CLOSED) socket.close(1000, 'client closed');
    } catch {
      // Already closed by the server.
    }
  }, []);

  const getPlayer = useCallback((): LivePlayer | null => {
    const source = optionsRef.current.player;
    if (!source) return null;
    return typeof source === 'function' ? source() : source;
  }, []);

  const send = useCallback((event: LiveClientEvent): boolean => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WS_OPEN) return false;
    try {
      socket.send(JSON.stringify(event));
      return true;
    } catch {
      return false;
    }
  }, []);

  const handleBinary = useCallback(
    (pcm: ArrayBuffer) => {
      if (disposedRef.current || pcm.byteLength === 0) return;
      const player = getPlayer();
      if (player) player.push(pcm);
      else optionsRef.current.onAudio?.(pcm);
    },
    [getPlayer],
  );

  const scheduleReconnectRef = useRef<() => void>(() => {});
  const startHeartbeatRef = useRef<(socket: WebSocket) => void>(() => {});
  const reconnectRef = useRef<() => Promise<void>>(async () => {});

  const handleServerEvent = useCallback(
    (event: LiveServerEvent) => {
      optionsRef.current.onEvent?.(event);
      switch (event.type) {
        case 'ready': {
          readyRef.current = true;
          wasLiveRef.current = true;
          retryAttemptsRef.current = 0;
          if (event.sessionId) sessionIdRef.current = event.sessionId;
          setSection(event.section);
          setPart(event.part);
          setQuestionId(event.questionId);
          setDeadline(event.deadline);
          setPausedMs(0);
          setError(null);
          setLiveState('live');
          send({ type: 'audio.start' });
          optionsRef.current.onReady?.(event);
          break;
        }
        case 'state': {
          setSection(event.section);
          setPart(event.part);
          setQuestionId(event.questionId);
          setDeadline(event.deadline);
          setPausedMs(Number.isFinite(event.pausedMs) ? event.pausedMs : 0);
          break;
        }
        case 'examiner.start': {
          setExaminerSpeaking(true);
          getPlayer()?.flush();
          break;
        }
        case 'examiner.end': {
          setExaminerSpeaking(false);
          break;
        }
        case 'candidate.speech.start':
        case 'candidate.speech.end':
        case 'transcript':
        case 'warning':
          // The exam UI intentionally never renders candidate transcripts or
          // warnings inline; the page may surface warning copy via onEvent.
          break;
        case 'error': {
          const normalized: SpeakingLiveError = {
            code: String(event.code),
            message: event.message,
            retryable: Boolean(event.retryable),
          };
          setError(normalized);
          readyRef.current = false;
          if (normalized.retryable) {
            scheduleReconnectRef.current();
          } else {
            closeSocket();
            setLiveState('error');
          }
          break;
        }
        case 'ended': {
          endedRef.current = true;
          readyRef.current = false;
          clearTimers();
          setExaminerSpeaking(false);
          setLiveState('ended');
          closeSocket();
          optionsRef.current.onEnded?.(event.reason, event.reportReady);
          break;
        }
        case 'pong': {
          lastPongRef.current = timeNow();
          break;
        }
        default: {
          const exhaustive: never = event;
          void exhaustive;
        }
      }
    },
    [clearTimers, closeSocket, getPlayer, send, setLiveState],
  );

  const handleText = useCallback(
    (raw: string) => {
      if (disposedRef.current) return;
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return;
      }
      const event = parseLiveServerEvent(parsed);
      if (event) handleServerEvent(event);
    },
    [handleServerEvent],
  );

  const startHeartbeat = useCallback(
    (socket: WebSocket) => {
      if (heartbeatRef.current != null) {
        window.clearInterval(heartbeatRef.current);
      }
      lastPongRef.current = timeNow();
      heartbeatRef.current = window.setInterval(() => {
        if (socketRef.current !== socket || socket.readyState !== WS_OPEN) return;
        if (timeNow() - lastPongRef.current >= PONG_TIMEOUT_MS) {
          // No pong for 30s: treat the channel as dead and let onclose reconnect.
          try {
            socket.close(4000, 'pong timeout');
          } catch {
            scheduleReconnectRef.current();
          }
          return;
        }
        send({ type: 'ping', at: timeNow() });
      }, HEARTBEAT_MS);
    },
    [send],
  );
  startHeartbeatRef.current = startHeartbeat;

  const connectRef = useRef<(ticket: string, wsUrl: string) => void>(() => {});

  const connect = useCallback(
    (ticket: string, wsUrl: string) => {
      if (disposedRef.current) return;
      closeSocket();
      clearTimers();
      setLiveState('connecting');

      let socket: WebSocket;
      try {
        socket = new WebSocket(withTicket(wsUrl, ticket));
      } catch {
        setError({ code: 'network', message: '无法建立实时连接。', retryable: true });
        setLiveState('error');
        return;
      }
      socket.binaryType = 'arraybuffer';
      socketRef.current = socket;

      socket.onopen = () => {
        if (socketRef.current !== socket) return;
        lastPongRef.current = timeNow();
        setLiveState('ready');
        send({
          type: 'hello',
          sessionId: sessionIdRef.current,
          clientVersion: CLIENT_VERSION,
          audio: { sampleRate: 16000, format: 'pcm_s16le' },
        });
        // A reconnect starts a fresh WS session; tell the server audio is ready
        // again right away. On the first connect `ready` triggers this instead.
        if (wasLiveRef.current) send({ type: 'audio.start' });
        startHeartbeatRef.current(socket);
      };

      socket.onmessage = (message: MessageEvent) => {
        if (socketRef.current !== socket) return;
        const data: unknown = message.data;
        if (typeof data === 'string') {
          handleText(data);
          return;
        }
        if (data instanceof ArrayBuffer) {
          handleBinary(data);
          return;
        }
        if (typeof Blob !== 'undefined' && data instanceof Blob) {
          void data
            .arrayBuffer()
            .then((buffer) => {
              if (socketRef.current === socket) handleBinary(buffer);
            })
            .catch(() => undefined);
        }
      };

      socket.onclose = (event: CloseEvent) => {
        if (socketRef.current !== socket) return;
        socketRef.current = null;
        readyRef.current = false;
        if (heartbeatRef.current != null) {
          window.clearInterval(heartbeatRef.current);
          heartbeatRef.current = null;
        }
        if (disposedRef.current) return;

        const code = typeof event.code === 'number' ? event.code : 0;
        if (intentionalEndRef.current) {
          if (stateRef.current !== 'ended') setLiveState('ended');
          return;
        }
        if (endedRef.current) return;

        switch (code) {
          case 4002: {
            setError({
              code: '4002',
              message: '当前状态不允许继续这场口语考试。',
              retryable: false,
            });
            setLiveState('error');
            return;
          }
          case 4004: {
            setError({
              code: '4004',
              message: '另一个窗口已接管本场口语考试。',
              retryable: false,
            });
            setLiveState('error');
            return;
          }
          case 4005: {
            endedRef.current = true;
            setLiveState('ended');
            optionsRef.current.onEnded?.('timeout', false);
            return;
          }
          case 1000: {
            // Normal close without an `ended` message still finishes the exam.
            endedRef.current = true;
            setLiveState('ended');
            optionsRef.current.onEnded?.('normal', false);
            return;
          }
          default: {
            scheduleReconnectRef.current();
          }
        }
      };

      socket.onerror = () => {
        // onclose carries the close code and performs the reconnect decision.
      };
    },
    [clearTimers, closeSocket, handleBinary, handleText, send, setLiveState],
  );
  connectRef.current = connect;

  const scheduleReconnect = useCallback(() => {
    if (disposedRef.current || intentionalEndRef.current || endedRef.current) return;
    if (retryTimerRef.current != null) return;

    closeSocket();
    if (retryAttemptsRef.current >= RECONNECT_DELAYS_MS.length) {
      setError({
        code: 'network',
        message: '连接已中断，自动重连 3 次失败。',
        retryable: true,
      });
      setLiveState('error');
      return;
    }

    const delay = RECONNECT_DELAYS_MS[retryAttemptsRef.current];
    retryAttemptsRef.current += 1;
    setLiveState('connecting');
    retryTimerRef.current = window.setTimeout(() => {
      retryTimerRef.current = null;
      void reconnectRef.current();
    }, delay);
  }, [closeSocket, setLiveState]);
  scheduleReconnectRef.current = scheduleReconnect;

  const reconnect = useCallback(async () => {
    if (disposedRef.current || intentionalEndRef.current || endedRef.current) return;
    setError(null);
    try {
      const ticket = await fetchSpeakingTicket(attemptId);
      if (disposedRef.current || intentionalEndRef.current || endedRef.current) return;
      connectRef.current(ticket.ticket, ticket.wsUrl);
    } catch (caught) {
      if (disposedRef.current || intentionalEndRef.current || endedRef.current) return;
      if (retryAttemptsRef.current < RECONNECT_DELAYS_MS.length) {
        scheduleReconnectRef.current();
      } else {
        setError({
          code: 'ticket',
          message:
            caught instanceof Error && caught.message
              ? caught.message
              : '获取重连凭证失败，请重试。',
          retryable: true,
        });
        setLiveState('error');
      }
    }
  }, [attemptId, setLiveState]);
  reconnectRef.current = reconnect;

  const start = useCallback(
    (ticket: string, wsUrl: string, overrideSessionId?: string) => {
      disposedRef.current = false;
      intentionalEndRef.current = false;
      endedRef.current = false;
      wasLiveRef.current = false;
      readyRef.current = false;
      retryAttemptsRef.current = 0;
      clearTimers();
      closeSocket();
      setError(null);
      setSection(null);
      setPart(1);
      setQuestionId(null);
      setDeadline(null);
      setRemainMs(0);
      setPausedMs(0);
      setExaminerSpeaking(false);
      setLiveState('connecting');
      if (overrideSessionId) sessionIdRef.current = overrideSessionId;

      const begin = async () => {
        if (!sessionIdRef.current && attemptId) {
          try {
            const detail = await fetchSpeakingSession(attemptId);
            if (disposedRef.current) return;
            sessionIdRef.current = detail.sessionId ?? '';
          } catch (caught) {
            if (disposedRef.current) return;
            setError({
              code: 'session',
              message:
                caught instanceof Error && caught.message
                  ? caught.message
                  : '无法获取本场会话信息。',
              retryable: true,
            });
            setLiveState('error');
            return;
          }
        }
        if (!sessionIdRef.current) {
          setError({ code: 'session', message: '无法获取本场会话信息。', retryable: true });
          setLiveState('error');
          return;
        }
        connectRef.current(ticket, wsUrl);
      };
      void begin();
    },
    [attemptId, clearTimers, closeSocket, setLiveState],
  );

  const end = useCallback(() => {
    if (stateRef.current === 'ended' || stateRef.current === 'error') return;
    intentionalEndRef.current = true;
    readyRef.current = false;
    if (retryTimerRef.current != null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    setLiveState('ending');
    send({ type: 'end', reason: 'user' });
    if (endTimerRef.current != null) window.clearTimeout(endTimerRef.current);
    endTimerRef.current = window.setTimeout(() => {
      endTimerRef.current = null;
      if (stateRef.current === 'ended') return;
      closeSocket();
      setLiveState('ended');
    }, 10_000);
  }, [closeSocket, send, setLiveState]);

  const sendPcm = useCallback((pcm: ArrayBuffer) => {
    if (disposedRef.current || !readyRef.current) return;
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WS_OPEN) return;
    try {
      socket.send(pcm);
    } catch {
      // A close event will drive the reconnect.
    }
  }, []);

  const sendTurnEnd = useCallback(() => {
    if (!readyRef.current) return;
    send({ type: 'turn.end', reason: 'manual' });
  }, [send]);

  useEffect(() => {
    if (deadline == null) {
      setRemainMs(0);
      return;
    }
    const tick = () => setRemainMs(Math.max(0, deadline - timeNow()));
    tick();
    const timer = window.setInterval(tick, 500);
    return () => window.clearInterval(timer);
  }, [deadline]);

  useEffect(() => {
    // StrictMode runs setup → cleanup → setup. Restore the live flags so a
    // remounted hook still publishes events.
    mountedRef.current = true;
    disposedRef.current = false;
    return () => {
      mountedRef.current = false;
      disposedRef.current = true;
      intentionalEndRef.current = true;
      endedRef.current = true;
      clearTimers();
      closeSocket();
    };
  }, [clearTimers, closeSocket]);

  return {
    state,
    section,
    part,
    questionId,
    deadline,
    remainMs,
    pausedMs,
    examinerSpeaking,
    error,
    start,
    end,
    sendPcm,
    sendTurnEnd,
  };
}
