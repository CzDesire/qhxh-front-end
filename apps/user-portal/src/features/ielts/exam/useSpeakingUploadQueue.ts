import { useCallback, useEffect, useRef, useState } from 'react';
import { BusinessError } from '@qhxh/api';
import {
  deleteAudioBlob,
  getAudioBlob,
  isSealedConflict,
  isTakenOverError,
  listAudioBlobs,
} from '@qhxh/ielts-exam';
import { uploadSpeakingAsset } from './api';

export interface SpeakingUploadQueueOptions {
  attemptId: string;
  /** Upload only while the server accepts them (in_progress / upload_wait). */
  enabled: boolean;
  onTakenOver: () => void;
  onSealed: () => void;
}

export interface SpeakingUploadQueue {
  pendingCount: number;
  uploading: boolean;
  error: string | null;
  kick: () => void;
  retry: () => void;
}

const RETRY_MS = 3_000;

/**
 * IndexedDB-backed speaking upload queue.
 * A local blob is deleted only after the server returns `stored`; uploads resume
 * from IndexedDB after a refresh. Failures keep the blob and retry.
 */
export function useSpeakingUploadQueue(options: SpeakingUploadQueueOptions): SpeakingUploadQueue {
  const { attemptId, enabled } = options;
  const [pendingCount, setPendingCount] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const onTakenOverRef = useRef(options.onTakenOver);
  onTakenOverRef.current = options.onTakenOver;
  const onSealedRef = useRef(options.onSealed);
  onSealedRef.current = options.onSealed;

  const runningRef = useRef(false);
  const disposedRef = useRef(false);
  const retryTimerRef = useRef<number | null>(null);

  const clearRetry = useCallback(() => {
    if (retryTimerRef.current != null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const refreshPending = useCallback(async () => {
    try {
      const rows = await listAudioBlobs(attemptId);
      if (!disposedRef.current) setPendingCount(rows.length);
      return rows;
    } catch {
      return [];
    }
  }, [attemptId]);

  const runRef = useRef<() => Promise<void>>(async () => {});
  const scheduleRetryRef = useRef<() => void>(() => {});

  const run = useCallback(async () => {
    if (runningRef.current || disposedRef.current || !enabledRef.current) return;
    runningRef.current = true;
    setUploading(true);
    try {
      const rows = await listAudioBlobs(attemptId);
      if (disposedRef.current) return;
      setPendingCount(rows.length);
      for (const row of rows) {
        if (disposedRef.current || !enabledRef.current) return;
        try {
          await uploadSpeakingAsset(attemptId, row.questionId, row.durationMs, row.blob);
          const current = await getAudioBlob(attemptId, row.questionId);
          if (!current || current.createdAt === row.createdAt) {
            await deleteAudioBlob(attemptId, row.questionId);
          }
          if (!disposedRef.current) {
            setPendingCount((value) => Math.max(0, value - 1));
            setError(null);
          }
        } catch (caught) {
          if (isTakenOverError(caught)) {
            onTakenOverRef.current();
            return;
          }
          if (isSealedConflict(caught)) {
            await deleteAudioBlob(attemptId, row.questionId).catch(() => undefined);
            if (!disposedRef.current) setError('本场已封存，未上传的录音已停止保存。');
            onSealedRef.current();
            return;
          }
          if (!disposedRef.current) {
            setError(caught instanceof BusinessError ? caught.message : '录音保存中，正在重试…');
          }
          scheduleRetryRef.current();
          return;
        }
      }
    } catch {
      if (!disposedRef.current) setError('录音保存中，正在重试…');
      scheduleRetryRef.current();
    } finally {
      runningRef.current = false;
      if (!disposedRef.current) {
        setUploading(false);
        await refreshPending();
      }
    }
  }, [attemptId, refreshPending]);

  runRef.current = run;

  const scheduleRetry = useCallback(() => {
    if (retryTimerRef.current != null || disposedRef.current) return;
    retryTimerRef.current = window.setTimeout(() => {
      retryTimerRef.current = null;
      void runRef.current();
    }, RETRY_MS);
  }, []);
  scheduleRetryRef.current = scheduleRetry;

  const kick = useCallback(() => {
    clearRetry();
    void runRef.current();
  }, [clearRetry]);

  const retry = useCallback(() => {
    setError(null);
    clearRetry();
    void runRef.current();
  }, [clearRetry]);

  useEffect(() => {
    disposedRef.current = false;
    void refreshPending();
    return () => {
      disposedRef.current = true;
      clearRetry();
    };
  }, [attemptId, clearRetry, refreshPending]);

  useEffect(() => {
    if (!enabled) return;
    void runRef.current();
    const onOnline = () => {
      clearRetry();
      void runRef.current();
    };
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('online', onOnline);
    };
  }, [enabled, clearRetry]);

  return { pendingCount, uploading, error, kick, retry };
}
