import { useEffect, useState } from 'react';
import type { TeacherInboxRow } from '../api/ieltsExamApi';

/**
 * 雅思待看按「场次 + 原因」记已读。同一场次后来换了原因（例如 new →
 * score_failed）会再次提示，因为教师看到的是新的待看理由。
 */
export function inboxRowKey(row: Pick<TeacherInboxRow, 'attemptId' | 'reason'>): string {
  return `${row.attemptId}:${row.reason}`;
}

const STORAGE_PREFIX = 'qhxh-teacher-inbox-seen';
const SEEN_EVENT = 'qhxh:inbox-seen-changed';
const MAX_KEYS = 500;

/** localStorage 不可用（隐私模式 / 配额）时，至少保证当前会话内不再提示。 */
const memorySeen = new Map<string, Set<string>>();

function storageKey(userId: number | string): string {
  return `${STORAGE_PREFIX}:${userId}`;
}

export function loadSeenInboxKeys(userId: number | null | undefined): Set<string> {
  if (userId == null || typeof window === 'undefined') return new Set();
  const key = storageKey(userId);
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return new Set(parsed.filter((item): item is string => typeof item === 'string'));
      }
    }
  } catch {
    /* fall through to the in-memory copy */
  }
  const cached = memorySeen.get(key);
  return cached ? new Set(cached) : new Set();
}

/** 教师实际打开待看列表后，把这些行记为已读并通知侧边栏。 */
export function markInboxRowsSeen(
  userId: number | null | undefined,
  rows: readonly TeacherInboxRow[],
): void {
  if (userId == null || rows.length === 0 || typeof window === 'undefined') return;
  const key = storageKey(userId);
  const seen = loadSeenInboxKeys(userId);
  let changed = false;
  for (const row of rows) {
    const rowKey = inboxRowKey(row);
    if (!seen.has(rowKey)) {
      seen.add(rowKey);
      changed = true;
    }
  }
  if (!changed) return;

  const capped = new Set(Array.from(seen).slice(-MAX_KEYS));
  memorySeen.set(key, capped);
  try {
    window.localStorage.setItem(key, JSON.stringify(Array.from(capped)));
  } catch {
    /* keep the in-memory copy so the badge still clears this session */
  }
  window.dispatchEvent(new Event(SEEN_EVENT));
}

/** 当前教师已读的待看行，其他页面标记已读后自动刷新。 */
export function useInboxSeenKeys(userId: number | null | undefined): Set<string> {
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const onChange = () => setRevision((value) => value + 1);
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key.startsWith(STORAGE_PREFIX)) onChange();
    };
    window.addEventListener(SEEN_EVENT, onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SEEN_EVENT, onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // revision is read through the render; recomputing the small Set is cheap.
  void revision;
  return loadSeenInboxKeys(userId);
}
