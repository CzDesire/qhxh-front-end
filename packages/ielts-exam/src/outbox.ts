import type { AnswerSnapshot } from './answerSnapshot';

export const EXAM_DB_NAME = 'qhxh-ielts-exam';
/** v2 adds the speaking `audio` store. outbox/meta keep their v1 records. */
export const EXAM_DB_VERSION = 2;
export const EXAM_OUTBOX_STORE = 'outbox';
export const EXAM_AUDIO_STORE = 'audio';
const META_STORE = 'meta';

export type { AnswerSnapshot };

export interface OutboxRecord extends AnswerSnapshot {
  attemptId: string;
  clientSeq: number;
  sessionEpoch: number;
}

/** One recording per question. The blob stays in IndexedDB until upload is stored. */
export interface AudioBlobRecord {
  attemptId: string;
  questionId: string;
  blob: Blob;
  durationMs: number;
  createdAt: number;
}

interface MetaRecord {
  id: string;
  value: number | boolean;
}

let dbPromise: Promise<IDBDatabase> | null = null;

export function warn10Key(attemptId: string, section: string): string {
  return `warn10:${attemptId}:${section}`;
}

function seqKey(attemptId: string): string {
  return `seq:${attemptId}`;
}

function attemptRange(attemptId: string): IDBKeyRange {
  return IDBKeyRange.bound([attemptId, 0], [attemptId, Number.MAX_SAFE_INTEGER]);
}

/** Audio keys are [attemptId, questionId]; strings sort after numbers. */
function audioRange(attemptId: string): IDBKeyRange {
  return IDBKeyRange.bound([attemptId, 0], [attemptId, []]);
}

export function openExamDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('indexedDB unavailable'));
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(EXAM_DB_NAME, EXAM_DB_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(EXAM_OUTBOX_STORE)) {
          database.createObjectStore(EXAM_OUTBOX_STORE, { keyPath: ['attemptId', 'clientSeq'] });
        }
        if (!database.objectStoreNames.contains(META_STORE)) {
          database.createObjectStore(META_STORE, { keyPath: 'id' });
        }
        if (!database.objectStoreNames.contains(EXAM_AUDIO_STORE)) {
          database.createObjectStore(EXAM_AUDIO_STORE, {
            keyPath: ['attemptId', 'questionId'],
          });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function enqueueAnswer(
  attemptId: string,
  sessionEpoch: number,
  snapshot: AnswerSnapshot,
): Promise<OutboxRecord> {
  const database = await openExamDb();
  let record: OutboxRecord | null = null;
  const tx = database.transaction([EXAM_OUTBOX_STORE, META_STORE], 'readwrite');
  const meta = tx.objectStore(META_STORE);
  const get = meta.get(seqKey(attemptId));
  get.onsuccess = () => {
    const prev = typeof get.result?.value === 'number' ? get.result.value : 0;
    const clientSeq = prev + 1;
    record = {
      attemptId,
      clientSeq,
      sessionEpoch,
      answers: { ...snapshot.answers },
      highlights: snapshot.highlights.map((item) => ({ ...item })),
      notes: snapshot.notes,
      flags: { ...snapshot.flags },
      part2Notes: snapshot.part2Notes,
    };
    tx.objectStore(EXAM_OUTBOX_STORE).put(record);
    meta.put({ id: seqKey(attemptId), value: clientSeq } satisfies MetaRecord);
  };
  await txDone(tx);
  if (!record) throw new Error('outbox enqueue failed');
  return record;
}

/**
 * Next monotonic `clientSeq` for a direct save (speaking Part 2 notes).
 * Uses the same persisted meta key as the answer outbox, so a page reload
 * continues above the server's stored seq instead of sending an ignored value.
 */
export async function nextClientSeq(attemptId: string): Promise<number> {
  const database = await openExamDb();
  let clientSeq = 0;
  const tx = database.transaction(META_STORE, 'readwrite');
  const meta = tx.objectStore(META_STORE);
  const get = meta.get(seqKey(attemptId));
  get.onsuccess = () => {
    const prev = typeof get.result?.value === 'number' ? get.result.value : 0;
    clientSeq = prev + 1;
    meta.put({ id: seqKey(attemptId), value: clientSeq } satisfies MetaRecord);
  };
  await txDone(tx);
  if (clientSeq <= 0) throw new Error('client seq failed');
  return clientSeq;
}

export async function putAnswer(record: OutboxRecord): Promise<void> {
  const database = await openExamDb();
  const tx = database.transaction([EXAM_OUTBOX_STORE, META_STORE], 'readwrite');
  tx.objectStore(EXAM_OUTBOX_STORE).put(record);
  const meta = tx.objectStore(META_STORE);
  const get = meta.get(seqKey(record.attemptId));
  get.onsuccess = () => {
    const prev = typeof get.result?.value === 'number' ? get.result.value : 0;
    if (record.clientSeq > prev) {
      meta.put({ id: seqKey(record.attemptId), value: record.clientSeq } satisfies MetaRecord);
    }
  };
  await txDone(tx);
}

export async function listPending(attemptId: string): Promise<OutboxRecord[]> {
  const database = await openExamDb();
  const tx = database.transaction(EXAM_OUTBOX_STORE, 'readonly');
  const request = tx.objectStore(EXAM_OUTBOX_STORE).getAll(attemptRange(attemptId));
  const rows = await new Promise<OutboxRecord[]>((resolve, reject) => {
    request.onsuccess = () => resolve((request.result ?? []) as OutboxRecord[]);
    request.onerror = () => reject(request.error);
  });
  await txDone(tx);
  return rows.sort((a, b) => a.clientSeq - b.clientSeq);
}

export async function deleteThrough(attemptId: string, clientSeq: number): Promise<void> {
  const database = await openExamDb();
  const tx = database.transaction(EXAM_OUTBOX_STORE, 'readwrite');
  const store = tx.objectStore(EXAM_OUTBOX_STORE);
  const cursorReq = store.openCursor(attemptRange(attemptId));
  cursorReq.onsuccess = () => {
    const cursor = cursorReq.result;
    if (!cursor) return;
    const row = cursor.value as OutboxRecord;
    if (row.clientSeq <= clientSeq) cursor.delete();
    cursor.continue();
  };
  await txDone(tx);
}

export async function clearAttemptQueue(attemptId: string): Promise<void> {
  const database = await openExamDb();
  const tx = database.transaction(EXAM_OUTBOX_STORE, 'readwrite');
  const store = tx.objectStore(EXAM_OUTBOX_STORE);
  const cursorReq = store.openCursor(attemptRange(attemptId));
  cursorReq.onsuccess = () => {
    const cursor = cursorReq.result;
    if (!cursor) return;
    cursor.delete();
    cursor.continue();
  };
  await txDone(tx);
}

export async function hasWarn10(attemptId: string, section: string): Promise<boolean> {
  const database = await openExamDb();
  const tx = database.transaction(META_STORE, 'readonly');
  const request = tx.objectStore(META_STORE).get(warn10Key(attemptId, section));
  const row = await new Promise<MetaRecord | undefined>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result as MetaRecord | undefined);
    request.onerror = () => reject(request.error);
  });
  await txDone(tx);
  return row?.value === true;
}

export async function markWarn10(attemptId: string, section: string): Promise<void> {
  const database = await openExamDb();
  const tx = database.transaction(META_STORE, 'readwrite');
  tx.objectStore(META_STORE).put({
    id: warn10Key(attemptId, section),
    value: true,
  } satisfies MetaRecord);
  await txDone(tx);
}

/** Store a recording. A re-record for the same question replaces the old blob. */
export async function putAudioBlob(record: AudioBlobRecord): Promise<void> {
  const database = await openExamDb();
  const tx = database.transaction(EXAM_AUDIO_STORE, 'readwrite');
  tx.objectStore(EXAM_AUDIO_STORE).put(record);
  await txDone(tx);
}

export async function getAudioBlob(
  attemptId: string,
  questionId: string,
): Promise<AudioBlobRecord | undefined> {
  const database = await openExamDb();
  const tx = database.transaction(EXAM_AUDIO_STORE, 'readonly');
  const request = tx.objectStore(EXAM_AUDIO_STORE).get([attemptId, questionId]);
  const row = await new Promise<AudioBlobRecord | undefined>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result as AudioBlobRecord | undefined);
    request.onerror = () => reject(request.error);
  });
  await txDone(tx);
  return row;
}

export async function listAudioBlobs(attemptId: string): Promise<AudioBlobRecord[]> {
  const database = await openExamDb();
  const tx = database.transaction(EXAM_AUDIO_STORE, 'readonly');
  const request = tx.objectStore(EXAM_AUDIO_STORE).getAll(audioRange(attemptId));
  const rows = await new Promise<AudioBlobRecord[]>((resolve, reject) => {
    request.onsuccess = () => resolve((request.result ?? []) as AudioBlobRecord[]);
    request.onerror = () => reject(request.error);
  });
  await txDone(tx);
  return rows.sort((a, b) => a.createdAt - b.createdAt);
}

export async function deleteAudioBlob(attemptId: string, questionId: string): Promise<void> {
  const database = await openExamDb();
  const tx = database.transaction(EXAM_AUDIO_STORE, 'readwrite');
  tx.objectStore(EXAM_AUDIO_STORE).delete([attemptId, questionId]);
  await txDone(tx);
}

export async function clearAudio(attemptId: string): Promise<void> {
  const database = await openExamDb();
  const tx = database.transaction(EXAM_AUDIO_STORE, 'readwrite');
  const store = tx.objectStore(EXAM_AUDIO_STORE);
  const cursorReq = store.openCursor(audioRange(attemptId));
  cursorReq.onsuccess = () => {
    const cursor = cursorReq.result;
    if (!cursor) return;
    cursor.delete();
    cursor.continue();
  };
  await txDone(tx);
}
