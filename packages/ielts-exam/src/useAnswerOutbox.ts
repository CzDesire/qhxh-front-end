import { useCallback, useEffect, useRef, useState } from 'react';
import type { AnswerSnapshot } from './answerSnapshot';
import {
  clearAttemptQueue,
  deleteThrough,
  enqueueAnswer,
  listPending,
  putAnswer,
  type OutboxRecord,
} from './outbox';
import { businessCode, isSealedConflict, isTakenOverError } from './takenOver';
import type { AnswerPatch, AnswerSaveResult, ExamSaveState } from './types';

const DEBOUNCE_MS = 2000;
const MAX_WAIT_MS = 2000;

export interface AnswerOutboxTransport {
  postAnswers: (attemptId: string, body: AnswerPatch) => Promise<AnswerSaveResult>;
}

export interface AnswerOutboxOptions {
  attemptId: string;
  sessionEpoch: number | null;
  sealed: boolean;
  transport: AnswerOutboxTransport;
  onSaveState?: (saveState: ExamSaveState) => void;
  onTakenOver: () => void;
  onSealed: () => void;
}

export interface AnswerOutbox {
  saveState: ExamSaveState;
  queuePending: boolean;
  noteChange: (snapshot: AnswerSnapshot) => void;
}

function snapshotOf(record: OutboxRecord): AnswerSnapshot {
  return {
    answers: record.answers,
    highlights: record.highlights,
    notes: record.notes,
    flags: record.flags,
    part2Notes: record.part2Notes,
  };
}

/** Debounce 2s with maxWait 2s. Failed posts stay in IndexedDB. */
export function useAnswerOutbox(options: AnswerOutboxOptions): AnswerOutbox {
  const [saveState, setSaveState] = useState<ExamSaveState>(options.sealed ? 'sealed' : 'saved');
  const [queuePending, setQueuePending] = useState(false);
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const sealedRef = useRef(options.sealed);
  sealedRef.current = options.sealed;
  const mountedRef = useRef(true);
  const flushingRef = useRef(false);
  const dirtyRef = useRef(false);
  const retriesRef = useRef(0);
  const waitRef = useRef<number | null>(null);
  const maxRef = useRef<number | null>(null);
  const flushRef = useRef<() => Promise<void>>(async () => {});
  const scheduleRef = useRef<() => void>(() => {});

  const publish = (next: ExamSaveState) => {
    if (mountedRef.current) setSaveState(next);
    optionsRef.current.onSaveState?.(next);
  };

  const clearTimers = () => {
    if (waitRef.current != null) window.clearTimeout(waitRef.current);
    if (maxRef.current != null) window.clearTimeout(maxRef.current);
    waitRef.current = null;
    maxRef.current = null;
  };

  scheduleRef.current = () => {
    if (sealedRef.current) return;
    if (waitRef.current != null) window.clearTimeout(waitRef.current);
    waitRef.current = window.setTimeout(() => {
      waitRef.current = null;
      if (maxRef.current != null) window.clearTimeout(maxRef.current);
      maxRef.current = null;
      void flushRef.current();
    }, DEBOUNCE_MS);
    if (maxRef.current == null) {
      maxRef.current = window.setTimeout(() => {
        maxRef.current = null;
        if (waitRef.current != null) window.clearTimeout(waitRef.current);
        waitRef.current = null;
        void flushRef.current();
      }, MAX_WAIT_MS);
    }
  };

  flushRef.current = async () => {
    if (sealedRef.current) return;
    if (flushingRef.current) {
      dirtyRef.current = true;
      return;
    }
    const attemptId = optionsRef.current.attemptId;
    const epoch = optionsRef.current.sessionEpoch;
    if (!attemptId || epoch == null) return;
    flushingRef.current = true;
    try {
      const pending = await listPending(attemptId);
      if (sealedRef.current) return;
      if (pending.length === 0) {
        if (mountedRef.current) setQueuePending(false);
        if (!sealedRef.current) publish('saved');
        retriesRef.current = 0;
        return;
      }
      const latest = pending[pending.length - 1];
      if (!latest) return;
      const result = await optionsRef.current.transport.postAnswers(attemptId, {
        sessionEpoch: epoch,
        clientSeq: latest.clientSeq,
        answers: latest.answers,
        highlights: latest.highlights,
        notes: latest.notes,
        flags: latest.flags,
        part2Notes: latest.part2Notes,
      });
      if (result.sealed || sealedRef.current) {
        await clearAttemptQueue(attemptId);
        sealedRef.current = true;
        if (mountedRef.current) setQueuePending(false);
        publish('sealed');
        optionsRef.current.onSealed();
        return;
      }
      if (result.ignored && latest.clientSeq <= result.clientSeq) {
        await deleteThrough(attemptId, latest.clientSeq);
        if (retriesRef.current < 3 && !sealedRef.current) {
          retriesRef.current += 1;
          await putAnswer({
            ...snapshotOf(latest),
            attemptId,
            sessionEpoch: epoch,
            clientSeq: result.clientSeq + 1,
          });
          dirtyRef.current = true;
        }
        return;
      }
      retriesRef.current = 0;
      await deleteThrough(attemptId, Math.max(latest.clientSeq, result.clientSeq));
      if (sealedRef.current) {
        await clearAttemptQueue(attemptId);
        if (mountedRef.current) setQueuePending(false);
        publish('sealed');
        optionsRef.current.onSealed();
        return;
      }
      const left = await listPending(attemptId);
      if (mountedRef.current) setQueuePending(left.length > 0);
      if (left.length === 0) publish('saved');
      else dirtyRef.current = true;
    } catch (error) {
      if (isTakenOverError(error)) {
        optionsRef.current.onTakenOver();
        return;
      }
      if (isSealedConflict(error)) {
        await clearAttemptQueue(optionsRef.current.attemptId);
        sealedRef.current = true;
        if (mountedRef.current) setQueuePending(false);
        publish('sealed');
        optionsRef.current.onSealed();
        return;
      }
      const code = businessCode(error);
      if (mountedRef.current) setQueuePending(true);
      publish('pending');
      if (code === 40908 || code === 41001) return;
      dirtyRef.current = true;
    } finally {
      flushingRef.current = false;
      if (dirtyRef.current && !sealedRef.current) {
        dirtyRef.current = false;
        scheduleRef.current();
      }
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimers();
    };
  }, []);

  useEffect(() => {
    if (!options.sealed) return;
    sealedRef.current = true;
    clearTimers();
    const attemptId = options.attemptId;
    void clearAttemptQueue(attemptId).then(() => {
      if (mountedRef.current) setQueuePending(false);
      publish('sealed');
    });
    // publish closes over the latest refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.sealed, options.attemptId]);

  useEffect(() => {
    if (sealedRef.current || options.sessionEpoch == null) return;
    scheduleRef.current();
  }, [options.sessionEpoch, options.attemptId]);

  useEffect(() => {
    if (sealedRef.current) return;
    let cancelled = false;
    void listPending(options.attemptId)
      .then((rows) => {
        if (cancelled || sealedRef.current) return;
        if (rows.length > 0) {
          setQueuePending(true);
          publish('pending');
          scheduleRef.current();
        }
      })
      .catch(() => {
        /* IndexedDB unread: the next edit enqueues again. */
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.attemptId]);

  const noteChange = useCallback((snapshot: AnswerSnapshot) => {
    if (sealedRef.current) return;
    const attemptId = optionsRef.current.attemptId;
    const epoch = optionsRef.current.sessionEpoch ?? 0;
    if (mountedRef.current) {
      setQueuePending(true);
      setSaveState('pending');
    }
    optionsRef.current.onSaveState?.('pending');
    void enqueueAnswer(attemptId, epoch, snapshot)
      .then(() => {
        scheduleRef.current();
      })
      .catch(() => {
        if (mountedRef.current) setSaveState('pending');
        optionsRef.current.onSaveState?.('pending');
      });
  }, []);

  return { saveState, queuePending, noteChange };
}
