import { describe, expect, it } from 'vitest';
import { audioSourceIdentity, audioSourcesIdentity } from './audio-source';

describe('audioSourceIdentity', () => {
  it('strips OSS signature query so the same file stays the same source', () => {
    const a =
      'https://qhxhdemo.oss-cn-beijing.aliyuncs.com/ielts/listening/os24/t1.mp3?Expires=100&Signature=aaa';
    const b =
      'https://qhxhdemo.oss-cn-beijing.aliyuncs.com/ielts/listening/os24/t1.mp3?Expires=200&Signature=bbb';
    expect(audioSourceIdentity(a)).toBe(audioSourceIdentity(b));
    expect(audioSourceIdentity(a)).toBe(
      'https://qhxhdemo.oss-cn-beijing.aliyuncs.com/ielts/listening/os24/t1.mp3',
    );
  });

  it('treats different files as different sources', () => {
    const a = 'https://cdn.example/t1.mp3?sig=1';
    const b = 'https://cdn.example/t2.mp3?sig=1';
    expect(audioSourceIdentity(a)).not.toBe(audioSourceIdentity(b));
  });

  it('handles relative object keys', () => {
    expect(audioSourceIdentity('ielts/listening/os24/t1.mp3')).toBe(
      audioSourceIdentity('ielts/listening/os24/t1.mp3?Expires=1'),
    );
  });

  it('joins multiple sources by identity', () => {
    expect(
      audioSourcesIdentity(['https://cdn.example/a.mp3?sig=1', 'https://cdn.example/a.webm?sig=2']),
    ).toBe(
      audioSourcesIdentity(['https://cdn.example/a.mp3?sig=9', 'https://cdn.example/a.webm?sig=8']),
    );
  });
});
