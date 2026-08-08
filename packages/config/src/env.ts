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

/**
 * API 根路径（D2 策略 B）：
 * - 未设置 / 空字符串 → 同源根路径（业务 path 用绝对 `/api/v1/...`）
 * - 绝对地址 → 如 http://host:8080
 * - **禁止**设为 `/api`（会与绝对业务 path 冲突）
 */
function apiBaseUrlFromEnv(): string {
  const value = import.meta.env.VITE_API_BASE_URL;
  if (value === undefined) return '';
  return String(value);
}

const apiBaseUrl = apiBaseUrlFromEnv();

if (import.meta.env.DEV && apiBaseUrl.endsWith('/api')) {
  console.error(
    '[@qhxh/config] VITE_API_BASE_URL 不应以 /api 结尾（D2 策略 B）。' +
      '请设为空字符串（同源）或 http://host:8080，业务 path 使用绝对 /api/v1/ielts/...',
  );
}

export const appConfig = {
  appName: env('VITE_APP_NAME', '启汇曦和'),
  apiBaseUrl,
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
  /**
   * DEV only：IELTS 套题/统计等 hooks 在接口失败时是否回退本地 mock。
   * 默认 false（fail-fast，避免静默假数据）。
   */
  ieltsMockFallback: envBool('VITE_IELTS_MOCK_FALLBACK', false),
  /**
   * DEV only：词书列表接口失败时是否回退本地 FALLBACK_BOOKS。
   * 默认 false。
   */
  vocabFallback: envBool('VITE_VOCAB_FALLBACK', false),
} as const;
