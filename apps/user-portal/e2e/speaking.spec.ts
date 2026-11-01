import { expect, test, type Page, type Route } from '@playwright/test';

/**
 * WP8 Playwright 端到端：雅思口语实时 AI（§13.2）。
 *
 * 全部在浏览器内 mock：
 * - HTTP：用 page.route 拦截 `/api/v1/ielts/speaking/**` 与 `/api/v1/ielts/exams/**`，
 *   返回契约 §8 的固定 JSON（RuoYi `{code,msg,data}` 信封）。
 * - WebSocket：`page.addInitScript` 替换 `window.WebSocket`，按 §8.6 回放
 *   ready/state/examiner.start/examiner.end/ended，并记录客户端上行帧。
 *
 * 不依赖 8080/8081 后端，也不依赖 8091 评分服务；麦克风用 Chromium 的
 * fake device（见 playwright.config.ts 的 speaking project）。
 */

/** 用户端 dev server 当前 VITE_USE_DEMO_AUTH=false：用普通 JWT 头，避免被
 * configureApiAuth 当成 demo token 清掉。getInfo/refresh 都在浏览器里 mock。 */
const JWT_HEADER = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9';

function jwt(payload: Record<string, unknown>): string {
  return `${JWT_HEADER}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.e2e-sig`;
}

const AUTH_TOKEN = jwt({ userId: 1, username: 'e2e', exp: 9999999999 });
/** 已登录但没有任何权限位，用于会员锁。 */
const NO_PERMISSION_TOKEN = jwt({ userId: 501, username: 'e2e-member', exp: 9999999999 });

const ATTEMPT = '9001';
const SESSION = '5001';
const SET_ID = '1001';
const RECORDED_ATTEMPT = '7001';
const LINKED_ATTEMPT = '8001';

const REPORT_PATH = `/ielts/speaking/report/${ATTEMPT}`;

// ---------------------------------------------------------------- auth

interface SignInOptions {
  token?: string;
  permissions?: string[];
}

/**
 * 注入登录态并 mock `/getInfo`、`/auth/refresh`（dev server 关闭了 demo auth，
 * 不 mock 的话 401 会把 token 清掉并跳登录页）。
 */
async function signIn(page: Page, options: SignInOptions = {}) {
  const token = options.token ?? AUTH_TOKEN;
  const permissions = options.permissions ?? ['*:*:*'];
  await page.addInitScript((accessToken) => {
    localStorage.setItem(
      'qhxh-auth-store',
      JSON.stringify({ state: { accessToken, rememberMe: true }, version: 0 }),
    );
  }, token);
  await page.route('**/getInfo', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 200,
        msg: 'ok',
        data: {
          userId: 1,
          userName: 'e2e',
          nickName: 'E2E',
          permissions,
          roles: ['user'],
        },
      }),
    }),
  );
  await page.route('**/auth/refresh', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 200, msg: 'ok', data: { accessToken: token } }),
    }),
  );
}

// ---------------------------------------------------------------- WebSocket mock

interface RealtimeOptions {
  /** 服务端在 ready 后主动 ended（reason=timeout）+ 4005，用于 E10。 */
  serverTimeout?: boolean;
}

/**
 * §8.6 的最小服务端脚本。记录客户端发送的 JSON 与二进制帧数，
 * 页面可用 `window.__speakingWs` 读取。
 */
async function mockRealtime(page: Page, options: RealtimeOptions = {}) {
  await page.addInitScript(
    (opts: RealtimeOptions) => {
      const log = {
        urls: [] as string[],
        sent: [] as Array<Record<string, unknown>>,
        received: [] as Array<Record<string, unknown>>,
        binaries: 0,
        closes: [] as number[],
        opened: 0,
      };
      (window as unknown as { __speakingWs: typeof log }).__speakingWs = log;
      const NativeWebSocket = window.WebSocket;

      class FakeWebSocket {
        static CONNECTING = 0;
        static OPEN = 1;
        static CLOSING = 2;
        static CLOSED = 3;

        url: string;
        readyState = 0;
        binaryType = 'blob';
        onopen: ((event: unknown) => void) | null = null;
        onmessage: ((event: { data: string }) => void) | null = null;
        onclose: ((event: { code: number; reason: string; wasClean: boolean }) => void) | null =
          null;
        onerror: ((event: unknown) => void) | null = null;

        constructor(url: string, protocols?: string | string[]) {
          // Vite HMR 等其它连接继续走原生实现，只替换口语实时通道。
          if (!String(url).includes('/api/v1/ielts/speaking/live')) {
            return new NativeWebSocket(String(url), protocols);
          }
          this.url = String(url);
          log.urls.push(this.url);
          window.setTimeout(() => {
            if (this.readyState !== FakeWebSocket.CONNECTING) return;
            this.readyState = FakeWebSocket.OPEN;
            log.opened += 1;
            this.onopen?.({ type: 'open' });
          }, 0);
        }

        send(data: string | ArrayBuffer | Blob) {
          if (this.readyState !== FakeWebSocket.OPEN) return;
          if (typeof data === 'string') {
            let message: Record<string, unknown>;
            try {
              message = JSON.parse(data) as Record<string, unknown>;
            } catch {
              message = { type: 'unparsed' };
            }
            log.sent.push(message);
            this.reply(message);
            return;
          }
          log.binaries += 1;
        }

        close(code?: number) {
          this.serverClose(typeof code === 'number' ? code : 1000);
        }

        private emit(payload: Record<string, unknown>) {
          if (this.readyState !== FakeWebSocket.OPEN) return;
          log.received.push(payload);
          this.onmessage?.({ data: JSON.stringify(payload) });
        }

        private emitState(index: number) {
          this.emit({
            type: 'state',
            section: 'part1',
            part: 1,
            questionId: '11',
            deadline: Date.now() + 300_000,
            index,
            total: 2,
            pausedMs: 0,
          });
        }

        private examiner(turnSeq: number) {
          this.emit({ type: 'examiner.start', turnSeq });
          this.emit({
            type: 'examiner.end',
            turnSeq,
            text: 'Could you tell me more about your hometown?',
          });
        }

        private reply(message: Record<string, unknown>) {
          switch (message.type) {
            case 'hello': {
              this.emit({
                type: 'ready',
                sessionId: opts.sessionId ?? '5001',
                attemptId: opts.attemptId ?? '9001',
                section: 'part1',
                part: 1,
                questionId: '11',
                deadline: Date.now() + 300_000,
                maxSessionSeconds: 900,
                examiner: {
                  name: 'AI Examiner',
                  voice: 'en-GB-A',
                  disclosure: 'AI 考官 · 合成语音',
                },
              });
              this.emitState(1);
              break;
            }
            case 'audio.start': {
              this.examiner(1);
              this.emitState(1);
              if (opts.serverTimeout) {
                window.setTimeout(() => this.end('timeout'), 120);
              }
              break;
            }
            case 'turn.end': {
              this.examiner(2);
              this.emitState(2);
              break;
            }
            case 'ping': {
              this.emit({ type: 'pong', at: message.at ?? null, serverNow: Date.now() });
              break;
            }
            case 'end': {
              this.end(String(message.reason ?? 'user'));
              break;
            }
            default:
              break;
          }
        }

        private end(reason: string) {
          if (this.readyState !== FakeWebSocket.OPEN) return;
          this.emit({ type: 'ended', reason, reportReady: false });
          window.setTimeout(() => this.serverClose(reason === 'timeout' ? 4005 : 1000), 10);
        }

        private serverClose(code: number) {
          if (this.readyState === FakeWebSocket.CLOSED) return;
          this.readyState = FakeWebSocket.CLOSED;
          log.closes.push(code);
          this.onclose?.({ code, reason: 'mock-close', wasClean: true });
        }

        addEventListener() {
          // 页面只用 on* 属性，这里留空即可。
        }

        removeEventListener() {
          // no-op
        }
      }

      (window as unknown as { WebSocket: unknown }).WebSocket = FakeWebSocket;
    },
    { serverTimeout: options.serverTimeout ?? false, attemptId: ATTEMPT, sessionId: SESSION },
  );
}

// ---------------------------------------------------------------- HTTP mock

interface MockOptions {
  /** 收到 POST /recording 后把状态改成 reportReady（默认 true，E1）。 */
  autoReadyOnRecording?: boolean;
  reportReady?: boolean;
  attemptStatus?: string;
  failureReason?: string | null;
  /** 报告 speakingDetail 的覆盖（失败态用）。 */
  speakingDetail?: Record<string, unknown> | null;
  reportStatus?: 'scored' | 'score_failed' | 'scoring' | 'voided';
  linkCandidates?: Array<Record<string, unknown>>;
}

interface MockApi {
  calls: string[];
  state: { reportReady: boolean; linked: boolean };
}

function ok(route: Route, data: unknown) {
  return route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ code: 200, msg: 'ok', data }),
  });
}

function speakingPaper() {
  const now = Date.now();
  const question = (id: string, no: number, stem: string) => ({
    questionId: id,
    qNo: no,
    qType: 'speaking',
    stem,
    maxSeconds: 45,
    audio: null,
  });
  return {
    attemptId: ATTEMPT,
    kind: 'speaking',
    staff: false,
    sessionEpoch: 0,
    clock: {
      serverNow: now,
      status: 'in_progress',
      section: 'part1',
      sectionDeadline: now + 300_000,
      transitionDeadline: null,
      nextSection: null,
      startedAt: now - 1_000,
      playbackAckAt: now - 1_000,
      uploadDeadline: null,
      audioDurationMs: null,
      audioPositionMs: null,
      playbackPhase: 'none',
      sealed: false,
      sessionEpoch: 0,
      submitReason: null,
    },
    speaking: { section: 'part1', sectionEnteredAt: now - 1_000, currentQuestionId: '11' },
    part2Notes: null,
    parts: [
      {
        partKey: 'part1',
        skill: 'speaking',
        part: 1,
        title: 'Part 1',
        cueCard: null,
        groups: [
          {
            groupKey: 'g1',
            from: null,
            to: null,
            qType: 'speaking',
            instruction: null,
            options: [],
            questions: [
              question('11', 1, 'Where are you from?'),
              question('12', 2, 'Do you work or study?'),
            ],
          },
        ],
      },
      {
        partKey: 'part2',
        skill: 'speaking',
        part: 2,
        title: 'Part 2',
        cueCard: { topic: 'A place', prompts: ['where it is', 'why you like it'] },
        prepSeconds: 60,
        speakMaxSeconds: 120,
        groups: [],
      },
      {
        partKey: 'part3',
        skill: 'speaking',
        part: 3,
        title: 'Part 3',
        cueCard: null,
        groups: [
          {
            groupKey: 'g3',
            from: null,
            to: null,
            qType: 'speaking',
            instruction: null,
            options: [],
            questions: [question('31', 1, 'Why do people visit parks?')],
          },
        ],
      },
    ],
    live: {
      provider: 'mock',
      voice: 'en-GB-A',
      maxSessionSeconds: 900,
      disclosure: 'AI 考官 · 合成语音',
      parts: [
        { part: 1, questionCount: 2, totalSeconds: 300 },
        { part: 2, prepSeconds: 60, speakSeconds: 120 },
        { part: 3, questionCount: 1, totalSeconds: 300 },
      ],
    },
  };
}

function speakingDetail(overrides: Record<string, unknown> = {}) {
  return {
    mode: 'live',
    state: 'scored',
    band: 6.5,
    criteria: {
      fluencyCoherence: 6.5,
      lexicalResource: 6.0,
      grammaticalRange: 6.0,
      pronunciation: 6.5,
    },
    comment: '整体表达清楚，Part 2 结构完整；语法多样性和词汇丰富度还有提升空间。',
    suggestions: [
      {
        quote: 'I very like it',
        category: 'grammar',
        text: '改成 I really like it',
        turnSeq: 2,
        startMs: 3_500,
      },
    ],
    transcript: 'Examiner: Where are you from?\nCandidate: I very like it here.',
    turns: [
      {
        seq: 1,
        role: 'examiner',
        part: 1,
        questionId: '11',
        text: 'Where are you from?',
        startMs: 0,
        endMs: 3_200,
      },
      {
        seq: 2,
        role: 'candidate',
        part: 1,
        questionId: '11',
        text: 'I very like it here.',
        startMs: 3_500,
        endMs: 15_500,
      },
      {
        seq: 3,
        role: 'candidate',
        part: 2,
        questionId: '0',
        text: 'I want to talk about a park near my home.',
        startMs: 60_000,
        endMs: 100_000,
      },
    ],
    recordingUrl: 'https://play.example/ielts/live/e2e.webm',
    recordingExpiresInSec: 14_400,
    durationSec: 742,
    metrics: { wordsPerMinute: 132, maxPauseMs: 2_100, fillerCount: 7, pauseRatio: 0.18 },
    pronunciation: { score: 6.5, source: 'omni+acoustic', confidence: 0.72 },
    confidence: 0.82,
    aiDisclosure: 'AI 考官 · 合成语音',
    voiceMsByPart: { part1: 18_000, part2: 40_000, part3: 8_000 },
    voiceMs: 66_000,
    link: { state: 'none', attemptId: null, overall: null },
    failureReason: null,
    ...overrides,
  };
}

function liveReport(overrides: Record<string, unknown> = {}) {
  return {
    attemptId: ATTEMPT,
    kind: 'speaking',
    status: 'scored',
    examType: 'academic',
    setId: SET_ID,
    submittedAt: Date.now() - 60_000,
    submitReason: 'confirm',
    durationMs: 742_000,
    voidReason: null,
    disclaimer: '这是模拟分，不是雅思官方成绩',
    scores: { listening: null, reading: null, writing: null, speaking: 6.5, overall: null },
    teacherScore: null,
    writingNotice: null,
    writingDetail: null,
    speakingDetail: speakingDetail(),
    items: [],
    essays: [],
    audioReplay: null,
    notes: '',
    part2Notes: null,
    portrait: null,
    notesFromTeachers: [],
    ...overrides,
  };
}

function recordedReport() {
  return {
    attemptId: RECORDED_ATTEMPT,
    kind: 'speaking',
    status: 'scored',
    examType: 'academic',
    setId: SET_ID,
    submittedAt: 1_760_000_800_000,
    submitReason: 'confirm',
    durationMs: 720_000,
    voidReason: null,
    disclaimer: '旧录音口语报告',
    scores: { listening: null, reading: null, writing: null, speaking: 6.5, overall: null },
    teacherScore: null,
    writingNotice: null,
    writingDetail: null,
    speakingDetail: {
      band: 6.5,
      state: 'scored',
      criteria: {
        fluencyCoherence: 6.0,
        lexicalResource: 6.0,
        grammaticalRange: 7.0,
        pronunciation: 7.0,
      },
      comment: 'legacy recorded comment',
      suggestions: [],
      transcript: 'legacy recorded transcript',
      voiceMsByPart: { part1: 5_000 },
      voiceMs: 5_000,
      recordings: [11, 12, 0, 21, 31].map((questionId) => ({
        questionId: String(questionId),
        part: questionId === 0 || questionId === 21 ? 2 : questionId < 20 ? 1 : 3,
        qNo: questionId > 0 ? questionId : 0,
        url: `https://play.example/ielts/spk-${questionId}.webm`,
        expiresInSec: 14_400,
        durationMs: 12_000,
        voiceMs: 1_000,
        transcript: `legacy ${questionId}`,
      })),
      recordingDeleted: false,
    },
    items: [],
    essays: [],
    audioReplay: null,
    notes: '',
    part2Notes: null,
    portrait: null,
    notesFromTeachers: [],
  };
}

/** 首页/试卷/会话的固定数据。 */
function installApiMocks(page: Page, options: MockOptions = {}): Promise<MockApi> {
  const calls: string[] = [];
  const state = {
    reportReady: options.reportReady ?? false,
    linked: false,
  };

  const handle = async (route: Route): Promise<boolean> => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();
    calls.push(`${method} ${path}`);

    if (path === '/api/v1/ielts/speaking/summary' && method === 'GET') {
      await ok(route, {
        currentBand: 6.5,
        bestBand: 6.5,
        sessions: 1,
        criteria: {
          fluencyCoherence: 6.5,
          lexicalResource: 6.0,
          grammaticalRange: 6.0,
          pronunciation: 6.5,
        },
        recent: [],
        enabled: true,
      });
      return true;
    }
    if (path === '/api/v1/ielts/speaking/papers' && method === 'GET') {
      await ok(route, {
        rows: [
          {
            setId: SET_ID,
            title: '2024-01-13 雅思口语',
            topic: 'Hometown',
            difficulty: 'medium',
            partCount: 3,
            durationSec: 840,
            lastBand: null,
            lastAttemptId: null,
            status: 'not_started',
          },
        ],
        total: 1,
        pageNum: 1,
        pageSize: 50,
      });
      return true;
    }
    if (path === '/api/v1/ielts/speaking/sessions' && method === 'GET') {
      await ok(route, { rows: [], total: 0, pageNum: 1, pageSize: 5 });
      return true;
    }
    if (path === '/api/v1/ielts/speaking/sessions' && method === 'POST') {
      await ok(route, {
        attemptId: ATTEMPT,
        sessionId: SESSION,
        ticket: 'e2e-ticket',
        wsUrl: `${url.origin.replace(/^http/, 'ws')}/api/v1/ielts/speaking/live`,
        expiresInSec: 60,
        maxSessionSeconds: 900,
        aiDisclosure: 'AI 考官 · 合成语音',
        paper: speakingPaper(),
      });
      return true;
    }
    if (path === '/api/v1/ielts/exams/speaking-consent' && method === 'GET') {
      await ok(route, {
        text: '本场口语由 AI 考官进行，考试过程会录音并用于 AI 评分与人工复核。',
        retentionDays: 30,
      });
      return true;
    }

    const sessionMatch = path.match(
      /^\/api\/v1\/ielts\/speaking\/sessions\/([^/]+)(?:\/([a-z-]+))?$/,
    );
    if (sessionMatch) {
      const action = sessionMatch[2];
      if (action === undefined && method === 'GET') {
        await ok(route, {
          attemptId: ATTEMPT,
          sessionId: SESSION,
          setId: SET_ID,
          status: 'in_progress',
          sessionStatus: 'created',
          section: 'part1',
          sectionEnteredAt: Date.now() - 1_000,
          deadline: Date.now() + 300_000,
          uploadDeadline: null,
          part: 1,
          questionId: '11',
          maxSessionSeconds: 900,
          provider: 'mock',
          voice: 'en-GB-A',
          aiDisclosure: 'AI 考官 · 合成语音',
          startedAt: null,
          endedAt: null,
          pausedMs: 0,
          resumeCount: 0,
          reportReady: state.reportReady,
          failureReason: null,
          paper: speakingPaper(),
        });
        return true;
      }
      if (action === 'status' && method === 'GET') {
        await ok(route, {
          attemptId: ATTEMPT,
          sessionId: SESSION,
          attemptStatus: state.reportReady ? (options.attemptStatus ?? 'scored') : 'in_progress',
          sessionStatus: state.reportReady ? 'ended' : 'live',
          reportReady: state.reportReady,
          failureReason: state.reportReady ? (options.failureReason ?? null) : null,
          updatedAt: Date.now(),
        });
        return true;
      }
      if (action === 'ticket' && method === 'POST') {
        await ok(route, {
          ticket: 'e2e-ticket',
          expiresInSec: 60,
          wsUrl: `${url.origin.replace(/^http/, 'ws')}/api/v1/ielts/speaking/live`,
        });
        return true;
      }
      if (action === 'end' && method === 'POST') {
        await ok(route, { status: 'upload_wait', reportReady: false });
        return true;
      }
      if (action === 'recording' && method === 'POST') {
        if (options.autoReadyOnRecording !== false) state.reportReady = true;
        await ok(route, { uploadStatus: 'stored', durationMs: 742_000 });
        return true;
      }
      if (action === 'link-candidates' && method === 'GET') {
        await ok(route, {
          rows: options.linkCandidates ?? [
            {
              attemptId: LINKED_ATTEMPT,
              setId: SET_ID,
              submittedAt: Date.now() - 86_400_000,
              status: 'scored',
              overall: null,
            },
          ],
        });
        return true;
      }
      if (action === 'link' && method === 'POST') {
        state.linked = true;
        await ok(route, {
          linkState: 'locked',
          linkedAttemptId: LINKED_ATTEMPT,
          overall: 6.5,
        });
        return true;
      }
    }

    const examMatch = path.match(/^\/api\/v1\/ielts\/exams\/([^/]+)(?:\/([a-z-]+))?$/);
    if (examMatch) {
      const attemptId = examMatch[1];
      const action = examMatch[2];
      if (action === 'clock' && method === 'GET') {
        await ok(route, { ...speakingPaper().clock, serverNow: Date.now() });
        return true;
      }
      if (action === 'rescore' && method === 'POST') {
        await ok(route, { status: 'scoring', reportReady: false });
        return true;
      }
      if (action === 'report' && method === 'GET') {
        if (attemptId === RECORDED_ATTEMPT) {
          await ok(route, recordedReport());
          return true;
        }
        const report = liveReport({
          status: options.reportStatus ?? 'scored',
          speakingDetail:
            options.speakingDetail === null ? null : (options.speakingDetail ?? speakingDetail()),
        });
        if (state.linked) {
          report.speakingDetail = {
            ...report.speakingDetail,
            link: { state: 'locked', attemptId: LINKED_ATTEMPT, overall: 6.5 },
          };
        }
        await ok(route, report);
        return true;
      }
    }
    return false;
  };

  const routes = ['**/api/v1/ielts/speaking/**', '**/api/v1/ielts/exams/**'];
  const ready = Promise.all(
    routes.map((pattern) =>
      page.route(pattern, async (route) => {
        if (await handle(route)) return;
        await route.fallback();
      }),
    ),
  );
  return ready.then(() => ({ calls, state }));
}

/** 报告/房间页只需要报告本身时的最小 mock（不走房间）。 */
async function installReportMocks(page: Page, options: MockOptions = {}): Promise<MockApi> {
  return installApiMocks(page, options);
}

async function wsLog(page: Page) {
  return page.evaluate(
    () =>
      (
        window as unknown as {
          __speakingWs: {
            urls: string[];
            sent: Array<Record<string, unknown>>;
            received: Array<Record<string, unknown>>;
            binaries: number;
            closes: number[];
            opened: number;
          };
        }
      ).__speakingWs,
  );
}

// ---------------------------------------------------------------- 场景

test.describe('雅思口语实时 AI', () => {
  test('E1 首页→开始→考场 ready→结束→上传→评分→报告 8 块', async ({ page }) => {
    test.setTimeout(120_000);
    await signIn(page);
    await mockRealtime(page);
    const api = await installApiMocks(page, { autoReadyOnRecording: true });

    await page.goto('/ielts/speaking');
    await expect(page.getByRole('heading', { name: '雅思口语' })).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText('AI 考官 · 合成语音').first()).toBeVisible();

    await page.getByRole('button', { name: '开始模考' }).click();
    await expect(page).toHaveURL(new RegExp(`/ielts/speaking/room/${ATTEMPT}`), {
      timeout: 20_000,
    });
    expect(api.calls.some((call) => call.startsWith(`POST /api/v1/ielts/speaking/sessions`))).toBe(
      true,
    );

    // 设备检查：真实 fake mic 的 3 秒试录回放。
    await expect(page.getByRole('heading', { name: '口语考试入场准备' })).toBeVisible();
    await page.getByRole('button', { name: '开始设备检查' }).click();
    const playbackConfirm = page.getByRole('checkbox', {
      name: /我能听到刚才的回放/,
    });
    await expect(playbackConfirm).toBeVisible({ timeout: 30_000 });
    await playbackConfirm.check();
    await page.getByRole('button', { name: '检查通过，继续' }).click();

    // 录音同意（契约 §8.2 要求 consent=true）。
    await expect(page.getByRole('heading', { name: '录音与 AI 处理同意' })).toBeVisible();
    await page.getByRole('checkbox', { name: /我已阅读并同意录音、AI 处理与保留期说明/ }).check();
    await page.getByRole('button', { name: '同意并开始考试' }).click();

    // WS ready → 考场（麦克风就绪后才能结束）。
    await expect(page.getByRole('button', { name: '结束考试' })).toBeEnabled({
      timeout: 30_000,
    });
    await expect(page.getByText('已连接').first()).toBeVisible();
    await expect(page.getByText('Part 1').first()).toBeVisible();

    const liveWs = await wsLog(page);
    expect(liveWs.urls[0]).toContain('/api/v1/ielts/speaking/live');
    expect(liveWs.sent.some((frame) => frame.type === 'hello')).toBe(true);
    expect(liveWs.binaries, '客户端应通过 WS 上行 PCM 帧').toBeGreaterThan(0);

    await page.getByRole('button', { name: '结束考试' }).click();
    await expect(page.getByRole('heading', { name: '结束本场口语考试？' })).toBeVisible();
    await page.getByRole('button', { name: '确认结束' }).click();

    // 上传 → 轮询 reportReady → 报告页。
    await expect(page).toHaveURL(new RegExp(REPORT_PATH), { timeout: 60_000 });
    await expect(page.getByRole('heading', { name: '口语报告' })).toBeVisible({
      timeout: 30_000,
    });

    const sentFrames = (await wsLog(page)).sent;
    expect(sentFrames.some((frame) => frame.type === 'end')).toBe(true);

    // §2.1 八块。
    await expect(page.getByRole('heading', { level: 1, name: '6.5' })).toBeVisible();
    await expect(page.getByText('这是模拟分，不是雅思官方成绩')).toBeVisible();
    await expect(page.getByText('AI 考官 · 合成语音').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: '四项小分' })).toBeVisible();
    await expect(page.getByText('流利与连贯').first()).toBeVisible();
    await expect(page.getByText('词汇资源').first()).toBeVisible();
    await expect(page.getByText('语法', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: '考官总评' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '逐 Part' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '流利度' })).toBeVisible();
    await expect(page.getByText('语速').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: '发音' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '转写' })).toBeVisible();
    await expect(page.getByText('考生').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: '下一步' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '关联笔试' })).toBeVisible();
    await expect(page.getByText('I very like it').first()).toBeVisible();
    await expect(page.getByTestId('speaking-recording')).toBeVisible();
    await expect(page.getByText('本场用时').first()).toBeVisible();
  });

  test('E2 有效人声不足（voice_too_short）：不出 band，有重考动作', async ({ page }) => {
    await signIn(page);
    await installReportMocks(page, {
      reportStatus: 'score_failed',
      attemptStatus: 'score_failed',
      failureReason: 'voice_too_short',
      speakingDetail: speakingDetail({
        state: 'failed',
        band: null,
        criteria: null,
        comment: null,
        suggestions: [],
        transcript: null,
        turns: [],
        metrics: null,
        pronunciation: null,
        confidence: null,
        recordingUrl: null,
        recordingExpiresInSec: null,
        failureReason: 'voice_too_short',
        voiceMsByPart: { part1: 5_000 },
        voiceMs: 5_000,
      }),
    });

    await page.goto(REPORT_PATH);
    await expect(page.getByRole('heading', { name: '口语报告' })).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByRole('heading', { name: '有效人声不足' })).toBeVisible();
    await expect(page.getByText(/有效人声太短/)).toBeVisible();
    await expect(page.getByRole('link', { name: '重考一次' })).toBeVisible();
    await expect(page.getByText('未出分')).toBeVisible();
    await expect(page.getByRole('heading', { name: '四项小分' })).toHaveCount(0);
    await expect(page.getByText('6.5')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '重试评分' })).toHaveCount(0);
  });

  // §5.5 / §6.7：四种失败态都必须有文案与动作，且不能编造 band。
  const FAILURE_CASES = [
    { reason: 'voice_too_short', title: '有效人声不足', retry: false },
    { reason: 'audio_incomplete', title: '录音不完整', retry: false },
    { reason: 'score_failed', title: '评分未完成', retry: true },
    { reason: 'provider_unavailable', title: 'AI 考官暂时不可用', retry: true },
  ];
  for (const item of FAILURE_CASES) {
    test(`E2b 失败态 ${item.reason} → ${item.title}`, async ({ page }) => {
      await signIn(page);
      await installReportMocks(page, {
        reportStatus: 'score_failed',
        attemptStatus: 'score_failed',
        failureReason: item.reason,
        speakingDetail: speakingDetail({
          state: 'failed',
          band: null,
          criteria: null,
          comment: null,
          suggestions: [],
          transcript: null,
          turns: [],
          metrics: null,
          pronunciation: null,
          confidence: null,
          recordingUrl: null,
          recordingExpiresInSec: null,
          failureReason: item.reason,
        }),
      });

      await page.goto(REPORT_PATH);
      await expect(page.getByRole('heading', { name: item.title })).toBeVisible({
        timeout: 20_000,
      });
      await expect(page.getByRole('link', { name: '重考一次' })).toBeVisible();
      await expect(page.getByRole('heading', { name: '四项小分' })).toHaveCount(0);
      if (item.retry) {
        await expect(page.getByRole('button', { name: '重试评分' })).toBeVisible();
      } else {
        await expect(page.getByRole('button', { name: '重试评分' })).toHaveCount(0);
      }
    });
  }

  test('E5 评分失败（score_failed）：有重试评分入口', async ({ page }) => {
    await signIn(page);
    const api = await installReportMocks(page, {
      reportStatus: 'score_failed',
      attemptStatus: 'score_failed',
      failureReason: 'score_failed',
      speakingDetail: speakingDetail({
        state: 'failed',
        band: null,
        criteria: null,
        comment: null,
        suggestions: [],
        transcript: null,
        turns: [],
        metrics: null,
        pronunciation: null,
        confidence: null,
        recordingUrl: null,
        recordingExpiresInSec: null,
        failureReason: 'score_failed',
      }),
    });

    await page.goto(REPORT_PATH);
    await expect(page.getByRole('heading', { name: '评分未完成' })).toBeVisible({
      timeout: 20_000,
    });
    const retry = page.getByRole('button', { name: '重试评分' });
    await expect(retry).toBeVisible();
    await retry.click();
    await expect(page.getByText('已重新排队评分，稍后刷新报告。')).toBeVisible();
    expect(api.calls).toContain(`POST /api/v1/ielts/exams/${ATTEMPT}/rescore`);
  });

  test('E6 关联笔试：候选→关联→总分', async ({ page }) => {
    await signIn(page);
    const api = await installReportMocks(page);

    await page.goto(REPORT_PATH);
    await expect(page.getByRole('heading', { name: '关联笔试' })).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText(`笔试 ${LINKED_ATTEMPT}`)).toBeVisible();
    await page.getByRole('button', { name: '关联这场' }).click();

    await expect(page.getByText(/已关联笔试 8001，总分 6\.5/)).toBeVisible();
    expect(api.calls).toContain(`POST /api/v1/ielts/speaking/sessions/${ATTEMPT}/link`);
    // 关联成功后报告页会 refetch，BandHero 出现总分。
    await expect(page.getByText('已关联笔试，总分 6.5')).toBeVisible();
  });

  test('E7 旧 recorded 报告只读不报错', async ({ page }) => {
    await signIn(page);
    await installReportMocks(page);

    await page.goto(`/ielts/records/${RECORDED_ATTEMPT}`);
    await expect(page.getByRole('heading', { name: '考试报告' })).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByRole('heading', { name: '口语小分' })).toBeVisible();
    // 四科卡片里口语 6.5（showBand 被成绩卡占用时单科行会省略）。
    await expect(page.getByText('口语', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: '6.5' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '分段录音' })).toBeVisible();
    await expect(page.getByText('legacy recorded transcript')).toBeVisible();
    // live 场次才有单科报告入口；recorded 不应出现。
    await expect(page.getByText('查看单科口语报告 →')).toHaveCount(0);
  });

  test('E9 会员锁：非会员点开始→解锁弹窗，不创建场次', async ({ page }) => {
    // 已登录但没有任何权限位：配合下面的付款门控补丁 → 会员锁。
    await signIn(page, { token: NO_PERMISSION_TOKEN, permissions: [] });
    // 当前 dev server 的 VITE_ENABLE_PAID_GATE=false；把 useMembership 的付费判断
    // 改成严格按权限位，等价于打开门控（不修改产品代码）。
    let patched = false;
    await page.route('**/src/features/ielts/hooks/useMembership.ts*', async (route) => {
      const response = await route.fetch();
      const source = await response.text();
      const next = source.replace(
        'const isPaid = !featureFlags.enablePaidGate || hasPaidPermission;',
        'const isPaid = hasPaidPermission;',
      );
      if (next === source) {
        await route.fulfill({ response });
        return;
      }
      patched = true;
      await route.fulfill({
        response,
        body: next,
        contentType: 'application/javascript',
      });
    });
    const api = await installApiMocks(page);

    await page.goto('/ielts/speaking');
    await expect(page.getByRole('heading', { name: '雅思口语' })).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText('开通完整练习后才能开始口语模考。')).toBeVisible();
    await page.getByRole('button', { name: '开始模考' }).click();

    await expect(page.getByText('开通完整练习').first()).toBeVisible();
    await expect(page.getByRole('button', { name: '立即开通' })).toBeVisible();
    expect(patched, 'useMembership 的门控判断应被替换').toBe(true);
    expect(
      api.calls.filter((call) => call === 'POST /api/v1/ielts/speaking/sessions'),
      '非会员不能创建场次',
    ).toHaveLength(0);
    await expect(page).toHaveURL(/\/ielts\/speaking$/);
  });

  test('E10 15 分钟到点：服务端 ended reason=timeout，进入结束态', async ({ page }) => {
    test.setTimeout(120_000);
    await signIn(page);
    await mockRealtime(page, { serverTimeout: true });
    await installApiMocks(page, { autoReadyOnRecording: true });

    await page.goto(`/ielts/speaking/room/${ATTEMPT}`);
    await expect(page.getByRole('heading', { name: '口语考试入场准备' })).toBeVisible({
      timeout: 20_000,
    });
    await page.getByRole('button', { name: '开始设备检查' }).click();
    const playbackConfirm = page.getByRole('checkbox', { name: /我能听到刚才的回放/ });
    await expect(playbackConfirm).toBeVisible({ timeout: 30_000 });
    await playbackConfirm.check();
    await page.getByRole('button', { name: '检查通过，继续' }).click();

    await page.getByRole('checkbox', { name: /我已阅读并同意录音、AI 处理与保留期说明/ }).check();
    await page.getByRole('button', { name: '同意并开始考试' }).click();

    // 活跃考场先出现，然后服务端按 timeout 强制收尾。
    await expect(page.getByRole('button', { name: '结束考试' })).toBeEnabled({
      timeout: 30_000,
    });
    const ends = page
      .getByRole('heading', { name: '正在收尾…' })
      .or(page.getByRole('heading', { name: '录音上传 / 评分中' }))
      .or(page.getByRole('heading', { name: '口语报告' }));
    await expect(ends).toBeVisible({ timeout: 30_000 });

    const liveWs = await wsLog(page);
    const ended = liveWs.received.find((event) => event.type === 'ended');
    expect(ended?.reason, '服务端应下发 ended reason=timeout').toBe('timeout');
    expect(await page.getByRole('button', { name: '结束考试' }).count()).toBe(0);
  });
});
