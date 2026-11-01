/**
 * PCM24 player for examiner audio (§11.4).
 *
 * The server sends 24 kHz signed 16-bit little-endian mono frames. Frames are
 * decoded synchronously, scheduled back-to-back on a dedicated AudioContext,
 * and the first frame waits for a small jitter buffer (120 ms).
 */
export const PCM_PREBUFFER_SECONDS = 0.12;
export const EXAMINER_SAMPLE_RATE = 24_000;

interface ScheduledSource {
  source: AudioBufferSourceNode;
}

export class PcmPlayer {
  private readonly sources = new Set<ScheduledSource>();
  private nextStartAt = 0;

  constructor(private readonly ctx: AudioContext) {}

  /** Queue one 24 kHz Int16LE frame. Safe to call with an empty buffer. */
  push(pcm: ArrayBuffer): void {
    const sampleCount = Math.floor(pcm.byteLength / 2);
    if (sampleCount <= 0) return;

    const buffer = this.ctx.createBuffer(1, sampleCount, EXAMINER_SAMPLE_RATE);
    const channel = buffer.getChannelData(0);
    const view = new DataView(pcm);
    for (let i = 0; i < sampleCount; i += 1) {
      channel[i] = view.getInt16(i * 2, true) / 32768;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.ctx.destination);

    const now = this.ctx.currentTime;
    // A late frame after a queue underrun gets the jitter buffer again instead
    // of starting in the past (which would drop audio).
    const startAt = Math.max(
      this.nextStartAt > now ? this.nextStartAt : now + PCM_PREBUFFER_SECONDS,
      now + PCM_PREBUFFER_SECONDS,
    );
    source.start(startAt);
    this.nextStartAt = startAt + buffer.duration;

    const entry: ScheduledSource = { source };
    this.sources.add(entry);
    source.onended = () => {
      this.sources.delete(entry);
      try {
        source.disconnect();
      } catch {
        // Already disconnected by flush().
      }
    };
  }

  get playing(): boolean {
    return this.sources.size > 0;
  }

  /** Stop every queued source and clear the schedule. Safe to call repeatedly. */
  flush(): void {
    for (const entry of this.sources) {
      try {
        entry.source.stop();
      } catch {
        // A source that already ended throws; ignore.
      }
      try {
        entry.source.disconnect();
      } catch {
        // ignore
      }
      entry.source.onended = null;
    }
    this.sources.clear();
    this.nextStartAt = 0;
  }

  close(): void {
    this.flush();
  }
}
