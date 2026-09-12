import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const SHOT = '/tmp/jijing-verify';
fs.mkdirSync(SHOT, { recursive: true });

test.describe('Jijing library', () => {
  test('user can browse folders and open migrated article', async ({ page }) => {
    await page.goto('/ielts/jijing');
    await expect(page.getByRole('heading', { name: /机经/ })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('听力', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('口语', { exact: true }).first()).toBeVisible();
    await page.screenshot({ path: `${SHOT}/01-user-root.png`, fullPage: true });

    await page.getByText('口语', { exact: true }).first().click();
    await expect(page.getByText('2026年7月口语题库精选')).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: `${SHOT}/02-user-speaking.png`, fullPage: true });

    await page.getByText('2026年7月口语题库精选').click();
    await expect(page.getByText('返回目录')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/Part1|家乡/)).toBeVisible();
    await page.screenshot({ path: `${SHOT}/03-user-article.png`, fullPage: true });
  });

  test('tools entry still points to jijing', async ({ page }) => {
    await page.goto('/tools');
    await expect(page.getByText('机经浏览')).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: `${SHOT}/04-tools.png`, fullPage: true });
  });

  test('mobile folder list', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/ielts/jijing');
    await expect(page.getByRole('heading', { name: /机经/ })).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: `${SHOT}/05-user-mobile.png`, fullPage: true });
  });

  test('admin library can create a folder', async ({ page, request }) => {
    const login = await request.post('http://localhost:8080/login', {
      data: { username: 'admin', password: 'admin123' },
    });
    const payload = (await login.json()) as { data?: { accessToken?: string } };
    const token = payload.data?.accessToken;
    expect(token).toBeTruthy();
    await page.addInitScript((t) => {
      localStorage.setItem(
        'qhxh-auth-store',
        JSON.stringify({ state: { accessToken: t, rememberMe: true }, version: 0 }),
      );
    }, token);
    await page.goto('http://localhost:5175/content/jijing');
    await expect(page.getByText('机经资料库')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('听力').first()).toBeVisible();
    await page.screenshot({ path: `${SHOT}/07-admin-jijing.png`, fullPage: true });
    const folderName = `验收-${Date.now()}`;
    await page.getByRole('button', { name: '新建文件夹' }).click();
    await page.getByLabel('名称').fill(folderName);
    await page.getByRole('button', { name: '确定' }).click();
    await expect(page.getByRole('table').getByText(folderName)).toBeVisible({
      timeout: 10_000,
    });
    await page.screenshot({ path: `${SHOT}/08-admin-new-folder.png`, fullPage: true });
  });
});
