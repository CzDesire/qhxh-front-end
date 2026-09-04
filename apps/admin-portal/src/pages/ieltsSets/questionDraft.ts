import type { IeltsListeningAdminOption, IeltsListeningQuestionAdmin } from '@qhxh/types';

/** 阅读/写作/口语编辑器共用的题目草稿类型与序列化辅助（语义与 ListeningPartEditor 一致） */

export type DraftOption = IeltsListeningAdminOption;

export interface DraftQuestion {
  localId: string;
  qType: string;
  stem: string;
  options: DraftOption[];
  answerText: string;
  score: number;
  sortOrder: number;
  explanation: string;
}

export interface QTypeSpec {
  value: string;
  label: string;
}

export function hasOptions(qType: string): boolean {
  return qType === 'choice' || qType === 'multi' || qType === 'matching';
}

export function normalizeQuestion(
  raw: IeltsListeningQuestionAdmin,
  index: number,
  fallbackType = 'fill',
): DraftQuestion {
  const qType = normalizeQType(raw.qType || raw.type, fallbackType);
  const options = asOptions(raw.options ?? raw.optionsJson);
  return {
    localId:
      raw.id != null
        ? `q-${raw.id}`
        : `tmp-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    qType,
    stem: str(raw.stem ?? raw.text) || `Question ${raw.sortOrder ?? index + 1}`,
    options: options.length ? options : hasOptions(qType) ? defaultChoiceOptions() : [],
    answerText: answerToText(raw.answer ?? raw.answerJson),
    score: num(raw.score, 1),
    sortOrder: num(raw.sortOrder, index + 1),
    explanation: str(raw.explanation),
  };
}

export function emptyQuestion(sortOrder: number, qType: string): DraftQuestion {
  return {
    localId: `tmp-${Date.now()}-${sortOrder}-${Math.random().toString(36).slice(2, 7)}`,
    qType,
    stem: '',
    options: hasOptions(qType) ? defaultChoiceOptions() : [],
    answerText: '',
    score: 1,
    sortOrder,
    explanation: '',
  };
}

export function questionToPayload(q: DraftQuestion, index: number): Record<string, unknown> {
  return {
    qType: q.qType || 'fill',
    stem: q.stem.trim() || `Question ${q.sortOrder || index + 1}`,
    options: hasOptions(q.qType) ? q.options.filter((o) => o.key.trim() || o.label.trim()) : [],
    answer: toAnswerArray(q.answerText),
    score: q.score || 1,
    sortOrder: q.sortOrder || index + 1,
    explanation: q.explanation.trim() || null,
  };
}

/** 脏检查快照用的题目纯数据投影 */
export function questionSnapshots(questions: DraftQuestion[]) {
  return questions.map((q) => ({
    qType: q.qType,
    stem: q.stem,
    options: q.options,
    answerText: q.answerText,
    score: q.score,
    sortOrder: q.sortOrder,
    explanation: q.explanation,
  }));
}

export function defaultChoiceOptions(): DraftOption[] {
  return [
    { key: 'A', label: '' },
    { key: 'B', label: '' },
    { key: 'C', label: '' },
  ];
}

export function nextSortOrder(questions: DraftQuestion[]) {
  if (!questions.length) return 1;
  return Math.max(...questions.map((q) => q.sortOrder || 0)) + 1;
}

export function nextOptionKey(options: DraftOption[]) {
  const used = new Set(options.map((o) => o.key));
  for (let i = 0; i < 26; i += 1) {
    const key = String.fromCharCode(65 + i);
    if (!used.has(key)) return key;
  }
  return String(options.length + 1);
}

/** 对齐后端 IeltsPracticeService.mapQType 的规范化语义 */
export function normalizeQType(raw?: unknown, fallback = 'fill'): string {
  const t = String(raw || fallback).toLowerCase();
  if (t === 'single' || t === 'single_choice' || t === 'choice') return 'choice';
  if (t === 'multiple' || t === 'multiple_choice' || t === 'multi') return 'multi';
  if (t === 'match' || t === 'matching') return 'matching';
  if (t === 'fill_blank' || t === 'blank' || t === 'fill') return 'fill';
  if (t === 'essay' || t === 'writing') return 'essay';
  if (t === 'speaking' || t === 'oral') return 'speaking';
  return t || fallback;
}

export function asOptions(raw: unknown): DraftOption[] {
  if (!raw) return [];
  let list: unknown = raw;
  if (typeof raw === 'string') {
    const t = raw.trim();
    if (!t) return [];
    try {
      list = JSON.parse(t);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list.map((item, i) => {
    if (item && typeof item === 'object') {
      const o = item as Record<string, unknown>;
      return {
        key: str(o.key) || String.fromCharCode(65 + i),
        label: str(o.label ?? o.text),
      };
    }
    return { key: String.fromCharCode(65 + i), label: String(item ?? '') };
  });
}

export function answerToText(raw: unknown): string {
  if (raw == null) return '';
  if (Array.isArray(raw))
    return raw
      .map((x) => String(x ?? '').trim())
      .filter(Boolean)
      .join(' / ');
  if (typeof raw === 'string') {
    const t = raw.trim();
    if (!t) return '';
    if (t.startsWith('[')) {
      try {
        const parsed = JSON.parse(t);
        if (Array.isArray(parsed)) {
          return parsed
            .map((x) => String(x ?? '').trim())
            .filter(Boolean)
            .join(' / ');
        }
      } catch {
        return t;
      }
    }
    return t.replace(/^"+|"+$/g, '');
  }
  return String(raw);
}

export function toAnswerArray(text: string): string[] {
  return text
    .split(/[/|，,;；\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function str(v: unknown): string {
  if (v == null) return '';
  const s = String(v);
  return s === 'null' || s === 'undefined' ? '' : s;
}

export function num(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}
