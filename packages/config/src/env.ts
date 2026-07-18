function env(key: string, fallback?: string): string {
  const value = import.meta.env[key];
  if (value === undefined || value === '') {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
}

function envBool(key: string, fallback = false): boolean {
  const value = import.meta.env[key];
  if (value === undefined || value === '') return fallback;
  return value === 'true' || value === '1';
}

function envNumber(key: string, fallback?: number): number {
  const value = import.meta.env[key];
  if (value === undefined || value === '') {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing environment variable: ${key}`);
  }
  const parsed = Number(value);
  if (Number.isNaN(parsed)) throw new Error(`Invalid number env variable: ${key}`);
  return parsed;
}

export const appConfig = {
  appName: env('VITE_APP_NAME', '启汇曦和'),
  apiBaseUrl: env('VITE_API_BASE_URL', '/api'),
  aiBaseUrl: env('VITE_AI_BASE_URL', '/api/v1/ai'),
  cdnBaseUrl: env('VITE_CDN_BASE_URL', ''),
  aiTimeoutMs: envNumber('VITE_AI_TIMEOUT_MS', 60_000),
  accessTokenTtlMs: envNumber('VITE_ACCESS_TOKEN_TTL_MS', 10 * 60 * 1000),
  defaultPageSize: envNumber('VITE_DEFAULT_PAGE_SIZE', 10),
  /**
   * 是否启用前端 demo 账号绕过（默认 true，保留本地演示）。
   * 联调真实后端时设 VITE_USE_DEMO_AUTH=false，并将 VITE_API_BASE_URL 指向后端。
   */
  useDemoAuth: envBool('VITE_USE_DEMO_AUTH', true),
} as const;

export const featureFlags = {
  enableAI: envBool('VITE_ENABLE_AI', true),
  enablePaidGate: envBool('VITE_ENABLE_PAID_GATE', false),
  enablePWA: envBool('VITE_ENABLE_PWA', true),
  /** 与 appConfig.useDemoAuth 同义，便于 feature flag 风格读取 */
  useDemoAuth: envBool('VITE_USE_DEMO_AUTH', true),
} as const;
