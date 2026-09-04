import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';

const { instances, FakeHowl } = vi.hoisted(() => {
  const instances: Array<{ unloaded: boolean }> = [];
  class FakeHowl {
    playingFlag = false;
    unloaded = false;
    constructor(_opts: { src: string[] }) {
      instances.push(this);
    }
    play() {
      this.playingFlag = true;
    }
    pause() {
      this.playingFlag = false;
    }
    unload() {
      this.unloaded = true;
      this.playingFlag = false;
    }
    playing() {
      return this.playingFlag;
    }
    seek() {
      return 0;
    }
    duration() {
      return 100;
    }
    rate() {}
    volume() {}
    state() {
      return 'loaded';
    }
  }
  return { instances, FakeHowl };
});

vi.mock('howler', () => ({ Howl: FakeHowl }));

import { AudioPlayer } from './audio-player';

afterEach(() => {
  cleanup();
  instances.length = 0;
});

describe('AudioPlayer source identity', () => {
  it('does not recreate Howl when only the signed query string changes', () => {
    const { rerender } = render(
      <AudioPlayer src="https://oss.example/t1.mp3?Expires=1&Signature=aaa" />,
    );
    expect(instances).toHaveLength(1);
    rerender(<AudioPlayer src="https://oss.example/t1.mp3?Expires=2&Signature=bbb" />);
    expect(instances).toHaveLength(1);
    expect(instances[0].unloaded).toBe(false);
  });

  it('recreates Howl when the audio file changes', () => {
    const { rerender } = render(<AudioPlayer src="https://oss.example/t1.mp3?sig=1" />);
    expect(instances).toHaveLength(1);
    rerender(<AudioPlayer src="https://oss.example/t2.mp3?sig=2" />);
    expect(instances).toHaveLength(2);
    expect(instances[0].unloaded).toBe(true);
  });
});
