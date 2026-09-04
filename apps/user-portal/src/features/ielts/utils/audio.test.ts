import { describe, expect, it } from 'vitest';
import { lockAudioTrack } from './audio';

describe('lockAudioTrack', () => {
  it('keeps the first signed URL when switching parts of the same file', () => {
    const part1 = 'https://oss.example/ielts/t1.mp3?Expires=1&Signature=aaa';
    const part2 = 'https://oss.example/ielts/t1.mp3?Expires=2&Signature=bbb';
    const locked = lockAudioTrack(null, part1);
    const next = lockAudioTrack(locked, part2);
    expect(next).toBe(locked);
    expect(next?.src).toBe(part1);
  });

  it('replaces the track when the audio file actually changes', () => {
    const locked = lockAudioTrack(null, 'https://oss.example/t1.mp3?sig=1');
    const next = lockAudioTrack(locked, 'https://oss.example/t2.mp3?sig=2');
    expect(next?.src).toBe('https://oss.example/t2.mp3?sig=2');
    expect(next?.identity).not.toBe(locked?.identity);
  });

  it('keeps the current track if the incoming part has no audio yet', () => {
    const locked = lockAudioTrack(null, 'https://oss.example/t1.mp3');
    expect(lockAudioTrack(locked, undefined)).toBe(locked);
  });
});
