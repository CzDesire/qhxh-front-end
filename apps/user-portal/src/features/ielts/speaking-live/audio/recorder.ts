/**
 * MediaRecorder wrapper for the whole live speaking session (§11.4 / §8.4).
 *
 * It records the same MediaStream that `capture.ts` feeds to the AudioWorklet,
 * so the uploaded file is the candidate-side audio only. The stream stays
 * owned by the capture object; `stop()` here never stops the tracks.
 */
export interface SpeakingRecordingResult {
  blob: Blob;
  durationMs: number;
  mimeType: string;
}

export interface StreamRecorder {
  readonly mimeType: string;
  readonly state: RecordingState;
  stop(): Promise<SpeakingRecordingResult | null>;
}

const PREFERRED_MIME = 'audio/webm;codecs=opus';

function pickMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  try {
    if (
      typeof MediaRecorder.isTypeSupported === 'function' &&
      MediaRecorder.isTypeSupported(PREFERRED_MIME)
    ) {
      return PREFERRED_MIME;
    }
  } catch {
    // Fall back to the browser default (Safari uses audio/mp4).
  }
  return '';
}

export function recordingSupported(): boolean {
  return typeof MediaRecorder !== 'undefined' && typeof MediaStream !== 'undefined';
}

export function startRecording(stream: MediaStream): StreamRecorder {
  if (!recordingSupported()) {
    throw new Error('当前浏览器不支持录音，请使用 Chrome 或 Edge。');
  }

  const mimeType = pickMimeType();
  let recorder: MediaRecorder;
  try {
    recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  } catch {
    // Some browsers expose the constructor but reject the preferred codec.
    recorder = new MediaRecorder(stream);
  }

  const chunks: BlobPart[] = [];
  const startedAt = Date.now();
  let stopPromise: Promise<SpeakingRecordingResult | null> | null = null;
  let finished = false;

  const type = recorder.mimeType || mimeType || 'audio/webm';

  const finish = (resolve: (value: SpeakingRecordingResult | null) => void) => {
    if (finished) return;
    finished = true;
    const durationMs = Math.max(0, Date.now() - startedAt);
    resolve({
      blob: new Blob(chunks, { type }),
      durationMs,
      mimeType: type,
    });
  };

  recorder.ondataavailable = (event: BlobEvent) => {
    if (event.data && event.data.size > 0) chunks.push(event.data);
  };

  recorder.start(1_000);

  return {
    mimeType: type,
    get state() {
      return recorder.state;
    },
    stop() {
      if (stopPromise) return stopPromise;
      stopPromise = new Promise<SpeakingRecordingResult | null>((resolve) => {
        if (recorder.state === 'inactive') {
          finished = true;
          resolve(null);
          return;
        }
        recorder.onstop = () => finish(resolve);
        try {
          recorder.stop();
        } catch {
          finished = true;
          resolve(null);
        }
      });
      return stopPromise;
    },
  };
}
