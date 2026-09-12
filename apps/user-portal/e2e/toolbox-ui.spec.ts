import { test, expect } from '@playwright/test';

/**
 * 用户端工具箱 UI 冒烟（需 user-portal + 可选后端）。
 *
 *   E2E_BASE_URL=http://localhost:5173 pnpm exec playwright test e2e/toolbox-ui.spec.ts --project=ui
 *
 * 若 VITE_USE_DEMO_AUTH=true，可直接进页面；否则需先登录。
 */

test.describe('Toolbox UI smoke', () => {
  test('tools page shows six tools', async ({ page }) => {
    await page.goto('/tools');
    await expect(page.getByRole('heading', { name: '备考工具箱' })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText('AI 智能练习').or(page.getByText('用对话式 AI'))).toBeVisible();
    await expect(page.getByText('机经浏览').or(page.getByText('最新考试回忆'))).toBeVisible();
    await expect(page.getByText('背单词').or(page.getByText('艾宾浩斯'))).toBeVisible();
    await expect(page.getByText('错题集').or(page.getByText('重做错题'))).toBeVisible();
    await expect(page.getByText('学习报告').or(page.getByText('趋势与知识点'))).toBeVisible();
  });

  test('jijing list page loads', async ({ page }) => {
    await page.goto('/ielts/jijing');
    await expect(page.getByRole('heading', { name: /机经/ })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('听力').or(page.getByText('口语'))).toBeVisible();
  });

  test('vocabulary home loads', async ({ page }) => {
    await page.goto('/ielts/vocabulary');
    await expect(page.getByRole('heading', { name: /背单词|单词/ })).toBeVisible({
      timeout: 15_000,
    });
  });
});
