/**
 * Build absolute A-Level API path (D2 strategy B).
 * Always `/api/v1/alevel/...` so empty apiBaseUrl (same-origin production via Caddy)
 * works. Relative `/alevel/...` hits SPA try_files and returns HTML → mock fallback.
 *
 * @example alevelPath('papers') => '/api/v1/alevel/papers'
 * @example alevelPath('papers', 1, 'task-meta') => '/api/v1/alevel/papers/1/task-meta'
 */
export function alevelPath(...parts: Array<string | number>): string {
  const segments = parts
    .map(String)
    .map((p) => p.replace(/^\/+|\/+$/g, ''))
    .filter(Boolean);
  if (segments.length === 0) return '/api/v1/alevel';
  return `/api/v1/alevel/${segments.join('/')}`;
}
