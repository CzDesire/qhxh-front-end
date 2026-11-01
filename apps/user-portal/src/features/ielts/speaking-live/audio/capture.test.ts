import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startMicCapture } from './capture';

class FakeGainNode {
  gain = { value: 1 };
  connect = vi.fn();
  disconnect = vi.fn();
}

class FakeSourceNode {
  connect = vi.fn();
  disconnect = vi.fn();
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  state: 'suspended' | 'running' | 'closed' = 'suspended';
  destination = {};
  audioWorklet: { addModule: (url: string) => Promise<void> } = {
    addModule: vi.fn(async () => undefined),
  };
  createMediaStreamSource = vi.fn(() => new FakeSourceNode());
  createGain = vi.fn(() => new FakeGainNode());
  resume = vi.fn(async () => {
    this.state = 'running';
  });
  close = vi.fn(async () => {
    this.state = 'closed';
  });

  constructor(public options?: AudioContextOptions) {
    FakeAudioContext.instances.push(this);
  }
}

class FakeAudioWorkletNode {
  static instances: FakeAudioWorkletNode[] = [];
  port = { onmessage: null as ((event: MessageEvent) => void) | null };
  connect = vi.fn();
  disconnect = vi.fn();

  constructor(
    public context: FakeAudioContext,
    public name: string,
    public options?: AudioWorkletNodeOptions,
  ) {
    FakeAudioWorkletNode.instances.push(this);
  }
}

function fakeStream() {
  const track = { stop: vi.fn() };
  const stream = {
    getTracks: () => [track],
    getAudioTracks: () => [track],
  } as unknown as MediaStream;
  return { stream, track };
}

describe('startMicCapture', () => {
  const originalMediaDevices = navigator.mediaDevices;
  let getUserMedia: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    FakeAudioContext.instances = [];
    FakeAudioWorkletNode.instances = [];
    getUserMedia = vi.fn();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('AudioWorkletNode', FakeAudioWorkletNode);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    });
  });

  it('opens the mic with the contract constraints and posts worklet chunks', async () => {
    const { stream, track } = fakeStream();
    getUserMedia.mockResolvedValue(stream);
    const chunks: ArrayBuffer[] = [];

    const capture = await startMicCapture((pcm) => chunks.push(pcm));

    expect(getUserMedia).toHaveBeenCalledWith({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
    });
    const context = FakeAudioContext.instances[0];
    expect(context.options).toEqual({ sampleRate: 48_000 });
    expect(context.audioWorklet.addModule).toHaveBeenCalledWith('/pcm-worklet.js');
    expect(context.resume).toHaveBeenCalled();

    const node = FakeAudioWorkletNode.instances[0];
    expect(node.name).toBe('pcm-worklet');
    expect(node.options?.numberOfInputs).toBe(1);
    expect(node.options?.numberOfOutputs).toBe(1);

    const frame = new ArrayBuffer(640);
    node.port.onmessage?.({ data: frame } as MessageEvent);
    expect(chunks).toEqual([frame]);

    // mute uses gain 0/1 and never stops the track.
    const inputGain = context.createGain.mock.results[0].value as FakeGainNode;
    capture.mute(true);
    expect(inputGain.gain.value).toBe(0);
    capture.mute(false);
    expect(inputGain.gain.value).toBe(1);
    expect(track.stop).not.toHaveBeenCalled();

    await capture.stop();
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(context.close).toHaveBeenCalledTimes(1);
    expect(node.disconnect).toHaveBeenCalled();
  });

  it('reuses a page-owned AudioContext without closing it', async () => {
    const { stream, track } = fakeStream();
    getUserMedia.mockResolvedValue(stream);
    const external = new FakeAudioContext();
    FakeAudioContext.instances = [];

    const capture = await startMicCapture(() => undefined, external as unknown as AudioContext);
    expect(FakeAudioContext.instances).toHaveLength(0);
    expect(external.audioWorklet.addModule).toHaveBeenCalledWith('/pcm-worklet.js');

    await capture.stop();
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(external.close).not.toHaveBeenCalled();
  });

  it('releases the stream and context when getUserMedia fails', async () => {
    getUserMedia.mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
    await expect(startMicCapture(() => undefined)).rejects.toThrow('denied');
    expect(FakeAudioContext.instances).toHaveLength(0);
  });

  it('does not leak the stream when addModule fails', async () => {
    const { stream, track } = fakeStream();
    getUserMedia.mockResolvedValue(stream);
    class FailingAudioContext extends FakeAudioContext {
      constructor(options?: AudioContextOptions) {
        super(options);
        this.audioWorklet = {
          addModule: vi.fn(async () => {
            throw new Error('worklet failed');
          }),
        };
      }
    }
    vi.stubGlobal('AudioContext', FailingAudioContext);
    await expect(startMicCapture(() => undefined)).rejects.toThrow('worklet failed');
    expect(track.stop).toHaveBeenCalledTimes(1);
    const context = FakeAudioContext.instances[0];
    expect(context.close).toHaveBeenCalledTimes(1);
  });
});
