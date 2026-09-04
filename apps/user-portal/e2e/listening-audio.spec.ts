import { expect, test } from '@playwright/test';

const API = process.env.API_BASE || 'http://localhost:8080';
const USER = process.env.E2E_USER || 'admin';
const PASS = process.env.E2E_PASS || 'admin123';
const SET_ID = process.env.E2E_LISTENING_SET_ID || '3';

async function injectAuth(page: import('@playwright/test').Page) {
  const res = await page.request.post(`${API}/login`, {
    data: { username: USER, password: PASS },
  });
  expect(res.ok(), `login http ${res.status()}`).toBeTruthy();
  const body = (await res.json()) as { data?: { accessToken?: string }; token?: string };
  const token = body.data?.accessToken || body.token;
  expect(token, 'accessToken').toBeTruthy();
  await page.addInitScript((accessToken) => {
    sessionStorage.setItem(
      'qhxh-auth-store',
      JSON.stringify({ state: { accessToken, rememberMe: false }, version: 0 }),
    );
  }, token);
}

test.describe('Listening audio across parts', () => {
  test('does not remount the player when switching parts', async ({ page }) => {
    await injectAuth(page);
    await page.goto(`/ielts/practice/${SET_ID}/listening?part=1`);
    await expect(page.getByText('听力 · 第 1 部分')).toBeVisible({ timeout: 20_000 });

    const playerPlay = page.locator('button[aria-label="播放"]');
    const playerPause = page.locator('button[aria-label="暂停"]');
    await expect(playerPlay).toBeVisible({ timeout: 15_000 });
    await playerPlay.click();
    await expect(playerPause).toBeVisible({ timeout: 10_000 });

    for (const part of [2, 3, 4, 1]) {
      await page.getByRole('button', { name: `第 ${part} 部分` }).click();
      await expect(page.getByText(`听力 · 第 ${part} 部分`)).toBeVisible({ timeout: 15_000 });
      await expect(
        playerPause,
        `player should stay playing after switching to part ${part}`,
      ).toBeVisible();
      await expect(playerPlay).toHaveCount(0);
    }
  });
});
