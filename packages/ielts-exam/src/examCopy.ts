import type { ExamFont } from './types';

/** Article and stem only. Do not put this class on the top bar. */
export function examCopyClass(font: ExamFont): string {
  return font === 'lg' ? 'exam-copy-lg' : 'exam-copy-md';
}
