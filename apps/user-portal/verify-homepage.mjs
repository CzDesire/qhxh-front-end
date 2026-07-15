/* eslint-env node, browser */
import { chromium } from '@playwright/test';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 4173;
const BASE_URL = `http://localhost:${PORT}`;
const OUT_DIR = path.join(__dirname, 'screenshots');

function startPreview() {
  return new Promise((resolve, reject) => {
    const proc = spawn('pnpm', ['exec', 'vite', 'preview', '--port', String(PORT)], {
      cwd: __dirname,
      stdio: 'pipe',
    });

    let output = '';
    proc.stdout.on('data', (data) => {
      output += data.toString();
      if (output.includes('Local:')) {
        resolve(proc);
      }
    });

    proc.stderr.on('data', (data) => {
      output += data.toString();
    });

    setTimeout(() => {
      if (output.includes('Local:')) {
        resolve(proc);
      } else {
        reject(new Error(`Preview server failed to start: ${output}`));
      }
    }, 15000);
  });
}

async function mkdir(dir) {
  try {
    await import('fs/promises').then((fs) => fs.mkdir(dir, { recursive: true }));
  } catch {
    // ignore
  }
}

async function main() {
  const fs = await import('fs/promises');
  await mkdir(OUT_DIR);

  const proc = await startPreview();
  const browser = await chromium.launch({ headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    // Mock home APIs so visual tests run without a real backend
    await page.route('**/api/home/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      }),
    );

    const errors = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console error: ${msg.text()}`);
      }
    });
    page.on('response', (res) => {
      if (res.status() >= 500) {
        errors.push(`server error: ${res.status()} ${res.url()}`);
      }
    });

    // 1. 匿名访问首页
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(OUT_DIR, 'home-anonymous.png'), fullPage: false });

    // 滚动到底部触发所有滚动显现动画，再截取完整页面
    await page.evaluate(async () => {
      const target = document.body.scrollHeight;
      const steps = 6;
      for (let i = 1; i <= steps; i++) {
        window.scrollTo(0, Math.floor((target * i) / steps));
        await new Promise((r) => setTimeout(r, 250));
      }
      window.scrollTo(0, target);
    });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(OUT_DIR, 'home-scrolled.png'), fullPage: true });

    // Close-up of the testimonial card for detailed inspection
    const testimonialCard = await page.$('[data-testid="testimonial-card"]');
    if (testimonialCard) {
      await testimonialCard.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await testimonialCard.screenshot({ path: path.join(OUT_DIR, 'testimonial-card.png') });
    }

    // Close-up of the scoreboard preview grid
    const scoreboard = await page.$('[data-testid="scoreboard-preview"]');
    if (scoreboard) {
      await scoreboard.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await scoreboard.screenshot({ path: path.join(OUT_DIR, 'scoreboard-preview.png') });
    }

    // 2. 模拟登录后访问首页
    await context.clearCookies();
    await page.evaluate(() => {
      localStorage.setItem(
        'qhxh-auth-store',
        JSON.stringify({
          state: {
            accessToken: 'fake-token-for-visual-test',
            rememberMe: false,
          },
          version: 0,
        }),
      );
    });

    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(OUT_DIR, 'home-logged-in.png'), fullPage: false });

    if (errors.length > 0) {
      await fs.writeFile(path.join(OUT_DIR, 'errors.log'), errors.join('\n'));
      console.log('Errors detected:', errors);
    } else {
      console.log('No runtime errors detected.');
    }

    console.log(`Screenshots saved to ${OUT_DIR}`);
  } finally {
    await browser.close();
    proc.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
