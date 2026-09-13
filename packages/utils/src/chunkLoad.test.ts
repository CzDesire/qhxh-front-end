import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  chunkErrorMessage,
  isChunkLoadError,
  reloadOnceOnStaleChunk,
  type ChunkReloadHost,
} from './chunkLoad';

function mockHost(
  initial?: string,
): ChunkReloadHost & { reloads: number; store: Map<string, string> } {
  const store = new Map<string, string>();
  if (initial) store.set('qhxh:stale-chunk-reload', initial);
  return {
    store,
    reloads: 0,
    sessionStorage: {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => {
        store.set(key, value);
      },
    },
    location: {
      reload: function reload(this: { reloads: number }) {
        this.reloads += 1;
      }.bind(undefined as never),
    },
  };
}

describe('isChunkLoadError', () => {
  it('detects Chrome/Vite dynamic import failures', () => {
    expect(
      isChunkLoadError(
        new TypeError(
          'Failed to fetch dynamically imported module: http://47.110.140.47/assets/LessonPlanListPage-BaniSnx2.js',
        ),
      ),
    ).toBe(true);
  });

  it('ignores ordinary runtime errors', () => {
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(false);
    expect(isChunkLoadError('boom')).toBe(false);
  });
});

describe('chunkErrorMessage', () => {
  it('joins Error name and message', () => {
    expect(chunkErrorMessage(new TypeError('nope'))).toBe('TypeError: nope');
  });
});

describe('reloadOnceOnStaleChunk', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reloads once for a stale chunk, then refuses inside the cooldown', () => {
    const host = mockHost();
    host.location.reload = () => {
      host.reloads += 1;
    };

    const error = new TypeError('Failed to fetch dynamically imported module: /assets/Foo-aaa.js');
    expect(reloadOnceOnStaleChunk(error, host)).toBe(true);
    expect(host.reloads).toBe(1);

    expect(reloadOnceOnStaleChunk(error, host)).toBe(false);
    expect(host.reloads).toBe(1);
  });

  it('does not reload for unrelated errors', () => {
    const host = mockHost();
    host.location.reload = () => {
      host.reloads += 1;
    };
    expect(reloadOnceOnStaleChunk(new Error('network'), host)).toBe(false);
    expect(host.reloads).toBe(0);
  });
});
