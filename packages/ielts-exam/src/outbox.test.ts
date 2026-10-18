import { describe, expect, it } from 'vitest';
import { EXAM_DB_NAME, EXAM_OUTBOX_STORE, warn10Key } from './outbox';

describe('outbox names', () => {
  it('uses the exam database and warn10 key', () => {
    expect(EXAM_DB_NAME).toBe('qhxh-ielts-exam');
    expect(EXAM_OUTBOX_STORE).toBe('outbox');
    expect(warn10Key('9001', 'reading')).toBe('warn10:9001:reading');
    expect(warn10Key('9001', 'writing')).toBe('warn10:9001:writing');
  });
});
