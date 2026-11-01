import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type {
  IeltsPdfIngestView,
  IeltsPdfReportData,
} from '../../features/content/api/ieltsPdfIngest';
import { IeltsPdfIngestPanel } from './IeltsPdfIngestPanel';

// @qhxh/ui 顶层导出 PdfViewer，import 时会拉起 pdfjs-dist（Node 下缺 DOMMatrix）。
// 本用例只测面板逻辑，把 react-pdf 打桩掉即可。
vi.mock('react-pdf', () => ({
  Document: () => null,
  Page: () => null,
  pdfjs: { GlobalWorkerOptions: {}, version: '4.0.0' },
}));

vi.mock('../../features/content/api/ieltsPdfIngest', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../features/content/api/ieltsPdfIngest')>();
  return {
    ...actual,
    fetchLatestPdfIngest: vi.fn(),
    fetchPdfIngestJob: vi.fn(),
    fetchPdfIngestPackage: vi.fn(),
    submitPdfIngest: vi.fn(),
    cancelPdfIngest: vi.fn(),
    applyPdfIngest: vi.fn(),
  };
});

import * as api from '../../features/content/api/ieltsPdfIngest';

const report: IeltsPdfReportData = {
  version: 1,
  summary: {
    pages: 34,
    listening: { sections: 4, units: 40, answers: 41, issues: 0 },
    reading: { sections: 3, units: 40, answers: 40, issues: 2 },
    writing: { tasks: 2, images: 1, issues: 0 },
    speaking: { parts: 0 },
    readiness: {
      passed: false,
      failures: [
        { code: 'LISTENING_AUDIO', path: 'set.examAudioUrl', message: '需要一条连续听力' },
      ],
    },
    reviewFields: 6,
  },
  issues: [
    {
      level: 'warn',
      skill: 'reading',
      section: 2,
      questionNo: 19,
      code: 'STEM_MISSING',
      message: '题干未解析出来，已用 OCR 片段占位',
      suggestion: '请对照原卷补题干',
    },
  ],
  sections: [
    { skill: 'listening', no: 1, status: 'ok', confidence: 1, sourcePages: [2], units: 10 },
  ],
  pageMap: [],
};

function view(overrides: Partial<IeltsPdfIngestView>): IeltsPdfIngestView {
  return {
    id: 44,
    jobId: 'ielts-pdf-25-12f2d8e7',
    setId: 25,
    status: 'idle',
    phase: 'queued',
    phaseLabel: '',
    progress: 0,
    message: null,
    errorMsg: null,
    createdAt: null,
    updatedAt: null,
    packageReady: false,
    applied: false,
    appliedAt: null,
    active: false,
    duplicate: false,
    accepted: false,
    stats: null,
    report: null,
    readiness: null,
    warnings: [],
    applyResult: null,
    ...overrides,
  };
}

function renderPanel() {
  return render(
    <MemoryRouter>
      <IeltsPdfIngestPanel setId={25} />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.mocked(api.fetchLatestPdfIngest).mockReset();
  vi.mocked(api.fetchPdfIngestJob).mockReset();
});

describe('IeltsPdfIngestPanel', () => {
  it('idle 时渲染上传入口', async () => {
    vi.mocked(api.fetchLatestPdfIngest).mockResolvedValue(view({ status: 'idle' }));
    renderPanel();

    expect(await screen.findByText('从 PDF 解析')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: '选择 PDF' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '开始解析' })).toBeDisabled();
    expect(screen.getByText(/单套 PDF，≤50MB/)).toBeInTheDocument();
  });

  it('running 时渲染进度与取消', async () => {
    vi.mocked(api.fetchLatestPdfIngest).mockResolvedValue(
      view({
        status: 'running',
        active: true,
        phase: 'reading',
        phaseLabel: '解析阅读',
        progress: 62,
        message: '解析 reading 2 p11',
      }),
    );
    renderPanel();

    expect(await screen.findByText('进行中 · 解析阅读')).toBeInTheDocument();
    expect(screen.getByText('解析 reading 2 p11')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '取消任务' })).toBeInTheDocument();
  });

  it('done 时渲染报告与载入草稿按钮', async () => {
    vi.mocked(api.fetchLatestPdfIngest).mockResolvedValue(
      view({
        status: 'done',
        progress: 100,
        packageReady: true,
        report,
        readiness: report.summary.readiness,
        warnings: ['题干未解析出来，已用 OCR 片段占位'],
      }),
    );
    renderPanel();

    expect(await screen.findByText('解析报告')).toBeInTheDocument();
    expect(screen.getByText('页数 34')).toBeInTheDocument();
    expect(screen.getByText('听力 4 段/40 单元/41 答案')).toBeInTheDocument();
    expect(screen.getByText('阅读 3 段/40 单元/40 答案')).toBeInTheDocument();
    expect(screen.getByText(/需要一条连续听力/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '载入草稿' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '查看 package' })).toBeInTheDocument();
  });

  it('applied 后渲染成功提示与编辑器深链', async () => {
    vi.mocked(api.fetchLatestPdfIngest).mockResolvedValue(
      view({
        status: 'done',
        packageReady: true,
        applied: true,
        report,
        applyResult: {
          setId: 25,
          setNo: 'C20T1-PARSE-TEST',
          applied: true,
          replayed: false,
          mode: 'upsert',
          created: false,
          sections: 9,
          examPublishStatus: 'draft',
          contentRevision: 12,
          readiness: report.summary.readiness,
          appliedAt: null,
        },
      }),
    );
    renderPanel();

    expect(await screen.findByText('已载入草稿（只影响 draft，未发布）')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '去编辑听力' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '去编辑阅读' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '载入草稿' })).not.toBeInTheDocument();
  });

  it('failed 时渲染错误与重新解析', async () => {
    vi.mocked(api.fetchLatestPdfIngest).mockResolvedValue(
      view({ status: 'failed', errorMsg: 'PDF 已加密，无法解析' }),
    );
    renderPanel();

    expect(await screen.findByText('PDF 已加密，无法解析')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重新解析' })).toBeInTheDocument();
  });

  it('活跃任务会轮询作业接口', async () => {
    vi.mocked(api.fetchLatestPdfIngest).mockResolvedValue(
      view({ status: 'queued', active: true, jobId: 'job-1', phaseLabel: '排队中' }),
    );
    vi.mocked(api.fetchPdfIngestJob).mockResolvedValue(
      view({
        status: 'running',
        active: true,
        jobId: 'job-1',
        phase: 'ocr',
        phaseLabel: 'OCR 识别',
        progress: 15,
      }),
    );
    renderPanel();

    await screen.findByText('排队中 · 排队中');
    await waitFor(() => expect(api.fetchPdfIngestJob).toHaveBeenCalledWith(25, 'job-1'), {
      timeout: 4000,
    });
  });
});
