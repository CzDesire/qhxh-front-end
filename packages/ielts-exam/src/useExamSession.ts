import { useEffect, useRef } from 'react';
import { heartbeatBody, type HeartbeatRequest } from './heartbeat';
import { isTakenOverError } from './takenOver';
import type { AudioPositionResult, ExamClock, ExamPlaybackPhase, ExamSection } from './types';

export interface ExamSessionTransport {
  fetchClock: (attemptId: string) => Promise<ExamClock>;
  heartbeat: (attemptId: string, body: HeartbeatRequest) => Promise<ExamClock>;
  reportAudioPosition: (
    attemptId: string,
    body: { sessionEpoch: number; audioPositionMs: number },
  ) => Promise<AudioPositionResult>;
}

const CLOCK_MS = 30_000;
const HEARTBEAT_MS = 10_000;
const POSITION_MS = 5_000;

export interface ExamSessionOptions {
  attemptId: string;
  sessionEpoch: number | null;
  section: ExamSection | null;
  playbackPhase: ExamPlaybackPhase | null;
  autoplayBlocked: boolean;
  queuePending: boolean;
  playing: boolean;
  getAudioPositionMs: () => number | null;
  transport: ExamSessionTransport;
  onClock: (clock: ExamClock, fetchedAt: number) => void;
  onTakenOver: () => void;
  onAudioPosition?: (audioPositionMs: number) => void;
}

/** 30s clock, 10s heartbeat, and ≤5s position while audio is playing. */
export function useExamSession(options: ExamSessionOptions): void {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    const attemptId = options.attemptId;
    if (!attemptId) return;
    let stopped = false;
    const pull = () => {
      void optionsRef.current.transport.fetchClock(attemptId).then(
        (clock) => {
          if (stopped) return;
          optionsRef.current.onClock(clock, Date.now());
        },
        (error: unknown) => {
          if (stopped) return;
          if (isTakenOverError(error)) optionsRef.current.onTakenOver();
        },
      );
    };
    pull();
    const id = window.setInterval(pull, CLOCK_MS);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [options.attemptId]);

  useEffect(() => {
    const attemptId = options.attemptId;
    if (!attemptId || options.sessionEpoch == null) return;
    let stopped = false;
    const beat = () => {
      const current = optionsRef.current;
      if (current.sessionEpoch == null) return;
      const online = typeof navigator === 'undefined' ? true : navigator.onLine;
      const body = heartbeatBody({
        sessionEpoch: current.sessionEpoch,
        section: current.section,
        online,
        autoplayBlocked: current.autoplayBlocked,
        queuePending: current.queuePending,
      });
      void current.transport.heartbeat(attemptId, body).then(
        (clock) => {
          if (stopped) return;
          current.onClock(clock, Date.now());
        },
        (error: unknown) => {
          if (stopped) return;
          if (isTakenOverError(error)) current.onTakenOver();
        },
      );
    };
    beat();
    const id = window.setInterval(beat, HEARTBEAT_MS);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [options.attemptId, options.sessionEpoch]);

  useEffect(() => {
    const attemptId = options.attemptId;
    if (!attemptId || options.sessionEpoch == null) return;
    if (options.playbackPhase !== 'playing' || !options.playing) return;
    let stopped = false;
    const report = () => {
      const current = optionsRef.current;
      if (current.sessionEpoch == null || current.playbackPhase !== 'playing') return;
      const position = current.getAudioPositionMs();
      if (typeof position !== 'number' || !Number.isFinite(position)) return;
      void current.transport
        .reportAudioPosition(attemptId, {
          sessionEpoch: current.sessionEpoch,
          audioPositionMs: Math.round(position),
        })
        .then(
          (result) => {
            if (stopped) return;
            if (typeof result?.audioPositionMs === 'number') {
              current.onAudioPosition?.(result.audioPositionMs);
            }
          },
          (error: unknown) => {
            if (stopped) return;
            if (isTakenOverError(error)) current.onTakenOver();
          },
        );
    };
    report();
    const id = window.setInterval(report, POSITION_MS);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [options.attemptId, options.sessionEpoch, options.playbackPhase, options.playing]);
}
