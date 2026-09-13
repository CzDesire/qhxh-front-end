import type {
  IeltsListeningAdminOption,
  IeltsListeningQuestionAdmin,
  IeltsQuestionGroupAdmin,
} from '@qhxh/types';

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

export interface DraftQuestionGroup {
  localId: string;
  title: string;
  instruction: string;
  qType: string;
  options: DraftOption[];
  questions: DraftQuestion[];
}

export const OPTION_PRESETS: { id: string; label: string; options: DraftOption[] }[] = [
  {
    id: 'ae',
    label: '段落 A–E',
    options: letterOptions(5),
  },
  {
    id: 'ah',
    label: '段落 A–H',
    options: letterOptions(8),
  },
  {
    id: 'tfng',
    label: 'True / False / NG',
    options: [
      { key: 'TRUE', label: 'True' },
      { key: 'FALSE', label: 'False' },
      { key: 'NG', label: 'Not Given' },
    ],
  },
  {
    id: 'ynng',
    label: 'Yes / No / NG',
    options: [
      { key: 'YES', label: 'Yes' },
      { key: 'NO', label: 'No' },
      { key: 'NG', label: 'Not Given' },
    ],
  },
];

function letterOptions(count: number): DraftOption[] {
  return Array.from({ length: count }, (_, i) => {
    const key = String.fromCharCode(65 + i);
    return { key, label: key };
  });
}

export function newLocalId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function groupTitle(from: number, to: number) {
  if (from === to) return `Question ${from}`;
  return `Questions ${from}–${to}`;
}

export function groupRange(questions: DraftQuestion[]): { from: number; to: number } {
  if (!questions.length) return { from: 1, to: 1 };
  const orders = questions.map((q) => q.sortOrder || 0);
  return { from: Math.min(...orders), to: Math.max(...orders) };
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

export function emptyGroup(from: number, count = 5, qType = 'fill'): DraftQuestionGroup {
  const safeCount = Math.max(1, count);
  const questions = Array.from({ length: safeCount }, (_, i) => emptyQuestion(from + i, qType));
  const to = from + safeCount - 1;
  return {
    localId: newLocalId('g'),
    title: groupTitle(from, to),
    instruction: '',
    qType,
    options: hasOptions(qType) ? defaultChoiceOptions() : [],
    questions,
  };
}

export function wrapQuestionsAsGroup(
  questions: DraftQuestion[],
  fallbackType = 'fill',
): DraftQuestionGroup {
  const qType = questions[0]?.qType || fallbackType;
  const { from, to } = groupRange(questions);
  const shared = sharedOptionsOf(questions);
  return {
    localId: newLocalId('g'),
    title: groupTitle(from, to),
    instruction: '',
    qType,
    options: shared.length ? shared : hasOptions(qType) ? defaultChoiceOptions() : [],
    questions: questions.length ? questions : [emptyQuestion(from, qType)],
  };
}

function sharedOptionsOf(questions: DraftQuestion[]): DraftOption[] {
  const withOpts = questions.filter((q) => q.options.some((o) => o.key || o.label));
  if (!withOpts.length) return [];
  const first = JSON.stringify(withOpts[0].options);
  const same = withOpts.every((q) => JSON.stringify(q.options) === first);
  return same ? withOpts[0].options : [];
}

export function groupsFromQuestions(
  questions: DraftQuestion[],
  rawGroups: unknown,
  fallbackType = 'fill',
): DraftQuestionGroup[] {
  const groups = parseGroupMeta(rawGroups);
  if (!groups.length) {
    return questions.length ? [wrapQuestionsAsGroup(questions, fallbackType)] : [];
  }
  const used = new Set<string>();
  const out: DraftQuestionGroup[] = [];
  for (const meta of groups) {
    const from = num(meta.from, 0);
    const to = num(meta.to, 0);
    const qs = from && to ? questions.filter((q) => q.sortOrder >= from && q.sortOrder <= to) : [];
    qs.forEach((q) => used.add(q.localId));
    const qType = normalizeQType(meta.qType, qs[0]?.qType || fallbackType);
    const options = asOptions(meta.options);
    const range = qs.length ? groupRange(qs) : { from, to };
    out.push({
      localId: newLocalId('g'),
      title: str(meta.title) || (range.from && range.to ? groupTitle(range.from, range.to) : ''),
      instruction: str(meta.instruction),
      qType,
      options: options.length ? options : hasOptions(qType) ? defaultChoiceOptions() : [],
      questions: qs,
    });
  }
  const leftover = questions.filter((q) => !used.has(q.localId));
  if (leftover.length) out.push(wrapQuestionsAsGroup(leftover, fallbackType));
  return out.filter((g) => g.questions.length > 0 || g.instruction || g.title);
}

function parseGroupMeta(raw: unknown): IeltsQuestionGroupAdmin[] {
  if (!raw) return [];
  let list: unknown = raw;
  if (typeof raw === 'string') {
    try {
      list = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list.filter((item): item is IeltsQuestionGroupAdmin =>
    Boolean(item && typeof item === 'object'),
  );
}

export function resizeGroup(group: DraftQuestionGroup, count: number): DraftQuestionGroup {
  const { from } = groupRange(
    group.questions.length ? group.questions : [{ sortOrder: 1 } as DraftQuestion],
  );
  const start = group.questions[0]?.sortOrder || from || 1;
  const n = Math.max(1, count);
  let questions = [...group.questions];
  if (questions.length < n) {
    while (questions.length < n) {
      questions.push(emptyQuestion(start + questions.length, group.qType));
    }
  } else if (questions.length > n) {
    questions = questions.slice(0, n);
  }
  questions = questions.map((q, i) => ({
    ...q,
    qType: group.qType,
    sortOrder: start + i,
    options: hasOptions(group.qType) ? q.options : [],
  }));
  const to = start + n - 1;
  const autoOld = group.questions.length
    ? groupTitle(
        group.questions[0].sortOrder,
        group.questions[group.questions.length - 1].sortOrder,
      )
    : '';
  return {
    ...group,
    questions,
    title: !group.title || group.title === autoOld ? groupTitle(start, to) : group.title,
  };
}

export function applyGroupType(group: DraftQuestionGroup, qType: string): DraftQuestionGroup {
  const nextType = qType || group.qType;
  const options = hasOptions(nextType)
    ? group.options.length
      ? group.options
      : defaultChoiceOptions()
    : [];
  return {
    ...group,
    qType: nextType,
    options,
    questions: group.questions.map((q) => ({
      ...q,
      qType: nextType,
      options: hasOptions(nextType) ? (q.options.length ? q.options : options) : [],
    })),
  };
}

export function reindexGroups(groups: DraftQuestionGroup[]): DraftQuestionGroup[] {
  let n = 1;
  return groups.map((g) => {
    const questions = g.questions.map((q) => ({ ...q, sortOrder: n++ }));
    const { from, to } = groupRange(
      questions.length ? questions : [{ sortOrder: n } as DraftQuestion],
    );
    const autoOld = g.questions.length
      ? groupTitle(g.questions[0].sortOrder, g.questions[g.questions.length - 1].sortOrder)
      : '';
    return {
      ...g,
      questions,
      title: !g.title || g.title === autoOld ? groupTitle(from, to) : g.title,
    };
  });
}

export function flattenGroups(groups: DraftQuestionGroup[]): DraftQuestion[] {
  const indexed = reindexGroups(groups);
  return indexed.flatMap((g) =>
    g.questions.map((q) => ({
      ...q,
      qType: q.qType || g.qType,
      options: hasOptions(g.qType) ? g.options : [],
    })),
  );
}

export function groupsToPayload(groups: DraftQuestionGroup[]): IeltsQuestionGroupAdmin[] {
  const indexed = reindexGroups(groups);
  return indexed.map((g) => {
    const { from, to } = groupRange(
      g.questions.length ? g.questions : [{ sortOrder: 1 } as DraftQuestion],
    );
    return {
      title: g.title.trim() || groupTitle(from, to),
      instruction: g.instruction.trim() || undefined,
      qType: g.qType,
      from,
      to: g.questions.length ? to : from,
      options: hasOptions(g.qType) ? g.options.filter((o) => o.key.trim() || o.label.trim()) : [],
    };
  });
}

export function groupSnapshots(groups: DraftQuestionGroup[]) {
  return groups.map((g) => ({
    title: g.title,
    instruction: g.instruction,
    qType: g.qType,
    options: g.options,
    questions: questionSnapshots(g.questions),
  }));
}

export function nextGroupFrom(groups: DraftQuestionGroup[]) {
  const qs = flattenGroups(groups);
  if (!qs.length) return 1;
  return Math.max(...qs.map((q) => q.sortOrder || 0)) + 1;
}

/** 录入用纯文本 → 用户端 HTML。按空行分段，段内换行变 <br>。 */
export function bodyTextToHtml(text: string): string {
  const t = String(text || '')
    .replace(/\r\n/g, '\n')
    .trim();
  if (!t) return '';
  return t
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block.trim()).replace(/\n/g, '<br>')}</p>`)
    .join('\n');
}

/** 已入库 HTML → 录入纯文本。无标签则原样返回。 */
export function htmlToBodyText(html: string): string {
  const raw = String(html || '').replace(/\r\n/g, '\n');
  if (!raw.trim()) return '';
  if (!/<\/?[a-z][\s\S]*>/i.test(raw)) return raw;
  let s = raw;
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<\/p>/gi, '\n\n');
  s = s.replace(/<\/div>/gi, '\n');
  s = s.replace(/<\/h[1-6]>/gi, '\n\n');
  s = s.replace(/<li[^>]*>/gi, '• ');
  s = s.replace(/<\/li>/gi, '\n');
  s = s.replace(/<[^>]+>/g, '');
  s = decodeHtmlEntities(s);
  return s
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function resolveBodyText(bodyText?: unknown, bodyHtml?: unknown): string {
  const text = str(bodyText);
  if (text) return text;
  return htmlToBodyText(str(bodyHtml));
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/gi, '&');
}
