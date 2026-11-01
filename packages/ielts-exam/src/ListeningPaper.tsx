import { useEffect, useRef } from 'react';
import { readTextAnswer } from './answerEdit';
import { buildListeningPaperHtml } from './listeningPaper';
import type { ExamAnswerMap, ExamQuestion } from './types';

interface ListeningPaperProps {
  html: string;
  instruction?: string | null;
  images?: readonly string[];
  questions: readonly ExamQuestion[];
  answers: ExamAnswerMap;
  onAnswer: (questionId: string, value: string) => void;
  focusQuestionId?: string | null;
}

/**
 * 听力卷面：保留表格/笔记结构，{{n}} 原地换成输入框。
 * 只在卷面或题目集合变化时重建 DOM，答案同步走 value 更新，避免输入丢焦点。
 */
export function ListeningPaper({
  html,
  instruction,
  images,
  questions,
  answers,
  onAnswer,
  focusQuestionId,
}: ListeningPaperProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const questionsRef = useRef(questions);
  questionsRef.current = questions;
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const onAnswerRef = useRef(onAnswer);
  onAnswerRef.current = onAnswer;
  const signature = questions.map((question) => `${question.questionId}:${question.qNo}`).join('|');

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.innerHTML = buildListeningPaperHtml(html, questionsRef.current, answersRef.current);
    const handler = (event: Event) => {
      const input = event.target as HTMLInputElement | null;
      const questionId = input?.dataset?.questionId;
      if (!questionId || !input) return;
      onAnswerRef.current(questionId, input.value);
    };
    root.addEventListener('input', handler);
    return () => root.removeEventListener('input', handler);
  }, [html, signature]);

  useEffect(() => {
    if (!focusQuestionId) return;
    const root = rootRef.current;
    if (!root) return;
    const input = Array.from(
      root.querySelectorAll<HTMLInputElement>('input[data-question-id]'),
    ).find((el) => el.dataset.questionId === focusQuestionId);
    input?.focus({ preventScroll: true });
    document.getElementById(`exam-q-${focusQuestionId}`)?.scrollIntoView({
      block: 'center',
      inline: 'nearest',
    });
  }, [focusQuestionId]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.querySelectorAll<HTMLInputElement>('input[data-question-id]').forEach((input) => {
      if (document.activeElement === input) return;
      const questionId = input.dataset.questionId;
      if (!questionId) return;
      const value = readTextAnswer(answers[questionId]);
      if (input.value !== value) input.value = value;
    });
  }, [answers]);

  return (
    <section className="ex-listen-paper" aria-label="听力卷面">
      {instruction ? <p className="ex-listen-paper-instruction">{instruction}</p> : null}
      {images && images.length > 0 ? (
        <div className="ex-listen-paper-images">
          {images.map((src) => (
            <img key={src} src={src} alt="" loading="lazy" />
          ))}
        </div>
      ) : null}
      <div ref={rootRef} className="ex-listen-paper-body" />
    </section>
  );
}
