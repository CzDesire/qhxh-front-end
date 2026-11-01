import { describe, expect, it } from 'vitest';
import {
  asPdfApplyResult,
  asPdfIngestView,
  asPdfReport,
  clampIeltsPdfSection,
  isPdfIngestActive,
  reportJumpPath,
} from './ieltsPdfIngest';

const FULL_VIEW = {
  id: 7,
  jobId: 'ielts-pdf-12-abcd1234',
  setId: 12,
  status: 'done',
  phase: 'report',
  phaseLabel: '生成报告',
  progress: 100,
  message: '解析完成',
  errorMsg: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: 1767225600000,
  packageReady: true,
  applied: false,
  appliedAt: null,
  active: false,
  duplicate: false,
  stats: { units: 80, questions: 80, sections: 7, answers: 80 },
  report: {
    version: 1,
    summary: {
      pages: 34,
      listening: { sections: 4, units: 40, answers: 40, issues: 1 },
      reading: { sections: 3, units: 40, answers: 40, issues: 0 },
      writing: { tasks: 2, images: 1, issues: 0 },
      speaking: { parts: 0 },
      readiness: {
        passed: false,
        failures: [{ code: 'MISSING_ANSWER', path: 'listening[0]', message: '缺少答案' }],
      },
      reviewFields: 3,
    },
    issues: [
      {
        level: 'warn',
        skill: 'listening',
        section: 1,
        questionNo: 5,
        code: 'Q_NO_GAP',
        message: '题号不连续',
        suggestion: '核对第 5 题',
      },
      {
        level: 'info',
        skill: 'reading',
        section: null,
        questionNo: null,
        code: 'NOTE',
        message: '阅读图片已保留',
        suggestion: null,
      },
    ],
    sections: [
      {
        skill: 'listening',
        no: 1,
        status: 'warn',
        confidence: 0.8,
        sourcePages: [3, 4],
        units: 10,
      },
    ],
    pageMap: [{ page: 1, skill: 'listening' }],
  },
  readiness: { passed: false, failures: [] },
  warnings: ['缺少答案'],
};

describe('asPdfIngestView', () => {
  it('parses a full done job view including report and apply result', () => {
    const view = asPdfIngestView({
      ...FULL_VIEW,
      applied: true,
      appliedAt: '2026-01-02T00:00:00.000Z',
      applyResult: {
        setId: 12,
        setNo: 'C18T1',
        applied: true,
        replayed: false,
        mode: 'upsert',
        created: false,
        sections: 7,
        examPublishStatus: 'draft',
        contentRevision: 9,
        readiness: { passed: false, failures: [] },
        appliedAt: '2026-01-02T00:00:00.000Z',
      },
    });

    expect(view.status).toBe('done');
    expect(view.jobId).toBe('ielts-pdf-12-abcd1234');
    expect(view.progress).toBe(100);
    expect(view.report?.summary.pages).toBe(34);
    expect(view.report?.summary.listening).toEqual({
      sections: 4,
      units: 40,
      answers: 40,
      issues: 1,
    });
    expect(view.report?.issues).toHaveLength(2);
    expect(view.report?.issues[0]?.suggestion).toBe('核对第 5 题');
    expect(view.applyResult?.replayed).toBe(false);
    expect(view.applyResult?.sections).toBe(7);
    expect(view.applied).toBe(true);
    expect(view.packageReady).toBe(true);
    expect(view.warnings).toEqual(['缺少答案']);
  });

  it('fills defaults when the backend omits optional fields', () => {
    const view = asPdfIngestView({ status: 'running', jobId: 42 });

    expect(view.jobId).toBe('42');
    expect(view.status).toBe('running');
    expect(view.active).toBe(true);
    expect(view.progress).toBe(0);
    expect(view.report).toBeNull();
    expect(view.readiness).toBeNull();
    expect(view.applyResult).toBeNull();
    expect(view.warnings).toEqual([]);
    expect(view.packageReady).toBe(false);
    expect(view.duplicate).toBe(false);
  });

  it('falls back to idle for unknown statuses and clamps progress', () => {
    const idle = asPdfIngestView(null);
    expect(idle.status).toBe('idle');
    expect(idle.progress).toBe(0);

    expect(asPdfIngestView({ status: 'mystery' }).status).toBe('idle');
    expect(asPdfIngestView({ status: 'running', progress: 150 }).progress).toBe(100);
    expect(asPdfIngestView({ status: 'running', progress: -8 }).progress).toBe(0);
    expect(asPdfIngestView({ status: 'running', progress: '45' }).progress).toBe(45);
  });

  it('derives readiness from report.summary when the top-level field is absent', () => {
    const view = asPdfIngestView({ ...FULL_VIEW, readiness: null });
    expect(view.readiness).toEqual({
      passed: false,
      failures: [{ code: 'MISSING_ANSWER', path: 'listening[0]', message: '缺少答案' }],
    });
  });

  it('ignores malformed report and failure payloads instead of throwing', () => {
    const view = asPdfIngestView({
      status: 'done',
      report: { summary: { readiness: { failures: [{ path: 'x' }, null, 'bad'] } } },
    });
    expect(view.report?.summary.pages).toBe(0);
    expect(view.report?.issues).toEqual([]);
    expect(view.report?.summary.readiness.failures).toEqual([]);
  });
});

describe('asPdfApplyResult', () => {
  it('parses the apply response with defaults', () => {
    const result = asPdfApplyResult({
      setId: 12,
      setNo: 'C18T1',
      applied: true,
      replayed: true,
      mode: 'upsert',
      created: false,
      sections: 7,
      examPublishStatus: 'draft',
      contentRevision: 9,
      readiness: {
        target: null,
        applied: false,
        failures: [{ code: 'X', path: 'writing[0]', message: '缺题目' }],
      },
      appliedAt: '2026-01-02T00:00:00.000Z',
    });
    expect(result?.replayed).toBe(true);
    expect(result?.readiness.failures[0]?.message).toBe('缺题目');
    expect(result?.examPublishStatus).toBe('draft');
  });

  it('returns null for missing payloads', () => {
    expect(asPdfApplyResult(null)).toBeNull();
    expect(asPdfApplyResult('nope')).toBeNull();
  });
});

describe('asPdfReport', () => {
  it('returns null when there is no report object', () => {
    expect(asPdfReport(undefined)).toBeNull();
    expect(asPdfReport([])).toBeNull();
  });
});

describe('isPdfIngestActive', () => {
  it('only treats queued/running/cancelling as active', () => {
    expect(isPdfIngestActive('queued')).toBe(true);
    expect(isPdfIngestActive('running')).toBe(true);
    expect(isPdfIngestActive('cancelling')).toBe(true);
    expect(isPdfIngestActive('done')).toBe(false);
    expect(isPdfIngestActive('failed')).toBe(false);
    expect(isPdfIngestActive('cancelled')).toBe(false);
    expect(isPdfIngestActive('idle')).toBe(false);
    expect(isPdfIngestActive(null)).toBe(false);
  });
});

describe('clampIeltsPdfSection', () => {
  it('keeps valid sections and rejects unknown skills', () => {
    expect(clampIeltsPdfSection('listening', 3)).toBe(3);
    expect(clampIeltsPdfSection('reading', 9)).toBe(3);
    expect(clampIeltsPdfSection('writing', 0)).toBeNull();
    expect(clampIeltsPdfSection('speaking', 2.9)).toBe(2);
    expect(clampIeltsPdfSection('math', 2)).toBeNull();
  });
});

describe('reportJumpPath', () => {
  it('builds the editor deep link with section and question number', () => {
    expect(reportJumpPath(12, 'listening', 2, 7)).toBe(
      '/content/ielts-sets/12?skill=listening&section=2&q=7',
    );
  });

  it('uses the section as writing task number', () => {
    expect(reportJumpPath(12, 'writing', 2)).toBe('/content/ielts-sets/12?skill=writing&section=2');
  });

  it('defaults missing section to 1 and clamps out-of-range sections', () => {
    expect(reportJumpPath(12, 'reading')).toBe('/content/ielts-sets/12?skill=reading&section=1');
    expect(reportJumpPath(12, 'listening', 9)).toBe(
      '/content/ielts-sets/12?skill=listening&section=4',
    );
  });

  it('returns an empty path for an unknown skill', () => {
    expect(reportJumpPath(12, 'math', 1)).toBe('');
  });
});
