import { describe, expect, it } from 'vitest';
import {
  isRemoteOssUrl,
  OSS_MAX_FILE_BYTES,
  OSS_MULTIPART_THRESHOLD_BYTES,
  shouldUseMultipart,
  toStableOssUrl,
  uploadTimeoutMs,
} from './ossUpload';

describe('toStableOssUrl', () => {
  it('strips presign query so the URL can be stored', () => {
    expect(
      toStableOssUrl(
        'https://qhxhdemo.oss-cn-beijing.aliyuncs.com/course/a.mp4?X-Amz-Expires=120&X-Amz-Signature=abc',
      ),
    ).toBe('https://qhxhdemo.oss-cn-beijing.aliyuncs.com/course/a.mp4');
  });
});

describe('isRemoteOssUrl', () => {
  it('detects Aliyun OSS hosts and ignores local assets', () => {
    expect(isRemoteOssUrl('https://qhxhdemo.oss-cn-beijing.aliyuncs.com/hero/a.jpg')).toBe(true);
    expect(isRemoteOssUrl('/hero-ripple.jpg')).toBe(false);
    expect(isRemoteOssUrl('blob:http://localhost/1')).toBe(false);
  });
});

describe('uploadTimeoutMs', () => {
  it('floors small files at 2 minutes', () => {
    expect(uploadTimeoutMs(1024)).toBe(120_000);
  });

  it('grows with file size and caps at 15 minutes', () => {
    expect(uploadTimeoutMs(200 * 1024 * 1024)).toBeGreaterThan(120_000);
    expect(uploadTimeoutMs(2 * 1024 * 1024 * 1024)).toBe(15 * 60_000);
  });
});

describe('shouldUseMultipart', () => {
  it('keeps small files on the backend proxy path', () => {
    expect(shouldUseMultipart(1024)).toBe(false);
    expect(shouldUseMultipart(OSS_MULTIPART_THRESHOLD_BYTES)).toBe(false);
  });

  it('uses direct multipart for videos above 32MB up to 5GB', () => {
    expect(shouldUseMultipart(OSS_MULTIPART_THRESHOLD_BYTES + 1)).toBe(true);
    expect(shouldUseMultipart(2 * 1024 * 1024 * 1024)).toBe(true);
    expect(shouldUseMultipart(OSS_MAX_FILE_BYTES)).toBe(true);
  });
});
