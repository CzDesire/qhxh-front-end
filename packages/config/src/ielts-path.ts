/**
 * Build absolute IELTS API path (D2 strategy B).
 * Business paths are always absolute `/api/v1/ielts/...` so they work with
 * empty apiBaseUrl (same-origin) or absolute origin base.
 *
 * @example ieltsPath('wrong-questions') => '/api/v1/ielts/wrong-questions'
 * @example ieltsPath('sets', 12, 'content') => '/api/v1/ielts/sets/12/content'
 */
export function ieltsPath(...parts: Array<string | number>): string {
  const segments = parts
    .map(String)
    .map((p) => p.replace(/^\/+|\/+$/g, ''))
    .filter(Boolean);
  if (segments.length === 0) return '/api/v1/ielts';
  return `/api/v1/ielts/${segments.join('/')}`;
}
