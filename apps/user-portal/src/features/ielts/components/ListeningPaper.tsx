import { useEffect, useRef } from 'react';
import { Card, Stack, Text } from '@qhxh/ui';
import type { QuestionDto } from '@qhxh/types';

interface ListeningPaperProps {
  instruction?: string;
  bodyHtml?: string;
  images?: string[];
  questions: QuestionDto[];
  answers: Record<string | number, unknown>;
  onChange: (questionId: number, value: unknown) => void;
}

function qNoOf(q: QuestionDto, index: number): number {
  return q.qNo ?? q.sortOrder ?? index + 1;
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

/** 整段 HTML 保留表格结构，{{n}} 换成输入框。 */
export function ListeningPaper({
  instruction,
  bodyHtml,
  images,
  questions,
  answers,
  onChange,
}: ListeningPaperProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const byNo = useRef(new Map<number, QuestionDto>());
  byNo.current = new Map(questions.map((q, i) => [qNoOf(q, i), q]));
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !bodyHtml) return;
    const html = bodyHtml.replace(/\{\{(\d+)\}\}/g, (_m, n: string) => {
      const q = byNo.current.get(Number(n));
      const raw = q ? (answers[q.id] ?? answers[String(q.id)]) : '';
      const val = raw == null ? '' : String(raw);
      return `<span class="ielts-blank-wrap"><span class="ielts-blank-no">${n}</span><input class="ielts-blank" data-blank="${n}" value="${escapeAttr(val)}" autocomplete="off" /></span>`;
    });
    root.innerHTML = html;
    const onInput = (e: Event) => {
      const el = e.target as HTMLInputElement | null;
      if (!el?.dataset.blank) return;
      const q = byNo.current.get(Number(el.dataset.blank));
      if (q) onChangeRef.current(q.id, el.value);
    };
    root.addEventListener('input', onInput);
    return () => root.removeEventListener('input', onInput);
    // 只在卷面变化时重建 DOM，避免输入丢焦点
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bodyHtml, questions.map((q) => q.id).join(',')]);

  return (
    <Card padding={4}>
      <Stack gap={3}>
        {instruction ? <Text type="supporting">{instruction}</Text> : null}
        {images?.map((src) => (
          <img
            key={src}
            src={src}
            alt=""
            style={{ maxWidth: '100%', borderRadius: 'var(--radius-element)' }}
          />
        ))}
        {bodyHtml ? <div ref={rootRef} className="ielts-listening-paper" /> : null}
      </Stack>
      <style>{`
        .ielts-listening-paper table {
          width: 100%;
          border-collapse: collapse;
        }
        .ielts-listening-paper td,
        .ielts-listening-paper th {
          border: 1px solid var(--shell-hairline-strong, #00000014);
          padding: 8px 10px;
          vertical-align: top;
        }
        .ielts-blank-wrap {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin: 2px 4px;
        }
        .ielts-blank-no {
          font-size: 12px;
          color: var(--shell-muted, #656565);
          font-variant-numeric: tabular-nums;
        }
        .ielts-blank {
          width: 148px;
          height: 32px;
          border: 1px solid var(--shell-hairline-strong, #00000014);
          border-radius: var(--shell-radius, 4px);
          padding: 0 8px;
          font-size: 14px;
          color: var(--shell-ink, #141414);
          background: var(--shell-surface, #fff);
        }
        .ielts-blank:focus-visible {
          outline: none;
          box-shadow: var(--shell-focus, 0 0 0 2px #f9f8f6, 0 0 0 4px #141414);
        }
      `}</style>
    </Card>
  );
}
