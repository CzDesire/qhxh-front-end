import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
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

import SpeakingReportPage from './SpeakingReportPage';

type FailureReason =
  | 'too_short'
  | 'voice_too_short'
  | 'audio_incomplete'
  | 'score_failed'
  | 'provider_unavailable'
  | 'abandoned';

function ok(data: unknown) {
  return HttpResponse.json({ code: 200, msg: 'success', data });
}

const REPORT_BASE = {
  attemptId: '9001',
  kind: 'speaking',
  status: 'scored',
  examType: null,
  setId: '1001',
  submittedAt: 1760000800000,
  submitReason: 'confirm',
  durationMs: 742000,
  voidReason: null,
  disclaimer: '这是模拟分，不是雅思官方成绩',
  scores: { listening: null, reading: null, writing: null, speaking: 6.5, overall: null },
  teacherScore: null,
  writingNotice: null,
  writingDetail: null,
  items: [],
  essays: [],
  audioReplay: null,
  notes: '',
  part2Notes: null,
  portrait: null,
  notesFromTeachers: [],
};

function scoredReport() {
  return {
    ...REPORT_BASE,
    status: 'scored',
    speakingDetail: {
      mode: 'live',
      state: 'scored',
      band: 6.5,
      criteria: {
        fluencyCoherence: 6.5,
        lexicalResource: 6,
        grammaticalRange: 6,
        pronunciation: 6.5,
      },
      comment: '整体流利，词汇够用。语法在复杂句上不稳。发音清晰但重音偶有偏差。',
      suggestions: [
        {
          quote: 'I very like it',
          category: 'grammar',
          text: '改成 I really like it',
          turnSeq: 2,
          startMs: 84000,
        },
        {
          quote: 'a lot of thing',
          category: 'grammar',
          text: '改成 a lot of things',
          turnSeq: 4,
          startMs: 96000,
        },
        {
          quote: 'basically',
          category: 'fluency',
          text: '减少填充词，用停顿代替',
          turnSeq: 2,
          startMs: 20000,
        },
        { quote: 'think about', category: 'lexical', text: '可以换成 consider' },
        { quote: 'really', category: 'pronunciation', text: '重音再清楚一点' },
      ],
      transcript: "Examiner: Let's talk about your hometown.\nCandidate: I very like it.",
      turns: [
        {
          seq: 1,
          role: 'examiner',
          part: 1,
          questionId: '11',
          text: "Let's talk about your hometown.",
          startMs: 0,
          endMs: 3200,
        },
        {
          seq: 2,
          role: 'candidate',
          part: 1,
          questionId: '11',
          text: 'I very like it, basically a quiet city.',
          startMs: 3500,
          endMs: 21500,
        },
        {
          seq: 3,
          role: 'examiner',
          part: 2,
          questionId: '0',
          text: 'Describe a place you like.',
          startMs: 30000,
          endMs: 38000,
        },
        {
          seq: 4,
          role: 'candidate',
          part: 2,
          questionId: '0',
          text: 'I want to talk about a lot of thing.',
          startMs: 40000,
          endMs: 100000,
        },
      ],
      recordingUrl: 'https://cdn.example.com/speaking.webm',
      recordingExpiresInSec: 14400,
      durationSec: 742,
      metrics: { wordsPerMinute: 132, maxPauseMs: 2100, fillerCount: 7, pauseRatio: 0.18 },
      pronunciation: { score: 6.5, source: 'omni+acoustic', confidence: 0.72 },
      confidence: 0.82,
      aiDisclosure: 'AI 考官 · 合成语音',
      link: { state: 'none', attemptId: null, overall: null },
      failureReason: null,
      voiceMsByPart: { '1': 190000, '2': 120000, '3': 180000 },
    },
  };
}

function failedReport(reason: FailureReason) {
  return {
    ...REPORT_BASE,
    status: 'score_failed',
    speakingDetail: {
      mode: 'live',
      state: 'failed',
      band: null,
      criteria: null,
      comment: null,
      suggestions: [],
      transcript: null,
      turns: [],
      durationSec: 300,
      voiceMsByPart: { '1': 12000 },
      failureReason: reason,
      link: { state: 'none', attemptId: null, overall: null },
    },
  };
}

let reportFixture: unknown = scoredReport();
let reportError: { code: number; msg: string } | null = null;
let reportCalls = 0;
let linkCalls = 0;
let statusFixture: Record<string, unknown> = {
  attemptId: '9001',
  sessionId: '7100',
  attemptStatus: 'scoring',
  sessionStatus: 'ended',
  reportReady: false,
  failureReason: null,
  updatedAt: 1760000900000,
};
const linkCandidateCalls = { count: 0 };

function okOrError() {
  if (reportError) {
    return HttpResponse.json({
      code: reportError.code,
      msg: reportError.msg,
      data: null,
    });
  }
  return ok(reportFixture);
}

const server = setupServer(
  http.get('*/api/v1/ielts/exams/:attemptId/report', () => {
    reportCalls += 1;
    return okOrError();
  }),
  http.get('*/api/v1/ielts/speaking/sessions/:attemptId/status', () => ok(statusFixture)),
  http.get('*/api/v1/ielts/speaking/sessions/:attemptId/link-candidates', () => {
    linkCandidateCalls.count += 1;
    return ok({
      rows: [
        {
          attemptId: '8001',
          setId: '1001',
          submittedAt: 1759900000000,
          status: 'scored',
          overall: null,
        },
      ],
    });
  }),
  http.post('*/api/v1/ielts/speaking/sessions/:attemptId/link', () => {
    linkCalls += 1;
    return ok({ linkState: 'locked', linkedAttemptId: '8001', overall: 7 });
  }),
);

function renderReport(attemptId = '9001') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/ielts/speaking/report/${attemptId}`]}>
        <Routes>
          <Route path="/ielts/speaking/report/:attemptId" element={<SpeakingReportPage />} />
          <Route path="/ielts/speaking" element={<div>口语首页</div>} />
          <Route path="/ielts/records/:id" element={<div>考试记录</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeAll(() => {
  // jsdom 的 <audio> 没有实现 play()，seek 测试只关心 currentTime。
  vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => server.resetHandlers());
afterAll(() => {
  server.close();
  vi.restoreAllMocks();
});

beforeEach(() => {
  reportFixture = scoredReport();
  reportError = null;
  reportCalls = 0;
  linkCalls = 0;
  linkCandidateCalls.count = 0;
  statusFixture = {
    attemptId: '9001',
    sessionId: '7100',
    attemptStatus: 'scoring',
    sessionStatus: 'ended',
    reportReady: false,
    failureReason: null,
    updatedAt: 1760000900000,
  };
});

describe('SpeakingReportPage', () => {
  it('renders the eight report blocks and seeks the recording from evidence', async () => {
    renderReport();

    // 1. BandHero
    expect(await screen.findByText('雅思口语模拟分（0–9）')).toBeInTheDocument();
    expect(screen.getByText('这是模拟分，不是雅思官方成绩')).toBeInTheDocument();
    expect(screen.getByText('AI 考官 · 合成语音')).toBeInTheDocument();
    expect(screen.getAllByText(/12分22秒/).length).toBeGreaterThan(0);
    expect(screen.getByText(/试卷 1001 · 场次 9001/)).toBeInTheDocument();

    // 2. CriteriaGrid：四项 + band + 理由 + 证据
    expect(screen.getByRole('heading', { name: '四项小分' })).toBeInTheDocument();
    expect(screen.getByText('流利与连贯')).toBeInTheDocument();
    expect(screen.getByText('词汇资源')).toBeInTheDocument();
    expect(screen.getByText('语法')).toBeInTheDocument();
    expect(screen.getAllByText('发音').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('语法在复杂句上不稳')).toBeInTheDocument();

    // 3. 考官总评：comment + 高/低项派生
    expect(screen.getByRole('heading', { name: '考官总评' })).toBeInTheDocument();
    expect(screen.getByText('本场优势')).toBeInTheDocument();
    expect(screen.getByText('优先改进')).toBeInTheDocument();
    expect(screen.getByText(/「语法」6.0，是相对弱的一项/)).toBeInTheDocument();

    // 4. PartBreakdown
    expect(screen.getByRole('heading', { name: '逐 Part' })).toBeInTheDocument();
    expect(screen.getByText(/人声 3分10秒/)).toBeInTheDocument();
    expect(screen.getByText(/人声 2分0秒/)).toBeInTheDocument();
    expect(screen.getByText(/人声 3分0秒/)).toBeInTheDocument();

    // 5. FluencyStats
    expect(screen.getByRole('heading', { name: '流利度' })).toBeInTheDocument();
    expect(screen.getByText('132 词/分钟')).toBeInTheDocument();
    expect(screen.getByText('2.1 秒')).toBeInTheDocument();
    expect(screen.getByText('7 次')).toBeInTheDocument();
    expect(screen.getByText('18%')).toBeInTheDocument();

    // 6. PronunciationCard
    expect(screen.getByText('Omni 音频模型 + 声学特征')).toBeInTheDocument();
    expect(screen.getByText('置信度 72%')).toBeInTheDocument();

    // 7. TranscriptPanel：分角色、证据高亮、点击 seek
    expect(screen.getByRole('heading', { name: '转写' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /考官/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /考生/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/I very like it/).length).toBeGreaterThan(0);

    const audio = screen.getByTestId('speaking-recording') as HTMLAudioElement;
    expect(audio.getAttribute('src')).toBe('https://cdn.example.com/speaking.webm');
    const evidenceButton = screen.getAllByRole('button', { name: /I very like it/ })[0];
    await userEvent.click(evidenceButton);
    expect(audio.currentTime).toBe(84);

    // 8. NextSteps：3 条建议 + 两个动作
    expect(screen.getByRole('heading', { name: '下一步' })).toBeInTheDocument();
    expect(screen.getByText('改成 I really like it')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '再考一次' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '请老师复盘' })).toBeInTheDocument();

    // LinkCard：候选 → 关联 → overall
    expect(await screen.findByText('笔试 8001')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '关联这场' }));
    expect(await screen.findByText(/已关联笔试 8001，总分 7.0/)).toBeInTheDocument();
    expect(linkCalls).toBe(1);
    expect(linkCandidateCalls.count).toBeGreaterThan(0);
    // 关联成功后会 refetch 报告，拿到新的 overall。
    await waitFor(() => expect(reportCalls).toBeGreaterThan(1));
  });

  it('polls the session status after a 40906 report error and then shows the report', async () => {
    reportError = { code: 40906, msg: '尚未交卷，不能看报告' };
    const originalImplementation = reportError;
    let polls = 0;
    server.use(
      http.get('*/api/v1/ielts/exams/:attemptId/report', () => {
        reportCalls += 1;
        if (polls === 0) return okOrError();
        reportError = null;
        return ok(scoredReport());
      }),
      http.get('*/api/v1/ielts/speaking/sessions/:attemptId/status', () => {
        polls += 1;
        return ok({
          ...statusFixture,
          attemptStatus: 'scored',
          reportReady: true,
        });
      }),
    );

    renderReport();

    expect(await screen.findByText('评分中')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('雅思口语模拟分（0–9）')).toBeInTheDocument(), {
      timeout: 4000,
    });
    expect(reportCalls).toBeGreaterThanOrEqual(2);
    // 恢复 fixture，避免影响后续用例
    reportError = originalImplementation;
  });

  it.each<[FailureReason, string]>([
    ['too_short', '有效人声不足'],
    ['voice_too_short', '有效人声不足'],
    ['audio_incomplete', '录音不完整'],
    ['provider_unavailable', 'AI 考官暂时不可用'],
    ['abandoned', '本场已放弃'],
  ])('maps the %s failure to Chinese copy', async (reason, title) => {
    reportFixture = failedReport(reason);
    renderReport();

    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
    expect(screen.getByText('未出分')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '重考一次' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '联系老师复盘' })).toBeInTheDocument();
    expect(screen.queryByText('0.0')).not.toBeInTheDocument();
  });

  it('offers a retry for score_failed and shows the rescore result', async () => {
    reportFixture = failedReport('score_failed');
    renderReport();

    expect(await screen.findByRole('heading', { name: '评分未完成' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重试评分' })).toBeInTheDocument();
    const banner = await screen.findByText(/评分服务没有完成本场评分/);
    expect(banner).toBeInTheDocument();
    expect(within(document.body).queryByText('0.0')).toBeNull();
  });

  it('explains that a recorded attempt has no live report', async () => {
    const recorded = scoredReport();
    recorded.speakingDetail.mode = 'recorded';
    reportFixture = recorded;
    renderReport();

    expect(await screen.findByText('这是旧的录音口语报告')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '查看完整报告' })).toBeInTheDocument();
  });
});
