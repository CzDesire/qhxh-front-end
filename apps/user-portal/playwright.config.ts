import { defineConfig, devices } from '@playwright/test';

/**
 * 备考工具箱 E2E：
 * - toolbox-api：直连后端 HTTP（默认 localhost:8080），不启浏览器站
 * - toolbox-ui：需要 user-portal dev + 后端（BASE_URL）
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'api',
      testMatch: /toolbox-api\.spec\.ts/,
    },
    {
      name: 'ui',
      testMatch: /toolbox-ui\.spec\.ts|listening-audio\.spec\.ts|jijing-library\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
