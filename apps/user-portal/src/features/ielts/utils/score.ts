import type {
  IeltsPracticeReport,
  IeltsSetDetail,
  IeltsSetListItem,
  IeltsSubject,
  SubjectMeta,
  SubjectScoreBreakdown,
} from '@qhxh/types';

/** Jackson 常把 BigDecimal 序列化成 `"0.00"`，不能直接 `.toFixed`。 */
export function asNumber(value: unknown): number | null {
  if (value == null || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

export function formatScore(value: unknown, digits = 1): string {
  const n = asNumber(value);
  return n == null ? '—' : n.toFixed(digits);
}

function normalizeSubject(s: SubjectMeta): SubjectMeta {
  const score = asNumber(s.score);
  return score == null ? { ...s, score: undefined } : { ...s, score };
}

export function normalizeSetListItem(row: IeltsSetListItem): IeltsSetListItem {
  const userScore = asNumber(row.userScore);
  return {
    ...row,
    date: row.date || '',
    weekday: row.weekday || '',
    subjects: (row.subjects ?? []).map(normalizeSubject),
    userScore: userScore == null ? undefined : userScore,
  };
}

export function setDisplayTitle(set: {
  title?: string;
  setNo?: string;
  date?: string;
  weekday?: string;
}): string {
  if (set.title?.trim()) return set.title.trim();
  if (set.date?.trim()) {
    return set.weekday ? `${set.date}（${set.weekday}）` : set.date;
  }
  return set.setNo?.trim() || '套题';
}

export function skillMetaOf(set: IeltsSetListItem, skill: IeltsSubject): SubjectMeta | undefined {
  return (set.subjects ?? []).find((s) => s.subject === skill);
}

export function availablePartsOf(content?: {
  availableParts?: number[];
  part?: number;
  passage?: number;
  task?: number;
}): number[] {
  if (content?.availableParts?.length) return content.availableParts;
  const current = content?.part ?? content?.passage ?? content?.task;
  return current ? [current] : [1];
}

export function flattenPracticeAnswers(
  answers: Record<string | number, unknown>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(answers)) {
    if (!/^\d+$/.test(key)) continue;
    if (value == null) {
      out[key] = '';
    } else if (typeof value === 'object') {
      const rec = value as { url?: string; text?: string };
      out[key] = rec.url || rec.text || JSON.stringify(value);
    } else {
      out[key] = String(value);
    }
  }
  return out;
}

export function normalizePracticeReport(raw: IeltsPracticeReport): IeltsPracticeReport {
  const subjectsRaw = raw.subjects as unknown;
  let subjects: SubjectScoreBreakdown[] = [];
  if (Array.isArray(subjectsRaw)) {
    subjects = subjectsRaw.map((s) => ({
      ...s,
      score: asNumber(s.score) ?? 0,
      durationSeconds: asNumber(s.durationSeconds) ?? 0,
    }));
  } else if (subjectsRaw && typeof subjectsRaw === 'object') {
    subjects = Object.entries(
      subjectsRaw as Record<string, { score?: unknown; correct?: number; total?: number }>,
    ).map(([key, value]) => ({
      subject: key as IeltsSubject,
      score: asNumber(value?.score) ?? 0,
      durationSeconds: 0,
      correctCount: value?.correct,
      totalCount: value?.total,
    }));
  }
  return {
    ...raw,
    totalScore: asNumber(raw.totalScore) ?? 0,
    bandScore: asNumber(raw.bandScore) ?? 0,
    durationSeconds: asNumber(raw.durationSeconds) ?? 0,
    subjects,
    knowledgePoints: raw.knowledgePoints ?? [],
    wrongQuestions: raw.wrongQuestions ?? [],
  };
}

export function normalizeSetDetail(detail: IeltsSetDetail): IeltsSetDetail {
  const history = (detail.history ?? []).map((h) => ({
    ...h,
    subjects: h.subjects ?? [],
    durationSeconds: asNumber(h.durationSeconds) ?? 0,
    totalScore: asNumber(h.totalScore) ?? 0,
  }));
  const overallProgress = asNumber(detail.overallProgress) ?? 0;
  const difficulty = asNumber(detail.difficulty) ?? 3;
  const difficultyLabel =
    detail.difficultyLabel || (difficulty <= 2 ? '简单' : difficulty === 3 ? '中等' : '偏难');
  return {
    ...detail,
    date: detail.date || '',
    weekday: detail.weekday || '',
    difficultyLabel,
    subjects: (detail.subjects ?? []).map(normalizeSubject),
    overallProgress,
    history,
  };
}
