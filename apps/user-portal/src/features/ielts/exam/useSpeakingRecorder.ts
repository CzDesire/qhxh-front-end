import { useCallback, useEffect, useRef, useState } from 'react';
import { putAudioBlob } from '@qhxh/ielts-exam';
import { pickSpeakingMimeType } from './speaking';

export interface SpeakingRecording {
  blob: Blob;
  durationMs: number;
  mimeType: string;
  /** True only when an exam recording reached IndexedDB. Test recordings are false. */
  saved: boolean;
}

export interface SpeakingSavedRecording {
  questionId: string;
  durationMs: number;
  createdAt: number;
}

export type SpeakingMicPermission = 'unknown' | 'granted' | 'denied' | 'unsupported';

type RecorderMode = 'exam' | 'test';

export interface SpeakingRecorder {
  supported: boolean;
  permission: SpeakingMicPermission;
  recording: boolean;
  starting: boolean;
  error: string | null;
  lastSaved: SpeakingSavedRecording | null;
  ensurePermission: () => Promise<boolean>;
  start: (questionId: string) => Promise<boolean>;
  stop: () => Promise<SpeakingRecording | null>;
  startTest: () => Promise<boolean>;
  stopTest: () => Promise<SpeakingRecording | null>;
  /** Stop without persisting. Used on takeover/sealed, where the blob must not leak. */
  cancel: () => void;
  /** Stop, discard, and release the microphone. Idempotent. */
  release: () => void;
  clearError: () => void;
}

function recorderAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.MediaRecorder === 'function' &&
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === 'function'
  );
}

function permissionMessage(error: unknown): string {
  const name = (error as { name?: string } | null)?.name;
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return '无法使用麦克风。请在浏览器地址栏允许麦克风权限后重试。';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return '未检测到麦克风，请连接麦克风后重试。';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return '麦克风被其他程序占用，请关闭后重试。';
  }
  return '麦克风启动失败，请重试。';
}

/**
 * MediaRecorder wrapper for the speaking room.
 * Stop always persists an exam recording into IndexedDB before resolving; a
 * test recording never touches the formal store.
 */
export function useSpeakingRecorder(attemptId: string): SpeakingRecorder {
  const supported = recorderAvailable();
  const [permission, setPermission] = useState<SpeakingMicPermission>(
    supported ? 'unknown' : 'unsupported',
  );
  const [recording, setRecording] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSaved, setLastSaved] = useState<SpeakingSavedRecording | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startedAtRef = useRef(0);
  const modeRef = useRef<RecorderMode>('exam');
  const questionRef = useRef<string | null>(null);
  const startingRef = useRef(false);
  const discardRef = useRef(false);
  const stopResolveRef = useRef<((result: SpeakingRecording | null) => void) | null>(null);

  const getStream = useCallback(async (): Promise<MediaStream | null> => {
    const current = streamRef.current;
    if (current && current.getAudioTracks().some((track) => track.readyState === 'live')) {
      return current;
    }
    if (!recorderAvailable()) {
      setPermission('unsupported');
      setError('当前浏览器不支持录音，请使用 Chrome 或 Edge。');
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setPermission('granted');
      return stream;
    } catch (caught) {
      setPermission('denied');
      setError(permissionMessage(caught));
      return null;
    }
  }, []);

  const ensurePermission = useCallback(async (): Promise<boolean> => {
    if (permission === 'granted' && streamRef.current) return true;
    const stream = await getStream();
    return stream != null;
  }, [getStream, permission]);

  const finalize = useCallback(
    async (mode: RecorderMode, questionId: string | null, mimeType: string) => {
      const durationMs = Math.max(0, Date.now() - startedAtRef.current);
      const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
      const discard = discardRef.current;
      discardRef.current = false;
      chunksRef.current = [];
      recorderRef.current = null;
      modeRef.current = 'exam';
      questionRef.current = null;
      setRecording(false);
      setStarting(false);

      const result: SpeakingRecording = {
        blob,
        durationMs,
        mimeType: mimeType || blob.type || 'audio/webm',
        saved: false,
      };

      if (!discard && mode === 'exam' && questionId) {
        if (blob.size <= 0) {
          setError('没有录到声音，请检查麦克风后重试。');
        } else {
          const createdAt = Date.now();
          try {
            await putAudioBlob({
              attemptId,
              questionId,
              blob,
              durationMs,
              createdAt,
            });
            result.saved = true;
            setLastSaved({ questionId, durationMs, createdAt });
            setError(null);
          } catch {
            setError('录音暂存失败，请检查浏览器存储空间后重试。');
          }
        }
      }

      const resolve = stopResolveRef.current;
      stopResolveRef.current = null;
      resolve?.(result);
    },
    [attemptId],
  );

  const startInternal = useCallback(
    async (mode: RecorderMode, questionId: string | null): Promise<boolean> => {
      if (startingRef.current || recorderRef.current) return false;
      if (!recorderAvailable()) {
        setPermission('unsupported');
        setError('当前浏览器不支持录音，请使用 Chrome 或 Edge。');
        return false;
      }
      startingRef.current = true;
      discardRef.current = false;
      setStarting(true);
      setError(null);
      try {
        const stream = await getStream();
        if (!stream) return false;
        const Ctor = window.MediaRecorder;
        const isSupported =
          typeof Ctor.isTypeSupported === 'function'
            ? (mimeType: string) => Ctor.isTypeSupported(mimeType)
            : null;
        const mimeType = pickSpeakingMimeType(isSupported);
        let recorder: MediaRecorder;
        try {
          recorder = mimeType ? new Ctor(stream, { mimeType }) : new Ctor(stream);
        } catch {
          recorder = new Ctor(stream);
        }
        chunksRef.current = [];
        startedAtRef.current = Date.now();
        modeRef.current = mode;
        questionRef.current = questionId;
        recorder.ondataavailable = (event: BlobEvent) => {
          if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
        };
        recorder.onerror = () => {
          setError('录音中断，请重试。');
          try {
            if (recorder.state !== 'inactive') recorder.stop();
          } catch {
            // The onstop handler still finalizes what was captured.
          }
        };
        recorder.onstop = () => {
          const savedMode = modeRef.current;
          const savedQuestion = questionRef.current;
          const type = recorder.mimeType || mimeType || 'audio/webm';
          void finalize(savedMode, savedQuestion, type);
        };
        recorderRef.current = recorder;
        recorder.start(1000);
        setRecording(true);
        return true;
      } catch {
        setError('录音启动失败，请重试。');
        return false;
      } finally {
        startingRef.current = false;
        setStarting(false);
      }
    },
    [finalize, getStream],
  );

  const start = useCallback(
    (questionId: string) => startInternal('exam', questionId),
    [startInternal],
  );

  const stopInternal = useCallback(async (): Promise<SpeakingRecording | null> => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === 'inactive') return null;
    return new Promise<SpeakingRecording | null>((resolve) => {
      stopResolveRef.current = resolve;
      try {
        recorder.stop();
      } catch {
        stopResolveRef.current = null;
        resolve(null);
      }
    });
  }, []);

  const startTest = useCallback(() => startInternal('test', null), [startInternal]);

  const cancel = useCallback(() => {
    // Set the flag even when the recorder looks inactive: an `onstop` finalize
    // from an error/auto-stop may still be pending, and that blob must not leak
    // into the shared IndexedDB store.
    discardRef.current = true;
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;
    try {
      recorder.stop();
    } catch {
      // No stop event will fire; start() resets the flag.
    }
  }, []);

  const release = useCallback(() => {
    cancel();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setRecording(false);
    setStarting(false);
  }, [cancel]);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    return () => {
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // ignore: the stream is released below.
        }
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      recorderRef.current = null;
    };
  }, []);

  return {
    supported,
    permission,
    recording,
    starting,
    error,
    lastSaved,
    ensurePermission,
    start,
    stop: stopInternal,
    startTest,
    stopTest: stopInternal,
    cancel,
    release,
    clearError,
  };
}
