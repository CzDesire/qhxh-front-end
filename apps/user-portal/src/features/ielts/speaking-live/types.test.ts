import { describe, expect, it } from 'vitest';
import type { LiveClientEvent, LiveServerEvent, SpeakingSessionStart } from './types';

function describeServerEvent(event: LiveServerEvent): string {
  switch (event.type) {
    case 'ready':
      return `ready:${event.sessionId}:${event.part}`;
    case 'state':
      return `state:${event.section}:${event.index}/${event.total}`;
    case 'examiner.start':
      return `examiner.start:${event.turnSeq}`;
    case 'examiner.end':
      return `examiner.end:${event.turnSeq}:${event.text}`;
    case 'candidate.speech.start':
      return `candidate.start:${event.at}`;
    case 'candidate.speech.end':
      return `candidate.end:${event.voiceMs}`;
    case 'transcript':
      return `transcript:${event.role}:${event.final ? 'final' : 'partial'}`;
    case 'warning':
      return `warning:${event.code}:${event.remainMs}`;
    case 'error':
      return `error:${event.code}:${event.retryable ? 'retry' : 'stop'}`;
    case 'ended':
      return `ended:${event.reason}:${event.reportReady ? 'ready' : 'pending'}`;
    case 'pong':
      return `pong:${event.serverNow}`;
    default: {
      const exhaustive: never = event;
      return exhaustive;
    }
  }
}

function describeClientEvent(event: LiveClientEvent): string {
  switch (event.type) {
    case 'hello':
      return `hello:${event.sessionId}:${event.audio.sampleRate}`;
    case 'audio.start':
    case 'audio.stop':
      return event.type;
    case 'turn.end':
      return `turn.end:${event.reason}`;
    case 'ping':
      return `ping:${event.at}`;
    case 'end':
      return `end:${event.reason}`;
    default: {
      const exhaustive: never = event;
      return exhaustive;
    }
  }
}

function retryable(error: LiveServerEvent): boolean {
  // This only compiles if the union narrows on `type`.
  if (error.type !== 'error') return false;
  return error.retryable;
}

const ready: LiveServerEvent = {
  type: 'ready',
  sessionId: '5001',
  attemptId: '9001',
  section: 'part1',
  part: 1,
  questionId: '11',
  deadline: 1_760_000_300_000,
  maxSessionSeconds: 900,
  examiner: { name: 'AI Examiner', voice: 'en-GB-A', disclosure: 'AI 考官 · 合成语音' },
};

describe('speaking live contract types', () => {
  it('narrows every LiveServerEvent branch', () => {
    const events: LiveServerEvent[] = [
      ready,
      {
        type: 'state',
        section: 'part2_speak',
        part: 2,
        questionId: '0',
        deadline: 1_760_000_400_000,
        index: 2,
        total: 3,
        pausedMs: 1_500,
      },
      { type: 'examiner.start', turnSeq: 1 },
      { type: 'examiner.end', turnSeq: 1, text: 'Describe your hometown.' },
      { type: 'candidate.speech.start', at: 1_760_000_000_000 },
      { type: 'candidate.speech.end', at: 1_760_000_012_000, voiceMs: 12_000 },
      { type: 'transcript', role: 'candidate', text: '…', final: true, turnSeq: 2 },
      { type: 'warning', code: '60s', remainMs: 60_000, message: 'Part 还剩 60 秒' },
      { type: 'error', code: '4003', message: '供应商不可用', retryable: true },
      { type: 'ended', reason: 'timeout', reportReady: false },
      { type: 'pong', at: 1_760_000_000_000, serverNow: 1_760_000_000_010 },
    ];

    expect(events.map(describeServerEvent)).toEqual([
      'ready:5001:1',
      'state:part2_speak:2/3',
      'examiner.start:1',
      'examiner.end:1:Describe your hometown.',
      'candidate.start:1760000000000',
      'candidate.end:12000',
      'transcript:candidate:final',
      'warning:60s:60000',
      'error:4003:retry',
      'ended:timeout:pending',
      'pong:1760000000010',
    ]);
    expect(retryable(events[8])).toBe(true);
    expect(retryable(ready)).toBe(false);
  });

  it('narrows every LiveClientEvent branch', () => {
    const events: LiveClientEvent[] = [
      {
        type: 'hello',
        sessionId: '5001',
        clientVersion: 'test',
        audio: { sampleRate: 16000, format: 'pcm_s16le' },
      },
      { type: 'audio.start' },
      { type: 'audio.stop' },
      { type: 'turn.end', reason: 'manual' },
      { type: 'ping', at: 1_760_000_000_000 },
      { type: 'end', reason: 'user' },
    ];
    expect(events.map(describeClientEvent)).toEqual([
      'hello:5001:16000',
      'audio.start',
      'audio.stop',
      'turn.end:manual',
      'ping:1760000000000',
      'end:user',
    ]);
  });

  it('keeps the frozen SpeakingSessionStart shape usable', () => {
    const start: SpeakingSessionStart = {
      attemptId: '9001',
      sessionId: '5001',
      ticket: 'ticket',
      wsUrl: 'wss://example.test/api/v1/ielts/speaking/live',
      expiresInSec: 60,
      maxSessionSeconds: 900,
      aiDisclosure: 'AI 考官 · 合成语音',
      paper: {
        attemptId: '9001',
        kind: 'speaking',
        staff: false,
        sessionEpoch: 0,
        clock: {
          serverNow: 1,
          status: 'in_progress',
          section: 'part1',
          sectionDeadline: 2,
          transitionDeadline: null,
          nextSection: null,
          startedAt: 1,
          playbackAckAt: null,
          uploadDeadline: null,
          audioDurationMs: null,
          audioPositionMs: null,
          playbackPhase: 'none',
          sealed: false,
          sessionEpoch: 0,
          submitReason: null,
        },
        speaking: {
          section: 'part1',
          sectionEnteredAt: 1,
          currentQuestionId: '11',
          prepSeconds: 60,
          speakMaxSeconds: 120,
        },
        parts: [],
        live: {
          provider: 'qwen',
          voice: 'en-GB-A',
          maxSessionSeconds: 900,
          disclosure: 'AI 考官 · 合成语音',
          parts: [{ part: 1, questionCount: 6, totalSeconds: 300 }],
        },
      },
    };
    expect(start.paper.live.parts[0].questionCount).toBe(6);
    expect(start.wsUrl.startsWith('wss://')).toBe(true);
  });
});
