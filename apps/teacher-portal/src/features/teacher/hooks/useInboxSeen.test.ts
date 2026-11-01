import { beforeEach, describe, expect, it } from 'vitest';
import type { TeacherInboxReason, TeacherInboxRow } from '../api/ieltsExamApi';
import { inboxRowKey, loadSeenInboxKeys, markInboxRowsSeen } from './useInboxSeen';

function inboxRow(attemptId: string, reason: TeacherInboxReason): TeacherInboxRow {
  return {
    attemptId,
    studentId: '1003',
    studentName: '测试付费用户',
    setId: '20',
    setTitle: 'Demo IELTS Exam',
    kind: 'lrw',
    status: 'scored',
    submittedAt: 1_792_416_374_858,
    reason,
  };
}

describe('inbox seen markers', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('keys rows by attempt and reason', () => {
    expect(inboxRowKey(inboxRow('1', 'new'))).toBe('1:new');
    expect(inboxRowKey(inboxRow('1', 'score_failed'))).toBe('1:score_failed');
  });

  it('persists viewed rows per teacher', () => {
    markInboxRowsSeen(2001, [inboxRow('1', 'new'), inboxRow('2', 'score_failed')]);

    expect(loadSeenInboxKeys(2001)).toEqual(new Set(['1:new', '2:score_failed']));
    expect(loadSeenInboxKeys(2002)).toEqual(new Set());
  });

  it('keeps the same attempt unread when its reason changes', () => {
    markInboxRowsSeen(2003, [inboxRow('1', 'new')]);
    const seen = loadSeenInboxKeys(2003);

    expect(seen.has(inboxRowKey(inboxRow('1', 'new')))).toBe(true);
    expect(seen.has(inboxRowKey(inboxRow('1', 'score_failed')))).toBe(false);
  });

  it('marks repeated visits idempotently', () => {
    const rows = [inboxRow('1', 'new')];
    markInboxRowsSeen(2004, rows);
    markInboxRowsSeen(2004, rows);

    expect(loadSeenInboxKeys(2004).size).toBe(1);
  });
});
