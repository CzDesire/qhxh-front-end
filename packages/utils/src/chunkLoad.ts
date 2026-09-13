const STORAGE_KEY = 'qhxh:stale-chunk-reload';
const RELOAD_WINDOW_MS = 10_000;

const CHUNK_LOAD_ERROR =
  /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Loading chunk [\w.-]+ failed|Loading CSS chunk [\w.-]+ failed/i;

export type ChunkReloadHost = {
  sessionStorage: Pick<Storage, 'getItem' | 'setItem'>;
  location: { reload: () => void };
};

export function chunkErrorMessage(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  if (typeof error === 'string') return error;
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

export function isChunkLoadError(error: unknown): boolean {
  return CHUNK_LOAD_ERROR.test(chunkErrorMessage(error));
}

/**
 * After a hashed Vite chunk disappears (new deploy), reload once so the
 * browser picks up the fresh index.html. A second failure inside the
 * cooldown window is left to the caller so we don't loop.
 */
export function reloadOnceOnStaleChunk(
  error: unknown,
  host: ChunkReloadHost | undefined = typeof window === 'undefined' ? undefined : window,
): boolean {
  if (!host || !isChunkLoadError(error)) return false;

  const now = Date.now();
  try {
    const last = Number(host.sessionStorage.getItem(STORAGE_KEY) || 0);
    if (last && now - last < RELOAD_WINDOW_MS) return false;
    host.sessionStorage.setItem(STORAGE_KEY, String(now));
  } catch {
    // Private mode can block sessionStorage; still attempt a single reload.
  }

  host.location.reload();
  return true;
}
