import { defineConfig, devices } from '@playwright/test';

/**
 * 备考工具箱 E2E：
 * - toolbox-api：直连后端 HTTP（默认 localhost:8080），不启浏览器站
 * - toolbox-ui：需要 user-portal dev + 后端（BASE_URL）
 *
 * 注意：验证码默认开启。API 直连 /login 的用例需要后端以
 * CAPTCHA_ENABLE=false 启动，或改造 login helper 带 code/uuid。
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
    {
      // 雅思口语实时 AI（WP8）：浏览器内 mock HTTP + WebSocket，不依赖后端。
      // Chromium fake device 提供麦克风，让设备检查/录音链路真实跑通。
      name: 'speaking',
      testMatch: /speaking\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        permissions: ['microphone'],
        launchOptions: {
          args: [
            '--use-fake-device-for-media-stream',
            '--use-fake-ui-for-media-stream',
            '--autoplay-policy=no-user-gesture-required',
            '--mute-audio',
          ],
        },
      },
    },
  ],
});
