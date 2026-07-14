import { describe, it, expect } from 'vitest';
import { decodeJwt, isTokenExpiringSoon } from './jwt';

function buildToken(payload: Record<string, unknown>) {
  const header = btoa(JSON.stringify({ alg: 'none', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
  return `${header}.${body}.`;
}

describe('decodeJwt', () => {
  it('decodes a standard token', () => {
    const token = buildToken({ userId: 1, username: 'admin' });
    expect(decodeJwt(token)).toEqual({ userId: 1, username: 'admin' });
  });

  it('decodes a base64url token', () => {
    const token = buildToken({ exp: 1234567890 });
    expect(decodeJwt(token)?.exp).toBe(1234567890);
  });

  it('returns null for invalid token', () => {
    expect(decodeJwt('not-a-token')).toBeNull();
    expect(decodeJwt('only-one-part')).toBeNull();
  });
});

describe('isTokenExpiringSoon', () => {
  it('returns true when token is missing exp', () => {
    const token = buildToken({ userId: 1 });
    expect(isTokenExpiringSoon(token)).toBe(true);
  });

  it('returns true when token is already expired', () => {
    const token = buildToken({ exp: Math.floor(Date.now() / 1000) - 60 });
    expect(isTokenExpiringSoon(token)).toBe(true);
  });

  it('returns true when token expires within threshold', () => {
    const token = buildToken({ exp: Math.floor(Date.now() / 1000) + 60 });
    expect(isTokenExpiringSoon(token, 5 * 60 * 1000)).toBe(true);
  });

  it('returns false when token expires after threshold', () => {
    const token = buildToken({ exp: Math.floor(Date.now() / 1000) + 600 });
    expect(isTokenExpiringSoon(token, 5 * 60 * 1000)).toBe(false);
  });
});
