import { ALEVEL_SUBJECT_LABELS, type AlevelSubject, type SubjectNodeDto } from '@qhxh/types';

/** 试卷 subject 为空、或无法归入任何科目文件夹。 */
export const UNASSIGNED_SUBJECT_KEY = '_unassigned';

const CANONICAL_ORDER = [
  'math',
  'further_math',
  'physics',
  'chemistry',
  'biology',
  'economics',
] as const;

/** 与后端 AlevelSubjectCodes 对齐，把管理端历史写法收成同一 code。 */
const ALIASES: Record<string, string> = {
  math: 'math',
  mathematics: 'math',
  al_math: 'math',
  alevel_math: 'math',
  alevelmath: 'math',
  further_math: 'further_math',
  further_mathematics: 'further_math',
  furthermath: 'further_math',
  fm: 'further_math',
  physics: 'physics',
  chemistry: 'chemistry',
  biology: 'biology',
  economics: 'economics',
};

export type SubjectFolder = {
  key: string;
  code: string;
  name: string;
  paperCount: number;
  fromTable: boolean;
};

export function normalizeAlevelSubjectCode(raw?: string | null): string {
  if (!raw) return '';
  let key = raw
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, '_');
  while (key.includes('__')) {
    key = key.replace(/__/g, '_');
  }
  return ALIASES[key] ?? key;
}

export function isAlevelCatalogSubject(subject: SubjectNodeDto): boolean {
  const examType = (subject.examType || '').trim().toLowerCase();
  if (examType === 'ielts') return false;
  const code = normalizeAlevelSubjectCode(subject.code);
  const name = (subject.name || '').trim().toLowerCase();
  if (code === 'ielts' || name === 'ielts' || name === '雅思') return false;
  return examType === 'alevel' || examType === 'all' || examType === '';
}

export function alevelSubjectLabel(code?: string | null, folders?: SubjectFolder[]): string {
  const key = normalizeAlevelSubjectCode(code);
  if (!key) return '未分科';
  const folder = folders?.find((item) => item.key === key);
  if (folder) return folder.name;
  return ALEVEL_SUBJECT_LABELS[key as AlevelSubject] ?? code ?? key;
}

export function buildSubjectFolders(
  subjects: SubjectNodeDto[] | undefined,
  papers: Array<{ subject?: string | null }>,
): SubjectFolder[] {
  const folders = new Map<string, SubjectFolder>();

  for (const subject of subjects || []) {
    if (!isAlevelCatalogSubject(subject)) continue;
    const key =
      normalizeAlevelSubjectCode(subject.code) || normalizeAlevelSubjectCode(subject.name);
    if (!key) continue;
    const existing = folders.get(key);
    if (existing) {
      existing.name = subject.name || existing.name;
      existing.code = subject.code || existing.code;
      existing.fromTable = true;
      continue;
    }
    folders.set(key, {
      key,
      code: subject.code || key,
      name: subject.name || key,
      paperCount: 0,
      fromTable: true,
    });
  }

  let unassigned = 0;
  for (const paper of papers) {
    const key = normalizeAlevelSubjectCode(paper.subject);
    if (!key) {
      unassigned += 1;
      continue;
    }
    const existing = folders.get(key);
    if (existing) {
      existing.paperCount += 1;
      continue;
    }
    folders.set(key, {
      key,
      code: key,
      name: ALEVEL_SUBJECT_LABELS[key as AlevelSubject] ?? paper.subject ?? key,
      paperCount: 1,
      fromTable: false,
    });
  }

  const list = [...folders.values()].sort((a, b) => {
    const ia = CANONICAL_ORDER.indexOf(a.key as (typeof CANONICAL_ORDER)[number]);
    const ib = CANONICAL_ORDER.indexOf(b.key as (typeof CANONICAL_ORDER)[number]);
    const ra = ia < 0 ? CANONICAL_ORDER.length : ia;
    const rb = ib < 0 ? CANONICAL_ORDER.length : ib;
    if (ra !== rb) return ra - rb;
    return a.name.localeCompare(b.name, 'zh');
  });

  if (unassigned > 0) {
    list.push({
      key: UNASSIGNED_SUBJECT_KEY,
      code: '',
      name: '未分科',
      paperCount: unassigned,
      fromTable: false,
    });
  }
  return list;
}

export function paperMatchesFolder(
  paperSubject: string | null | undefined,
  folderKey: string,
): boolean {
  const key = normalizeAlevelSubjectCode(paperSubject);
  const folder = normalizeAlevelSubjectCode(folderKey) || folderKey;
  if (folder === UNASSIGNED_SUBJECT_KEY) return !key;
  return key === folder;
}

export function buildSubjectSelectOptions(
  subjects: SubjectNodeDto[] | undefined,
  current?: string | null,
): { value: string; label: string }[] {
  const folders = buildSubjectFolders(subjects, []);
  const seen = new Set<string>();
  const options: { value: string; label: string }[] = [];

  for (const folder of folders) {
    if (folder.key === UNASSIGNED_SUBJECT_KEY) continue;
    options.push({ value: folder.key, label: folder.name });
    seen.add(folder.key);
  }

  for (const code of CANONICAL_ORDER) {
    if (seen.has(code)) continue;
    options.push({
      value: code,
      label: ALEVEL_SUBJECT_LABELS[code],
    });
    seen.add(code);
  }

  const currentKey = normalizeAlevelSubjectCode(current);
  if (currentKey && !seen.has(currentKey) && currentKey !== UNASSIGNED_SUBJECT_KEY) {
    options.push({
      value: currentKey,
      label: ALEVEL_SUBJECT_LABELS[currentKey as AlevelSubject] ?? currentKey,
    });
  }
  return options;
}

export function defaultSubjectCode(
  options: { value: string }[],
  preferred?: string | null,
): string {
  const preferredKey = normalizeAlevelSubjectCode(preferred);
  if (preferredKey && preferredKey !== UNASSIGNED_SUBJECT_KEY) {
    if (options.some((item) => item.value === preferredKey)) return preferredKey;
    return preferredKey;
  }
  return options[0]?.value || 'math';
}
