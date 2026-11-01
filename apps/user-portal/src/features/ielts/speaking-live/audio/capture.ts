/**
 * Microphone → AudioWorklet PCM capture for the live speaking room (§11.4).
 *
 * The worklet (public/pcm-worklet.js) only posts `port` messages; it is wired
 * into the graph through a zero-gain node so the audio thread keeps pulling
 * without playing the candidate's own voice back to them.
 */
export interface MicCapture {
  readonly stream: MediaStream;
  /** Gain 0/1. Does not stop the tracks, so the channel stays alive. */
  mute(muted: boolean): void;
  stop(): Promise<void>;
}

type AudioContextCtor = typeof AudioContext;

function audioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const legacy = (window as unknown as { webkitAudioContext?: AudioContextCtor })
    .webkitAudioContext;
  return window.AudioContext ?? legacy ?? null;
}

export function micCaptureSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === 'function' &&
    audioContextCtor() != null &&
    typeof AudioWorkletNode !== 'undefined'
  );
}

function stopStream(stream: MediaStream | null): void {
  if (!stream) return;
  try {
    stream.getTracks().forEach((track) => track.stop());
  } catch {
    // Already stopped.
  }
}

const loadedContexts = new WeakSet<AudioContext>();

/**
 * `sharedContext` lets the page reuse an AudioContext that was created inside
 * the consent click (iOS Safari gesture rule). A shared context is never
 * closed here; the page owns its lifetime.
 */
export async function startMicCapture(
  onChunk: (pcm: ArrayBuffer) => void,
  sharedContext?: AudioContext,
): Promise<MicCapture> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    throw new Error('当前浏览器不支持麦克风采集，请使用 Chrome 或 Edge。');
  }
  if (!sharedContext && !audioContextCtor()) {
    throw new Error('当前浏览器不支持实时音频处理，请使用 Chrome 或 Edge。');
  }
  if (typeof AudioWorkletNode === 'undefined') {
    throw new Error('当前浏览器不支持 AudioWorklet，请升级浏览器后重试。');
  }

  const ownsContext = !sharedContext;
  let stream: MediaStream | null = null;
  let context: AudioContext | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let inputGain: GainNode | null = null;
  let worklet: AudioWorkletNode | null = null;
  let sink: GainNode | null = null;
  let stopped = false;

  const disconnect = (node: AudioNode | null) => {
    if (!node) return;
    try {
      node.disconnect();
    } catch {
      // The graph may already be torn down.
    }
  };

  const cleanup = async () => {
    stopped = true;
    if (worklet) {
      worklet.port.onmessage = null;
      disconnect(worklet);
      worklet = null;
    }
    disconnect(sink);
    sink = null;
    disconnect(inputGain);
    inputGain = null;
    disconnect(source);
    source = null;
    stopStream(stream);
    stream = null;
    if (context) {
      const current = context;
      context = null;
      if (ownsContext) {
        try {
          await current.close();
        } catch {
          // Already closed.
        }
      }
    }
  };

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
    });
    if (stopped) {
      stopStream(stream);
      throw new Error('麦克风采集已取消。');
    }

    if (sharedContext) {
      context = sharedContext;
    } else {
      const Ctor = audioContextCtor();
      if (!Ctor) throw new Error('当前浏览器不支持实时音频处理，请使用 Chrome 或 Edge。');
      context = new Ctor({ sampleRate: 48_000 });
    }
    if (!context.audioWorklet || typeof context.audioWorklet.addModule !== 'function') {
      throw new Error('当前浏览器不支持实时音频处理，请使用 Chrome 或 Edge。');
    }
    if (!loadedContexts.has(context)) {
      await context.audioWorklet.addModule('/pcm-worklet.js');
      loadedContexts.add(context);
    }

    source = context.createMediaStreamSource(stream);
    inputGain = context.createGain();
    inputGain.gain.value = 1;
    worklet = new AudioWorkletNode(context, 'pcm-worklet', {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      outputChannelCount: [1],
    });
    sink = context.createGain();
    sink.gain.value = 0;

    source.connect(inputGain);
    inputGain.connect(worklet);
    worklet.connect(sink);
    sink.connect(context.destination);

    worklet.port.onmessage = (event: MessageEvent) => {
      if (stopped) return;
      const payload: unknown = event.data;
      if (payload instanceof ArrayBuffer) onChunk(payload);
    };

    if (context.state === 'suspended') await context.resume();

    const currentContext = context;
    const currentWorklet = worklet;
    return {
      stream,
      mute(muted: boolean) {
        if (!inputGain) return;
        inputGain.gain.value = muted ? 0 : 1;
      },
      async stop() {
        if (stopped) return;
        worklet = currentWorklet;
        context = currentContext;
        await cleanup();
      },
    };
  } catch (error) {
    await cleanup();
    throw error;
  }
}
