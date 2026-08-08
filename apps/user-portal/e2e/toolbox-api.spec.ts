import { test, expect } from '@playwright/test';

/**
 * 备考工具箱 API 端到端（不依赖前端页面）。
 * 前置：后端已启动 + SQL 13/14 已执行。
 *
 *   API_BASE=http://localhost:8080 pnpm exec playwright test e2e/toolbox-api.spec.ts --project=api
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

test.describe('Toolbox API spine + tools', () => {
  test('public jijing / sets / word-books', async () => {
    const jijing = await api('/api/v1/ielts/jijing');
    expect(jijing.json.code).toBe(200);
    const jRows = (jijing.json.data as { rows?: unknown[] })?.rows ?? jijing.json.data;
    expect(Array.isArray(jRows) ? jRows.length : 0).toBeGreaterThan(0);

    const sets = await api('/api/v1/ielts/sets');
    expect(sets.json.code).toBe(200);
    const sRows = (sets.json.data as { rows?: unknown[] })?.rows;
    expect(sRows?.length).toBeGreaterThan(0);
    expect((sRows![0] as { setId?: string }).setId).toBeTruthy();

    const books = await api('/api/v1/ielts/word-books');
    expect(books.json.code).toBe(200);
    const bRows = (books.json.data as { rows?: unknown[] })?.rows ?? books.json.data;
    expect(Array.isArray(bRows) ? bRows.length : 0).toBeGreaterThan(0);
  });

  test('set content has questions without leaking answers in payload shape', async () => {
    const content = await api('/api/v1/ielts/sets/1/content?skill=listening&part=1');
    expect(content.json.code).toBe(200);
    const data = content.json.data as { questions?: { id: number; correctAnswer?: unknown }[] };
    expect(data.questions?.length).toBeGreaterThan(0);
    // 练习 content 不应下发标准答案（设计 C4）
    for (const q of data.questions || []) {
      expect(q.correctAnswer === undefined || q.correctAnswer === null).toBeTruthy();
    }
  });

  test('login → submit → wrong book → learning report → ai chat', async () => {
    const token = await login();

    const content = await api('/api/v1/ielts/sets/1/content?skill=listening&part=1', { token });
    expect(content.json.code).toBe(200);
    const questions = (content.json.data as { questions?: { id: number }[] }).questions || [];
    expect(questions.length).toBeGreaterThan(0);

    const answers: Record<string, string> = {};
    questions.forEach((q, i) => {
      answers[String(q.id)] = i === 0 ? 'wrong_for_e2e' : 'also_wrong';
    });

    const submit = await api('/api/v1/ielts/practice/submit', {
      method: 'POST',
      token,
      body: {
        setId: '1',
        subject: 'listening',
        part: 1,
        answers,
        durationSeconds: 60,
      },
    });
    expect(submit.json.code).toBe(200);
    const result = submit.json.data as {
      recordId?: number;
      reportId?: number;
      practiceId?: number;
    };
    expect(result.recordId).toBeTruthy();
    expect(result.recordId).toBe(result.reportId);

    const report = await api(`/api/v1/ielts/practice/report/${result.recordId}`, { token });
    expect(report.json.code).toBe(200);

    const wrong = await api('/api/v1/ielts/wrong-questions', { token });
    expect(wrong.json.code).toBe(200);
    const wRows = (wrong.json.data as { rows?: unknown[] })?.rows ?? [];
    expect(wRows.length).toBeGreaterThan(0);

    const stats = await api('/api/v1/ielts/wrong-questions/stats', { token });
    expect(stats.json.code).toBe(200);
    const st = stats.json.data as { total?: number; unmastered?: number };
    expect((st.total ?? 0) + (st.unmastered ?? 0)).toBeGreaterThan(0);

    const lr = await api('/api/v1/ielts/learning-report?period=30d', { token });
    expect(lr.json.code).toBe(200);
    const overview = lr.json.data as {
      practiceCount?: number;
      overallAccuracy?: number;
      averageBand?: number | null;
    };
    expect(overview.practiceCount).toBeGreaterThanOrEqual(1);
    expect(typeof overview.overallAccuracy).toBe('number');
    // averageBand may be null or number — must not be missing field that crashes FE
    expect('averageBand' in overview).toBeTruthy();

    const topics = await api('/api/v1/ielts/ai/topics', { token });
    expect(topics.json.code).toBe(200);
    const topicList = topics.json.data as { id?: string }[];
    expect(Array.isArray(topicList) && topicList.length > 0).toBeTruthy();

    const chat = await api('/api/v1/ielts/ai/chat', {
      method: 'POST',
      token,
      body: {
        topicId: topicList[0].id || '1',
        message: 'E2E hello for AI practice',
      },
    });
    expect(chat.json.code).toBe(200);
    const chatData = chat.json.data as { sessionId?: string; message?: { content?: string } };
    expect(chatData.sessionId).toBeTruthy();
    expect(chatData.message?.content).toBeTruthy();

    const rec = await api('/api/v1/ielts/ai/review-recommendations', { token });
    expect(rec.json.code).toBe(200);
    // 样本不足时允许空数组
    expect(Array.isArray(rec.json.data)).toBeTruthy();
  });

  test('wrong start-review is idempotent and does not change on GET', async () => {
    const token = await login();
    const wrong = await api('/api/v1/ielts/wrong-questions', { token });
    const rows = (wrong.json.data as { rows?: { id: number; status: string }[] })?.rows || [];
    test.skip(rows.length === 0, 'no wrong rows — run submit test first');

    const id = rows[0].id;
    const before = await api(`/api/v1/ielts/wrong-questions/${id}`, { token });
    expect(before.json.code).toBe(200);
    const status1 = (before.json.data as { status?: string }).status;

    const again = await api(`/api/v1/ielts/wrong-questions/${id}`, { token });
    const status2 = (again.json.data as { status?: string }).status;
    expect(status2).toBe(status1);

    const start = await api(`/api/v1/ielts/wrong-questions/${id}/start-review`, {
      method: 'POST',
      token,
    });
    expect(start.json.code).toBe(200);
    const after = (start.json.data as { status?: string }).status;
    expect(['reviewing', 'mastered', 'unmastered']).toContain(after || '');

    const start2 = await api(`/api/v1/ielts/wrong-questions/${id}/start-review`, {
      method: 'POST',
      token,
    });
    expect(start2.json.code).toBe(200);
  });
});
