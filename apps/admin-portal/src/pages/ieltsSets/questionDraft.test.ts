import { describe, expect, it } from 'vitest';
import {
  bodyTextToHtml,
  emptyGroup,
  flattenGroups,
  groupsFromQuestions,
  groupsToPayload,
  groupTitle,
  htmlToBodyText,
  normalizeQuestion,
  reindexGroups,
  resolveBodyText,
  resizeGroup,
} from './questionDraft';

describe('groupTitle', () => {
  it('uses singular for one question', () => {
    expect(groupTitle(3, 3)).toBe('Question 3');
  });
  it('uses an en dash for a range', () => {
    expect(groupTitle(1, 5)).toBe('Questions 1–5');
  });
});

describe('body text ↔ HTML', () => {
  it('turns blank lines into paragraphs', () => {
    const html = bodyTextToHtml('A\nThe ping of a text.\n\nB\nKenya’s operator.');
    expect(html).toContain('<p>A<br>The ping of a text.</p>');
    expect(html).toContain('<p>B<br>Kenya’s operator.</p>');
  });

  it('escapes HTML in plain text', () => {
    expect(bodyTextToHtml('<script>x</script>')).toBe('<p>&lt;script&gt;x&lt;/script&gt;</p>');
  });

  it('strips tags back to text', () => {
    const text = htmlToBodyText(
      '<p><strong>A</strong> Tea is widely consumed.</p><p>Paragraph B continues.</p>',
    );
    expect(text).toContain('A Tea is widely consumed.');
    expect(text).toContain('Paragraph B continues.');
  });

  it('prefers stored bodyText over HTML', () => {
    expect(resolveBodyText('plain', '<p>html</p>')).toBe('plain');
    expect(resolveBodyText('', '<p>Hello</p>')).toBe('Hello');
  });
});

describe('question groups', () => {
  it('wraps a flat question list into one group when no meta exists', () => {
    const questions = [1, 2, 3].map((n) =>
      normalizeQuestion({ qType: 'fill', stem: `Q${n}`, sortOrder: n }, n - 1),
    );
    const groups = groupsFromQuestions(questions, null);
    expect(groups).toHaveLength(1);
    expect(groups[0].questions).toHaveLength(3);
    expect(groups[0].title).toBe('Questions 1–3');
  });

  it('rebuilds groups from from/to metadata', () => {
    const questions = [1, 2, 3, 4, 5].map((n) =>
      normalizeQuestion(
        { qType: n <= 2 ? 'matching' : 'fill', stem: `Q${n}`, sortOrder: n },
        n - 1,
      ),
    );
    const groups = groupsFromQuestions(questions, [
      {
        title: 'Questions 1–2',
        instruction: 'Match the paragraphs.',
        qType: 'matching',
        from: 1,
        to: 2,
      },
      {
        title: 'Questions 3–5',
        instruction: 'NO MORE THAN THREE WORDS',
        qType: 'fill',
        from: 3,
        to: 5,
      },
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0].questions.map((q) => q.sortOrder)).toEqual([1, 2]);
    expect(groups[1].questions.map((q) => q.sortOrder)).toEqual([3, 4, 5]);
    expect(groups[0].instruction).toContain('Match');
    expect(groupsToPayload(groups)[1].from).toBe(3);
    expect(groupsToPayload(groups)[1].to).toBe(5);
  });

  it('resizes a group and reindexes across groups', () => {
    const g1 = emptyGroup(1, 5, 'fill');
    const g2 = emptyGroup(6, 3, 'choice');
    const resized = resizeGroup(g1, 2);
    expect(resized.questions).toHaveLength(2);
    const indexed = reindexGroups([resized, g2]);
    expect(flattenGroups(indexed).map((q) => q.sortOrder)).toEqual([1, 2, 3, 4, 5]);
    expect(indexed[1].title).toBe('Questions 3–5');
  });
});
