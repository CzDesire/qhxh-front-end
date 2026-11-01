/*
 * PCM capture worklet for the live IELTS speaking room.
 *
 * The AudioWorklet runs on the audio thread and receives 128-frame Float32
 * blocks. We resample linearly from the context sample rate (normally 48 kHz)
 * to 16 kHz, convert to signed 16-bit little-endian, and post one ArrayBuffer
 * per 320 samples (20 ms / 640 bytes), matching contract §8.6.
 */
class PcmWorklet extends AudioWorkletProcessor {
  constructor() {
    super();
    this.targetRate = 16000;
    this.step = sampleRate / this.targetRate;
    // Leftover source samples and a fractional cursor keep resampling continuous
    // across process() calls.
    this.source = new Float32Array(0);
    this.cursor = 0;
    this.frame = new Int16Array(320);
    this.frameIndex = 0;
  }

  process(inputs) {
    const input = inputs[0] && inputs[0][0];
    if (!input || input.length === 0) return true;

    const merged = new Float32Array(this.source.length + input.length);
    merged.set(this.source, 0);
    merged.set(input, this.source.length);
    this.source = merged;

    while (this.cursor + 1 < this.source.length) {
      const index = Math.floor(this.cursor);
      const fraction = this.cursor - index;
      const sample = this.source[index] * (1 - fraction) + this.source[index + 1] * fraction;
      const clamped = Math.max(-1, Math.min(1, sample));
      this.frame[this.frameIndex] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
      this.frameIndex += 1;
      if (this.frameIndex === this.frame.length) {
        // Copy before transferring: `frame` stays reusable.
        const payload = this.frame.buffer.slice(0);
        this.port.postMessage(payload, [payload]);
        this.frameIndex = 0;
      }
      this.cursor += this.step;
    }

    const consumed = Math.floor(this.cursor);
    if (consumed > 0) {
      this.source = this.source.slice(consumed);
      this.cursor -= consumed;
    }
    return true;
  }
}

registerProcessor('pcm-worklet', PcmWorklet);
