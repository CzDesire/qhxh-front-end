import type { IeltsBankType } from '@qhxh/types';

export const IELTS_BANKS: {
  id: IeltsBankType;
  label: string;
  description: string;
  hint: string;
}[] = [
  { id: 'listening', label: '听力', description: '独立听力题库', hint: '按套录入 Part 1–4' },
  { id: 'speaking', label: '口语', description: '独立口语题库', hint: '按套录入 Part 1–3' },
  { id: 'reading', label: '阅读', description: '独立阅读题库', hint: '按套录入 Passage 1–3' },
  { id: 'writing', label: '写作', description: '独立写作题库', hint: '按套录入 Task 1–2' },
  { id: 'set', label: '套题', description: '完整模考', hint: '听说读写一套' },
];

export const IELTS_BANK_OPTIONS = IELTS_BANKS.map((b) => ({ value: b.id, label: b.label }));

export function isIeltsBank(value: string | undefined | null): value is IeltsBankType {
  return IELTS_BANKS.some((b) => b.id === value);
}

export function ieltsBankOf(value: string | undefined | null): IeltsBankType {
  return isIeltsBank(value) ? value : 'set';
}

export function ieltsBankMeta(value: string | undefined | null) {
  const id = ieltsBankOf(value);
  return IELTS_BANKS.find((b) => b.id === id)!;
}
