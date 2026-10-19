import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  EXAM_AUDIO_STORE,
  EXAM_DB_NAME,
  EXAM_DB_VERSION,
  EXAM_OUTBOX_STORE,
  clearAudio,
  deleteAudioBlob,
  enqueueAnswer,
  getAudioBlob,
  hasWarn10,
  listAudioBlobs,
  listPending,
  nextClientSeq,
  openExamDb,
  putAudioBlob,
  warn10Key,
  type AudioBlobRecord,
} from './outbox';

function blobOf(text: string): Blob {
  return new Blob([text], { type: 'audio/webm' });
}

function openV1AndSeed(): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(EXAM_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      database.createObjectStore(EXAM_OUTBOX_STORE, {
        keyPath: ['attemptId', 'clientSeq'],
      });
      database.createObjectStore('meta', { keyPath: 'id' });
    };
    request.onsuccess = () => {
      const database = request.result;
      const tx = database.transaction([EXAM_OUTBOX_STORE, 'meta'], 'readwrite');
      tx.objectStore(EXAM_OUTBOX_STORE).put({
        attemptId: 'legacy',
        clientSeq: 1,
        sessionEpoch: 3,
        answers: { q1: 'A' },
        highlights: [],
        notes: 'legacy note',
        flags: {},
        part2Notes: '',
      });
      tx.objectStore('meta').put({ id: warn10Key('legacy', 'reading'), value: true });
      tx.oncomplete = () => {
        database.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    };
    request.onerror = () => reject(request.error);
  });
}

describe('v1 → v2 migration', () => {
  it('adds the audio store while keeping outbox and meta records', async () => {
    await openV1AndSeed();

    const database = await openExamDb();
    expect(database.version).toBe(EXAM_DB_VERSION);
    expect(database.objectStoreNames.contains(EXAM_OUTBOX_STORE)).toBe(true);
    expect(database.objectStoreNames.contains('meta')).toBe(true);
    expect(database.objectStoreNames.contains(EXAM_AUDIO_STORE)).toBe(true);

    const pending = await listPending('legacy');
    expect(pending).toHaveLength(1);
    expect(pending[0]?.answers).toEqual({ q1: 'A' });
    expect(pending[0]?.sessionEpoch).toBe(3);
    expect(await hasWarn10('legacy', 'reading')).toBe(true);
  });
});

describe('outbox names', () => {
  it('uses database v2 with separate outbox and audio stores', () => {
    expect(EXAM_DB_NAME).toBe('qhxh-ielts-exam');
    expect(EXAM_DB_VERSION).toBe(2);
    expect(EXAM_OUTBOX_STORE).toBe('outbox');
    expect(EXAM_AUDIO_STORE).toBe('audio');
    expect(warn10Key('9001', 'reading')).toBe('warn10:9001:reading');
    expect(warn10Key('9001', 'writing')).toBe('warn10:9001:writing');
  });
});

describe('audio store', () => {
  const base = { durationMs: 1200, createdAt: 1000 };

  function row(
    attemptId: string,
    questionId: string,
    createdAt: number,
    text = questionId,
  ): AudioBlobRecord {
    return {
      attemptId,
      questionId,
      blob: blobOf(text),
      durationMs: base.durationMs,
      createdAt,
    };
  }

  it('stores and replaces one recording per attempt/question', async () => {
    await putAudioBlob(row('a1', 'q1', 1000, 'first'));
    await putAudioBlob(row('a1', 'q2', 2000));
    await putAudioBlob(row('a1', 'q1', 3000, 're-recorded'));

    const stored = await getAudioBlob('a1', 'q1');
    expect(stored?.durationMs).toBe(1200);
    expect(stored?.createdAt).toBe(3000);
    expect(await stored?.blob.text()).toBe('re-recorded');
    expect(await getAudioBlob('a1', 'missing')).toBeUndefined();
  });

  it('lists only the attempt rows in createdAt order', async () => {
    await putAudioBlob(row('a1', 'q2', 2000));
    await putAudioBlob(row('a1', 'q1', 1000));
    await putAudioBlob(row('a1', 'q10', 3000));
    await putAudioBlob(row('a2', 'q1', 500));

    const a1 = await listAudioBlobs('a1');
    expect(a1.map((item) => item.questionId)).toEqual(['q1', 'q2', 'q10']);
    expect(a1.map((item) => item.createdAt)).toEqual([1000, 2000, 3000]);

    const a2 = await listAudioBlobs('a2');
    expect(a2.map((item) => item.questionId)).toEqual(['q1']);
  });

  it('deletes one blob and clears the rest of an attempt', async () => {
    await putAudioBlob(row('clear', 'q1', 1000));
    await putAudioBlob(row('clear', 'q2', 2000));
    await putAudioBlob(row('keep', 'q1', 1000));

    await deleteAudioBlob('clear', 'q1');
    expect(await getAudioBlob('clear', 'q1')).toBeUndefined();
    expect(await getAudioBlob('clear', 'q2')).not.toBeUndefined();

    await clearAudio('clear');
    expect(await listAudioBlobs('clear')).toEqual([]);
    expect(await listAudioBlobs('keep')).toHaveLength(1);
  });
});

describe('nextClientSeq', () => {
  it('keeps incrementing across calls and shares the outbox sequence', async () => {
    expect(await nextClientSeq('seq-attempt')).toBe(1);
    expect(await nextClientSeq('seq-attempt')).toBe(2);

    const record = await enqueueAnswer('seq-attempt', 4, {
      answers: { q1: 'A' },
      highlights: [],
      notes: '',
      flags: {},
      part2Notes: 'idea',
    });
    expect(record.clientSeq).toBe(3);
    expect(await nextClientSeq('seq-attempt')).toBe(4);
    expect(await nextClientSeq('other-seq-attempt')).toBe(1);
  });
});
