import { readTextAnswer } from './answerEdit';
import { escapeAttr, sanitizeExamHtml } from './examHtml';
import type { ExamAnswerMap, ExamQuestion } from './types';

/**
 * 把听力卷面 HTML 里的 {{n}} 换成输入框。
 *
 * 题号是卷面题号 qNo，不是数组下标；找不到题号时保留一个可见标记，
 * 方便内容侧发现「卷面有空格但没录题」。
 */
export function buildListeningPaperHtml(
  html: string,
  questions: readonly ExamQuestion[],
  answers: ExamAnswerMap,
): string {
  const byNo = new Map<number, ExamQuestion>();
  for (const question of questions) {
    if (!question.example) byNo.set(question.qNo, question);
  }
  return sanitizeExamHtml(html).replace(/\{\{(\d+)\}\}/g, (_match, raw: string) => {
    const no = Number(raw);
    const question = byNo.get(no);
    if (!question) {
      return `<span class="ex-blank-missing" title="卷面第 ${no} 题未录入">${no}</span>`;
    }
    const value = escapeAttr(readTextAnswer(answers[question.questionId]));
    return (
      `<span class="ex-blank-wrap">` +
      `<span class="ex-blank-no">${no}</span>` +
      `<input class="ex-blank" type="text" ` +
      `id="exam-q-${escapeAttr(question.questionId)}" ` +
      `data-question-id="${escapeAttr(question.questionId)}" data-blank="${no}" ` +
      `value="${value}" aria-label="第 ${no} 题" autocomplete="off" spellcheck="false" />` +
      `</span>`
    );
  });
}
