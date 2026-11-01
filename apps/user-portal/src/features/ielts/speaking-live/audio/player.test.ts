import { describe, expect, it, vi } from 'vitest';
import { PCM_PREBUFFER_SECONDS, PcmPlayer } from './player';

interface FakeSource {
  buffer: AudioBuffer | null;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  onended: (() => void) | null;
}

function fakeContext() {
  const sources: FakeSource[] = [];
  const context = {
    currentTime: 0,
    destination: {},
    createBuffer: vi.fn((_channels: number, length: number, sampleRate: number) => {
      const data = new Float32Array(length);
      return {
        duration: length / sampleRate,
        getChannelData: () => data,
      };
    }),
    createBufferSource: vi.fn(() => {
      const source: FakeSource = {
        buffer: null,
        start: vi.fn(),
        stop: vi.fn(),
        connect: vi.fn(),
        disconnect: vi.fn(),
        onended: null,
      };
      sources.push(source);
      return source;
    }),
  };
  return {
    context: context as unknown as AudioContext,
    advance(seconds: number) {
      context.currentTime = seconds;
    },
    sources,
  };
}

function pcm(values: number[]): ArrayBuffer {
  const buffer = new ArrayBuffer(values.length * 2);
  const view = new DataView(buffer);
  values.forEach((value, index) => view.setInt16(index * 2, value, true));
  return buffer;
}

describe('PcmPlayer', () => {
  it('decodes 24k Int16 and queues frames after a 120ms prebuffer', () => {
    const { context, sources } = fakeContext();
    const player = new PcmPlayer(context);

    player.push(pcm([0, 16384, -16384]));
    expect(sources).toHaveLength(1);
    expect(sources[0].start).toHaveBeenCalledWith(PCM_PREBUFFER_SECONDS);
    expect(player.playing).toBe(true);

    player.push(pcm([1, 2, 3]));
    expect(sources).toHaveLength(2);
    // Second frame starts where the first ends, not a second prebuffer later.
    const expected = PCM_PREBUFFER_SECONDS + 3 / 24_000;
    expect(sources[1].start).toHaveBeenCalledWith(expected);
  });

  it('flush stops and clears every queued source', () => {
    const { context, sources } = fakeContext();
    const player = new PcmPlayer(context);
    player.push(pcm([1, 2]));
    player.push(pcm([3, 4]));
    expect(player.playing).toBe(true);

    player.flush();
    expect(player.playing).toBe(false);
    expect(sources[0].stop).toHaveBeenCalled();
    expect(sources[1].stop).toHaveBeenCalled();
    expect(sources[0].onended).toBeNull();
  });

  it('schedules again after an underrun and reports playing until onended', () => {
    const { context, sources, advance } = fakeContext();
    const player = new PcmPlayer(context);
    player.push(pcm([1]));
    const first = sources[0];
    expect(player.playing).toBe(true);
    first.onended?.();
    expect(player.playing).toBe(false);

    advance(5);
    player.push(pcm([2]));
    expect(sources[1].start).toHaveBeenCalledWith(5 + PCM_PREBUFFER_SECONDS);
  });

  it('ignores empty/odd buffers safely', () => {
    const { context, sources } = fakeContext();
    const player = new PcmPlayer(context);
    player.push(new ArrayBuffer(0));
    player.push(new ArrayBuffer(1));
    expect(sources).toHaveLength(0);
    expect(player.playing).toBe(false);
  });
});
