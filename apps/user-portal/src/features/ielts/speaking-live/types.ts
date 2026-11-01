import type { ExamSpeakingPaper } from '@qhxh/ielts-exam';

/**
 * 雅思口语实时 AI 类型（WP0 冻结，契约 §11.2）。
 * 事件 union 与后端 §8.6 一一对应；不要在页面里另造字段。
 */

export interface SpeakingPaperItem {
  setId: string;
  title: string;
  topic: string | null;
  difficulty: string | null;
  partCount: number;
  durationSec: number;
  lastBand: number | null;
  lastAttemptId: string | null;
  status: 'not_started' | 'in_progress' | 'scored' | 'failed';
}

export interface SpeakingSummary {
  currentBand: number | null;
  bestBand: number | null;
  sessions: number;
  criteria: Partial<
    Record<'fluencyCoherence' | 'lexicalResource' | 'grammaticalRange' | 'pronunciation', number>
  > | null;
  recent: SpeakingSessionRow[];
  /** 服务端总开关（§15.1）；旧服务端没有该字段时按开启处理。 */
  enabled?: boolean;
}

export interface SpeakingSessionRow {
  attemptId: string;
  setId: string;
  title: string;
  status: string;
  band: number | null;
  durationSec: number | null;
  submittedAt: number | null;
}

export interface SpeakingLiveConfig {
  provider: string;
  voice: string;
  maxSessionSeconds: number;
  disclosure: string;
  parts: Array<{
    part: number;
    questionCount?: number;
    totalSeconds?: number;
    prepSeconds?: number;
    speakSeconds?: number;
  }>;
}

export interface SpeakingSessionStart {
  attemptId: string;
  sessionId: string;
  ticket: string;
  wsUrl: string;
  expiresInSec: number;
  maxSessionSeconds: number;
  aiDisclosure: string;
  paper: ExamSpeakingPaper & { live: SpeakingLiveConfig };
}

export type LiveServerEvent =
  | {
      type: 'ready';
      sessionId: string;
      attemptId: string;
      section: string;
      part: number;
      questionId: string | null;
      deadline: number;
      maxSessionSeconds: number;
      examiner: { name: string; voice: string; disclosure: string };
    }
  | {
      type: 'state';
      section: string;
      part: number;
      questionId: string | null;
      deadline: number;
      index: number;
      total: number;
      pausedMs: number;
    }
  | { type: 'examiner.start'; turnSeq: number }
  | { type: 'examiner.end'; turnSeq: number; text: string }
  | { type: 'candidate.speech.start'; at: number }
  | { type: 'candidate.speech.end'; at: number; voiceMs: number }
  | {
      type: 'transcript';
      role: 'examiner' | 'candidate';
      text: string;
      final: boolean;
      turnSeq: number;
    }
  | { type: 'warning'; code: string; remainMs: number; message: string }
  | { type: 'error'; code: string; message: string; retryable: boolean }
  | { type: 'ended'; reason: string; reportReady: boolean }
  | { type: 'pong'; at: number; serverNow: number };

export type LiveClientEvent =
  | {
      type: 'hello';
      sessionId: string;
      clientVersion: string;
      audio: { sampleRate: 16000; format: 'pcm_s16le' };
    }
  | { type: 'audio.start' }
  | { type: 'audio.stop' }
  | { type: 'turn.end'; reason: 'silence' | 'manual' }
  | { type: 'ping'; at: number }
  | { type: 'end'; reason: 'user' | 'timeout' | 'error' };
