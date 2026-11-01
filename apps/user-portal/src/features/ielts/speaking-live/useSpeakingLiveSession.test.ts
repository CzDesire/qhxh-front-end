import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./api', () => ({
  fetchSpeakingTicket: vi.fn(),
  fetchSpeakingSession: vi.fn(),
}));

import { fetchSpeakingSession, fetchSpeakingTicket } from './api';
import { useSpeakingLiveSession } from './useSpeakingLiveSession';

const ticketMock = vi.mocked(fetchSpeakingTicket);
const sessionMock = vi.mocked(fetchSpeakingSession);

class FakeWebSocket {
  static instances: FakeWebSocket[] = [];

  url: string;
  readyState = 0;
  binaryType = 'blob';
  sent: Array<string | ArrayBuffer> = [];
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  constructor(url: string) {
    this.url = url;
    FakeWebSocket.instances.push(this);
  }

  send(data: string | ArrayBuffer) {
    this.sent.push(data);
  }

  close(code = 1000, reason = '') {
    if (this.readyState === 3) return;
    this.readyState = 3;
    this.onclose?.({ code, reason } as CloseEvent);
  }

  open() {
    this.readyState = 1;
    this.onopen?.(new Event('open'));
  }

  message(data: string | ArrayBuffer) {
    this.onmessage?.({ data } as MessageEvent);
  }

  serverClose(code: number) {
    this.readyState = 3;
    this.onclose?.({ code, reason: '' } as CloseEvent);
  }
}

function readyEvent(deadline: number) {
  return {
    type: 'ready',
    sessionId: '5001',
    attemptId: '9001',
    section: 'part1',
    part: 1,
    questionId: '11',
    deadline,
    maxSessionSeconds: 900,
    examiner: { name: 'AI Examiner', voice: 'en-GB-A', disclosure: 'AI 考官 · 合成语音' },
  };
}

function sentJson(socket: FakeWebSocket, index: number): Record<string, unknown> {
  const raw = socket.sent[index];
  return typeof raw === 'string' ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

describe('useSpeakingLiveSession', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: 1_000_000 });
    FakeWebSocket.instances = [];
    ticketMock.mockReset();
    sessionMock.mockReset();
    ticketMock.mockResolvedValue({
      ticket: 't1',
      expiresInSec: 60,
      wsUrl: 'ws://example.test/api/v1/ielts/speaking/live',
    });
    vi.stubGlobal('WebSocket', FakeWebSocket);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('sends hello, ready → audio.start, PCM, examiner flush and ended', () => {
    const player = { push: vi.fn(), flush: vi.fn() };
    const onEnded = vi.fn();
    const { result } = renderHook(() =>
      useSpeakingLiveSession('9001', { sessionId: '5001', player, onEnded }),
    );

    act(() => result.current.start('t1', 'ws://example.test/api/v1/ielts/speaking/live'));
    const socket = FakeWebSocket.instances[0];
    expect(socket.url).toBe('ws://example.test/api/v1/ielts/speaking/live?ticket=t1');
    expect(result.current.state).toBe('connecting');
    expect(sessionMock).not.toHaveBeenCalled();

    act(() => socket.open());
    expect(result.current.state).toBe('ready');
    expect(sentJson(socket, 0)).toEqual({
      type: 'hello',
      sessionId: '5001',
      clientVersion: expect.any(String),
      audio: { sampleRate: 16000, format: 'pcm_s16le' },
    });

    act(() => socket.message(JSON.stringify(readyEvent(1_005_000))));
    expect(result.current.state).toBe('live');
    expect(result.current.deadline).toBe(1_005_000);
    expect(result.current.part).toBe(1);
    expect(sentJson(socket, 1)).toEqual({ type: 'audio.start' });

    act(() => vi.advanceTimersByTime(1_000));
    expect(result.current.remainMs).toBe(4_000);

    const pcm = new ArrayBuffer(640);
    act(() => result.current.sendPcm(pcm));
    expect(socket.sent.at(-1)).toBe(pcm);

    act(() => socket.message(pcm));
    expect(player.push).toHaveBeenCalledWith(pcm);

    act(() => socket.message(JSON.stringify({ type: 'examiner.start', turnSeq: 1 })));
    expect(result.current.examinerSpeaking).toBe(true);
    expect(player.flush).toHaveBeenCalledTimes(1);

    act(() => result.current.sendTurnEnd());
    expect(sentJson(socket, socket.sent.length - 1)).toEqual({
      type: 'turn.end',
      reason: 'manual',
    });

    act(() =>
      socket.message(JSON.stringify({ type: 'ended', reason: 'timeout', reportReady: false })),
    );
    expect(result.current.state).toBe('ended');
    expect(result.current.examinerSpeaking).toBe(false);
    expect(onEnded).toHaveBeenCalledWith('timeout', false);
  });

  it('reconnects with a fresh ticket and re-sends hello/audio.start', async () => {
    ticketMock.mockResolvedValueOnce({
      ticket: 't2',
      expiresInSec: 60,
      wsUrl: 'ws://example.test/api/v1/ielts/speaking/live',
    });
    const { result } = renderHook(() =>
      useSpeakingLiveSession('9001', {
        sessionId: '5001',
        player: { push: vi.fn(), flush: vi.fn() },
      }),
    );

    act(() => result.current.start('t1', 'ws://example.test/api/v1/ielts/speaking/live'));
    const first = FakeWebSocket.instances[0];
    act(() => first.open());
    act(() => first.message(JSON.stringify(readyEvent(1_300_000))));
    expect(result.current.state).toBe('live');

    act(() => first.serverClose(1006));
    expect(result.current.state).toBe('connecting');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000);
    });
    expect(ticketMock).toHaveBeenCalledTimes(1);
    const second = FakeWebSocket.instances[1];
    expect(second.url).toContain('ticket=t2');

    act(() => second.open());
    expect(sentJson(second, 0).type).toBe('hello');
    expect(sentJson(second, 1).type).toBe('audio.start');

    act(() => second.message(JSON.stringify(readyEvent(1_400_000))));
    expect(result.current.state).toBe('live');
    expect(result.current.deadline).toBe(1_400_000);
  });

  it('heartbeats every 10s and reconnects after 30s without a pong', async () => {
    ticketMock.mockResolvedValueOnce({
      ticket: 't2',
      expiresInSec: 60,
      wsUrl: 'ws://example.test/api/v1/ielts/speaking/live',
    });
    const { result } = renderHook(() =>
      useSpeakingLiveSession('9001', {
        sessionId: '5001',
        player: { push: vi.fn(), flush: vi.fn() },
      }),
    );

    act(() => result.current.start('t1', 'ws://example.test/api/v1/ielts/speaking/live'));
    const socket = FakeWebSocket.instances[0];
    act(() => socket.open());

    act(() => vi.advanceTimersByTime(10_000));
    const ping = socket.sent
      .filter((item): item is string => typeof item === 'string')
      .map((item) => JSON.parse(item) as Record<string, unknown>)
      .find((item) => item.type === 'ping');
    expect(ping).toMatchObject({ type: 'ping', at: 1_010_000 });

    act(() => vi.advanceTimersByTime(20_000));
    expect(result.current.state).toBe('connecting');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000);
    });
    expect(FakeWebSocket.instances).toHaveLength(2);
    expect(FakeWebSocket.instances[1].url).toContain('ticket=t2');
  });

  it('retryable error reconnects; non-retryable error stops in error state', async () => {
    ticketMock.mockResolvedValueOnce({
      ticket: 't2',
      expiresInSec: 60,
      wsUrl: 'ws://example.test/api/v1/ielts/speaking/live',
    });
    const { result } = renderHook(() =>
      useSpeakingLiveSession('9001', {
        sessionId: '5001',
        player: { push: vi.fn(), flush: vi.fn() },
      }),
    );

    act(() => result.current.start('t1', 'ws://example.test/api/v1/ielts/speaking/live'));
    const socket = FakeWebSocket.instances[0];
    act(() => socket.open());
    act(() => socket.message(JSON.stringify(readyEvent(1_300_000))));

    act(() =>
      socket.message(
        JSON.stringify({ type: 'error', code: 4003, message: '供应商不可用', retryable: true }),
      ),
    );
    expect(result.current.error).toEqual({
      code: '4003',
      message: '供应商不可用',
      retryable: true,
    });
    expect(result.current.state).toBe('connecting');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000);
    });
    const second = FakeWebSocket.instances[1];
    act(() => second.open());
    act(() => second.message(JSON.stringify(readyEvent(1_400_000))));
    expect(result.current.state).toBe('live');
    expect(result.current.error).toBeNull();

    act(() =>
      second.message(
        JSON.stringify({ type: 'error', code: 4002, message: '状态不允许', retryable: false }),
      ),
    );
    expect(result.current.state).toBe('error');
    expect(result.current.error?.retryable).toBe(false);
  });
});
