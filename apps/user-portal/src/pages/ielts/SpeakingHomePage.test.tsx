import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

// @qhxh/ui 的入口会连带加载 pdfjs（需要 DOMMatrix），jsdom 下用 mock 截断。
vi.mock('react-pdf', () => ({
  Document: () => null,
  Page: () => null,
  pdfjs: { GlobalWorkerOptions: { workerSrc: '' } },
}));

import SpeakingHomePage from './SpeakingHomePage';

const membership = vi.hoisted(() => ({ canPractice: true }));

vi.mock('../../features/ielts/hooks/useMembership', () => ({
  useMembership: () => ({
    canPractice: membership.canPractice,
    isPaid: membership.canPractice,
    isAuthenticated: true,
  }),
}));

interface SummaryFixture {
  currentBand: number | null;
  bestBand: number | null;
  sessions: number;
  criteria: Record<string, number> | null;
  recent: Array<{
    attemptId: string;
    setId: string;
    title: string;
    status: string;
    band: number | null;
    durationSec: number | null;
    submittedAt: number | null;
  }>;
  enabled?: boolean;
}

interface PaperFixture {
  setId: string;
  title: string;
  topic: string | null;
  difficulty: string | null;
  partCount: number;
  durationSec: number;
  lastBand: number | null;
  lastAttemptId: string | null;
  status: string;
}

interface SessionFixture {
  attemptId: string;
  setId: string;
  title: string;
  status: string;
  band: number | null;
  durationSec: number | null;
  submittedAt: number | null;
  failureReason: string | null;
}

const EMPTY_SUMMARY: SummaryFixture = {
  currentBand: null,
  bestBand: null,
  sessions: 0,
  criteria: null,
  recent: [],
};

const SCORED_SUMMARY: SummaryFixture = {
  currentBand: 6.5,
  bestBand: 7,
  sessions: 8,
  criteria: {
    fluencyCoherence: 6.5,
    lexicalResource: 6,
    grammaticalRange: 6,
    pronunciation: 6.5,
  },
  recent: [
    {
      attemptId: '9001',
      setId: '1001',
      title: '2024-01-13 雅思口语',
      status: 'scored',
      band: 6.5,
      durationSec: 742,
      submittedAt: 1760000800000,
    },
  ],
};

const PAPERS: PaperFixture[] = [
  {
    setId: '1001',
    title: '2024-01-13 雅思口语',
    topic: 'Hometown',
    difficulty: 'medium',
    partCount: 3,
    durationSec: 840,
    lastBand: 6.5,
    lastAttemptId: '9001',
    status: 'scored',
  },
  {
    setId: '1002',
    title: '2024-02-03 雅思口语',
    topic: 'Work',
    difficulty: 'hard',
    partCount: 3,
    durationSec: 780,
    lastBand: null,
    lastAttemptId: null,
    status: 'not_started',
  },
];

let summaryFixture: SummaryFixture = EMPTY_SUMMARY;
let papersFixture: PaperFixture[] = [];
let sessionsFixture: SessionFixture[] = [];
let createCalls = 0;
let lastCreateBody: Record<string, unknown> | null = null;

function ok(data: unknown) {
  return HttpResponse.json({ code: 200, msg: 'success', data });
}

const server = setupServer(
  http.get('*/api/v1/ielts/speaking/summary', () => ok(summaryFixture)),
  http.get('*/api/v1/ielts/speaking/papers', () =>
    ok({ rows: papersFixture, total: papersFixture.length, pageNum: 1, pageSize: 50 }),
  ),
  http.get('*/api/v1/ielts/speaking/sessions', () =>
    ok({
      rows: sessionsFixture,
      total: sessionsFixture.length,
      pageNum: 1,
      pageSize: 5,
    }),
  ),
  http.post('*/api/v1/ielts/speaking/sessions', async ({ request }) => {
    createCalls += 1;
    lastCreateBody = (await request.json()) as Record<string, unknown>;
    return ok({
      attemptId: '9100',
      sessionId: '7100',
      ticket: 'ticket-1',
      wsUrl: 'ws://localhost/api/v1/ielts/speaking/live',
      expiresInSec: 60,
      maxSessionSeconds: 900,
      aiDisclosure: 'AI 考官 · 合成语音',
      paper: { attemptId: '9100', kind: 'speaking', parts: [] },
    });
  }),
);

function renderHome(entry = '/ielts/speaking') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[entry]}>
        <SpeakingHomePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeAll(() => {
  // jsdom 没有原生 <dialog> 方法，@qhxh/ui 的 Dialog 会调用它们。
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  server.listen({ onUnhandledRequest: 'error' });
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

beforeEach(() => {
  membership.canPractice = true;
  summaryFixture = EMPTY_SUMMARY;
  papersFixture = [];
  sessionsFixture = [];
  createCalls = 0;
  lastCreateBody = null;
});

describe('SpeakingHomePage', () => {
  it('shows the empty state when there is no band and no paper', async () => {
    renderHome();

    expect(await screen.findByRole('heading', { name: '雅思口语' })).toBeInTheDocument();
    expect(await screen.findByText('完成一次模考后生成。')).toBeInTheDocument();
    expect(await screen.findByText('还没有可考的口语卷')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '开始模考' })).not.toBeInTheDocument();
  });

  it('shows 继续 for an in-progress session instead of 开始模考', async () => {
    summaryFixture = SCORED_SUMMARY;
    papersFixture = PAPERS;
    sessionsFixture = [
      {
        attemptId: '9002',
        setId: '1002',
        title: '2024-02-03 雅思口语',
        status: 'in_progress',
        band: null,
        durationSec: null,
        submittedAt: null,
        failureReason: null,
      },
    ];
    renderHome();

    expect(await screen.findByRole('heading', { name: '继续这场口语' })).toBeInTheDocument();
    const action = await screen.findByRole('button', { name: '继续' });
    expect(action).toBeEnabled();
    expect(screen.queryByRole('button', { name: '开始模考' })).not.toBeInTheDocument();
  });

  it('opens the unlock dialog and never creates a session for a locked member', async () => {
    membership.canPractice = false;
    summaryFixture = SCORED_SUMMARY;
    papersFixture = PAPERS;
    renderHome();

    const start = await screen.findByRole('button', { name: '开始模考' });
    await userEvent.click(start);

    expect(await screen.findByText('开通完整练习')).toBeInTheDocument();
    expect(createCalls).toBe(0);
  });

  it('creates a session for the deep-linked paper and navigates to the room', async () => {
    summaryFixture = SCORED_SUMMARY;
    papersFixture = PAPERS;
    renderHome('/ielts/speaking?setId=1002');

    expect(await screen.findByRole('button', { name: '开始模考' })).toBeInTheDocument();
    expect(await screen.findByText('已选')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '开始模考' }));

    await waitFor(() => expect(createCalls).toBe(1));
    expect(lastCreateBody).toMatchObject({
      setId: '1002',
      source: 'standalone',
      consent: true,
    });
  });

  it('hides the entry when the server switch is off', async () => {
    summaryFixture = { ...SCORED_SUMMARY, enabled: false };
    papersFixture = PAPERS;
    renderHome();

    expect(await screen.findByRole('heading', { name: '口语模考暂未开放' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '开始模考' })).not.toBeInTheDocument();
    expect(createCalls).toBe(0);
  });
});
