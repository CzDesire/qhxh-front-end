import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

// @qhxh/ui 的入口会连带加载 pdfjs（需要 DOMMatrix），jsdom 下用 mock 截断。
vi.mock('react-pdf', () => ({
  Document: () => null,
  Page: () => null,
  pdfjs: { GlobalWorkerOptions: { workerSrc: '' } },
}));

import SpeakingHistoryPage from './SpeakingHistoryPage';

function ok(data: unknown) {
  return HttpResponse.json({ code: 200, msg: 'success', data });
}

interface RowFixture {
  attemptId: string;
  setId: string;
  title: string;
  status: string;
  band: number | null;
  durationSec: number | null;
  submittedAt: number | null;
  failureReason: string | null;
}

const SCORED_ROW: RowFixture = {
  attemptId: '9001',
  setId: '1001',
  title: '2024-01-13 雅思口语',
  status: 'scored',
  band: 6.5,
  durationSec: 742,
  submittedAt: 1760000800000,
  failureReason: null,
};

const LATER_SCORED_ROW: RowFixture = {
  attemptId: '9003',
  setId: '1003',
  title: '2024-02-03 雅思口语',
  status: 'scored',
  band: 7,
  durationSec: 800,
  submittedAt: 1760100800000,
  failureReason: null,
};

const FAILED_ROW: RowFixture = {
  attemptId: '9002',
  setId: '1002',
  title: '2024-01-20 雅思口语',
  status: 'score_failed',
  band: null,
  durationSec: 300,
  submittedAt: 1760050800000,
  failureReason: 'too_short',
};

let rowsFixture: RowFixture[] = [];
let lastStatus: string | null = null;
let lastPageNum = 1;

const server = setupServer(
  http.get('*/api/v1/ielts/speaking/sessions', ({ request }) => {
    const url = new URL(request.url);
    lastStatus = url.searchParams.get('status');
    lastPageNum = Number(url.searchParams.get('pageNum') ?? '1');
    const filtered = lastStatus
      ? rowsFixture.filter((row) => row.status === lastStatus)
      : rowsFixture;
    return ok({
      rows: filtered,
      total: filtered.length,
      pageNum: lastPageNum,
      pageSize: 20,
    });
  }),
);

function renderHistory(entry = '/ielts/speaking/history') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/ielts/speaking/history" element={<SpeakingHistoryPage />} />
          <Route path="/ielts/speaking" element={<div>口语首页</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

beforeEach(() => {
  rowsFixture = [];
  lastStatus = null;
  lastPageNum = 1;
});

describe('SpeakingHistoryPage', () => {
  it('lists speaking sessions with band, status and duration', async () => {
    rowsFixture = [SCORED_ROW];
    renderHistory();

    expect(await screen.findByRole('link', { name: '2024-01-13 雅思口语' })).toHaveAttribute(
      'href',
      '/ielts/speaking/report/9001',
    );
    expect(screen.getByText('6.5')).toBeInTheDocument();
    expect(screen.getAllByText('已出分').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('12分22秒')).toBeInTheDocument();
    expect(screen.getByText(/共 1 场/)).toBeInTheDocument();
  });

  it('filters 全部 / 已出分 / 失败 and requests the matching status', async () => {
    rowsFixture = [SCORED_ROW, FAILED_ROW];
    renderHistory();

    expect(await screen.findByRole('link', { name: '2024-01-13 雅思口语' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '2024-01-20 雅思口语' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: '失败' }));
    await waitFor(() => expect(lastStatus).toBe('score_failed'));
    expect(await screen.findByText('判分失败 · 有效人声不足')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '2024-01-13 雅思口语' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: '已出分' }));
    await waitFor(() => expect(lastStatus).toBe('scored'));
    expect(await screen.findByRole('link', { name: '2024-01-13 雅思口语' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '2024-01-20 雅思口语' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: '全部' }));
    await waitFor(() => expect(lastStatus).toBeNull());
  });

  it('shows the empty state', async () => {
    renderHistory();

    expect(await screen.findByText('还没有口语记录')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '去考一场' })).toBeInTheDocument();
  });

  it('draws the band trend when at least two scored sessions exist', async () => {
    rowsFixture = [SCORED_ROW, LATER_SCORED_ROW, FAILED_ROW];
    renderHistory();

    expect(await screen.findByRole('heading', { name: '分数趋势' })).toBeInTheDocument();
    expect(screen.getByText('当前页已出分的场次，按交卷时间排序。')).toBeInTheDocument();
  });
});
