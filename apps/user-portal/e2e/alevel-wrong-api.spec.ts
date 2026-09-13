import { test, expect } from '@playwright/test';

/**
 * A-Level / 个人中心错题集 API。
 * 前置：后端已启动 + sql/33-qhxh-alevel-wrong.sql 已执行。
 *
 *   API_BASE=http://localhost:8080 pnpm exec playwright test e2e/alevel-wrong-api.spec.ts --project=api
 */

const API = process.env.API_BASE || process.env.VITE_API_BASE_URL || 'http://localhost:8080';
const USER = process.env.E2E_USER || 'admin';
const PASS = process.env.E2E_PASS || 'admin123';

async function login(): Promise<string> {
  const res = await fetch(`${API}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: USER, password: PASS }),
  });
  expect(res.ok, `login http ${res.status}`).toBeTruthy();
  const body = (await res.json()) as {
    code?: number;
    data?: { accessToken?: string };
    token?: string;
  };
  const token = body.data?.accessToken || body.token;
  expect(token, 'accessToken').toBeTruthy();
  return token as string;
}

async function api(path: string, opts: { method?: string; token?: string; body?: unknown } = {}) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  const res = await fetch(`${API}${path}`, {
    method: opts.method || 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const json = (await res.json()) as { code: number; msg?: string; data?: unknown };
  return { status: res.status, json };
}

test.describe('A-Level wrong book + profile aggregator', () => {
  test('list/stats do not 500 and aggregator has examType', async () => {
    const token = await login();

    const list = await api('/api/v1/alevel/wrong-questions', { token });
    expect(list.json.code).toBe(200);
    const rows = (list.json.data as { rows?: unknown[] })?.rows;
    expect(Array.isArray(rows)).toBeTruthy();

    const stats = await api('/api/v1/alevel/wrong-questions/stats', { token });
    expect(stats.json.code).toBe(200);
    const st = stats.json.data as { total?: number; unmastered?: number };
    expect(typeof st.total).toBe('number');

    const me = await api('/api/v1/me/wrong-questions', { token });
    expect(me.json.code).toBe(200);
    const meRows =
      (me.json.data as { rows?: { examType?: string; detailPath?: string }[] })?.rows ?? [];
    expect(Array.isArray(meRows)).toBeTruthy();
    for (const row of meRows) {
      expect(['ielts', 'alevel']).toContain(row.examType);
      expect(row.detailPath).toBeTruthy();
    }

    const meStats = await api('/api/v1/me/wrong-questions/stats', { token });
    expect(meStats.json.code).toBe(200);
    const ms = meStats.json.data as {
      ielts?: { total?: number };
      alevel?: { total?: number };
      total?: { total?: number };
    };
    expect(typeof ms.total?.total).toBe('number');
    expect(typeof ms.ielts?.total).toBe('number');
    expect(typeof ms.alevel?.total).toBe('number');
  });

  test('GET detail does not change status', async () => {
    const token = await login();
    const list = await api('/api/v1/alevel/wrong-questions', { token });
    const rows = (list.json.data as { rows?: { id: number; status: string }[] })?.rows || [];
    test.skip(rows.length === 0, 'no alevel wrong rows yet');

    const id = rows[0].id;
    const before = await api(`/api/v1/alevel/wrong-questions/${id}`, { token });
    expect(before.json.code).toBe(200);
    const status1 = (before.json.data as { status?: string }).status;
    const again = await api(`/api/v1/alevel/wrong-questions/${id}`, { token });
    expect((again.json.data as { status?: string }).status).toBe(status1);
  });
});
