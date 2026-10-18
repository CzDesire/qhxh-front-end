/** 40905, or any error whose data says the session was taken over. */
export function isTakenOverError(error: unknown): boolean {
  if (error == null || typeof error !== 'object') return false;
  if ((error as { code?: unknown }).code === 40905) return true;
  const data = (error as { data?: unknown }).data;
  return (
    data != null && typeof data === 'object' && (data as { takenOver?: unknown }).takenOver === true
  );
}

/** Sealed attempt. Not used for POST /session. */
export function isSealedConflict(error: unknown): boolean {
  return error != null && typeof error === 'object' && (error as { code?: unknown }).code === 40902;
}

export function businessCode(error: unknown): number | null {
  if (error == null || typeof error !== 'object') return null;
  const code = (error as { code?: unknown }).code;
  return typeof code === 'number' ? code : null;
}
