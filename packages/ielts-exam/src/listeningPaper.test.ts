import { describe, expect, it } from 'vitest';
import { buildListeningPaperHtml } from './listeningPaper';
import type { ExamAnswerMap, ExamQuestion } from './types';

function q(qNo: number, questionId: string, example = false): ExamQuestion {
  return {
    questionId,
    qNo,
    qType: 'fill',
    stem: '',
    example,
    maxSelect: null,
    mapMode: null,
    options: [],
  };
}

describe('buildListeningPaperHtml', () => {
  it('replaces {{n}} with inputs keyed by qNo and fills saved answers', () => {
    const html = '<table><tr><td>{{1}}</td><td>{{2}}</td></tr></table>' + '<p>{{11}}</p>';
    const out = buildListeningPaperHtml(html, [q(1, 'a'), q(2, 'b'), q(11, 'k')], {
      a: 'fish',
    } as ExamAnswerMap);
    expect(out).toContain('id="exam-q-a"');
    expect(out).toContain('data-question-id="a"');
    expect(out).toContain('data-question-id="b"');
    expect(out).toContain('data-question-id="k"');
    expect(out).toContain('value="fish"');
    expect(out).toContain('aria-label="第 1 题"');
    expect(out).toContain('aria-label="第 11 题"');
    expect(out).not.toContain('{{');
  });

  it('escapes answer values', () => {
    const out = buildListeningPaperHtml('<p>{{1}}</p>', [q(1, 'a')], {
      a: 'x" onfocus="alert(1)',
    } as ExamAnswerMap);
    expect(out).not.toContain('onfocus="alert(1)"');
    expect(out).toContain('&quot;');
  });

  it('keeps unknown blank numbers visible instead of dropping them', () => {
    const out = buildListeningPaperHtml('<p>{{3}}</p>', [q(1, 'a')], {} as ExamAnswerMap);
    expect(out).toContain('ex-blank-missing');
    expect(out).toContain('>3<');
  });

  it('ignores example questions and strips scripts', () => {
    const out = buildListeningPaperHtml(
      '<script>alert(1)</script><p>{{1}}</p>',
      [q(1, 'a', true)],
      {} as ExamAnswerMap,
    );
    expect(out).not.toContain('<script');
    expect(out).toContain('ex-blank-missing');
  });
});
