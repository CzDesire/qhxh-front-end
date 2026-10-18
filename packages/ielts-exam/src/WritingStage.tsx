import { useEffect, useState } from 'react';
import {
  Button,
  Heading,
  Layout,
  LayoutPanel,
  Lightbox,
  Stack,
  Text,
  TextArea,
} from '@astryxdesign/core';
import { readTextAnswer, rememberExamWritingClip } from './answerEdit';
import { examCopyClass } from './examCopy';
import { QuestionNav, scrollToQuestion } from './QuestionNav';
import type { ExamAnswerMap, ExamFont, ExamHighlight, ExamWriting, ExamWritingTask } from './types';
import { countWords } from './wordCount';
import {
  ExamNotes,
  HighlightBlock,
  guardWritingDrop,
  guardWritingPaste,
  lockWritingSurface,
  markWritingClipboard,
  writingPassageKey,
} from './widgets';

export interface WritingStageProps {
  writing: ExamWriting;
  font: ExamFont;
  answers: ExamAnswerMap;
  highlights: ExamHighlight[];
  notes: string;
  flags: Record<string, boolean>;
  focusQuestionId: string | null;
  canCheck: boolean;
  onAnswer: (questionId: string, value: string) => void;
  onFlag: (questionId: string) => void;
  onNotes: (notes: string) => void;
  onHighlights: (highlights: ExamHighlight[]) => void;
  onOpenCheck: () => void;
  onFocus: (questionId: string) => void;
}

function TaskImages({ task }: { task: ExamWritingTask }) {
  const [index, setIndex] = useState<number | null>(null);
  if (task.taskKind !== 'chart' || task.imageUrls.length === 0) return null;
  return (
    <Stack gap={2}>
      {task.imageUrls.map((url, imageIndex) => (
        <Stack key={url} gap={2}>
          <img
            src={url}
            alt="图表"
            draggable={false}
            style={{ maxWidth: '100%', height: 'auto' }}
          />
          <Button label="放大" variant="secondary" size="sm" onClick={() => setIndex(imageIndex)} />
        </Stack>
      ))}
      <Lightbox
        isOpen={index != null}
        onOpenChange={(open) => {
          if (!open) setIndex(null);
        }}
        media={task.imageUrls.map((src) => ({ src, alt: '图表' }))}
        index={index ?? 0}
        onIndexChange={setIndex}
        hasZoom
      />
    </Stack>
  );
}

function TaskPrompt({
  task,
  font,
  highlights,
  onHighlights,
}: {
  task: ExamWritingTask;
  font: ExamFont;
  highlights: ExamHighlight[];
  onHighlights: (highlights: ExamHighlight[]) => void;
}) {
  return (
    <Stack gap={3}>
      <Heading level={2}>{`Task ${task.taskNo}`}</Heading>
      {task.taskKind === 'letter' && task.bulletPoints.length > 0 ? (
        <Stack gap={1}>
          <Text type="label">要点</Text>
          {task.bulletPoints.map((point) => (
            <Text key={point} type="body" className={examCopyClass(font)}>
              {point}
            </Text>
          ))}
        </Stack>
      ) : null}
      <TaskImages task={task} />
      <HighlightBlock
        passageKey={writingPassageKey(task.questionId)}
        html={task.promptHtml}
        highlights={highlights}
        font={font}
        onHighlights={onHighlights}
      />
    </Stack>
  );
}

export function WritingStage({
  writing,
  font,
  answers,
  highlights,
  notes,
  flags,
  focusQuestionId,
  canCheck,
  onAnswer,
  onFlag,
  onNotes,
  onHighlights,
  onOpenCheck,
  onFocus,
}: WritingStageProps) {
  const tasks = writing.tasks;
  const [activeId, setActiveId] = useState<string | null>(tasks[0]?.questionId ?? null);
  const active = tasks.find((task) => task.questionId === activeId) ?? tasks[0] ?? null;

  useEffect(() => {
    if (!focusQuestionId) return;
    if (!tasks.some((task) => task.questionId === focusQuestionId)) return;
    if (focusQuestionId !== activeId) {
      setActiveId(focusQuestionId);
      return;
    }
    scrollToQuestion(focusQuestionId);
  }, [activeId, focusQuestionId, tasks]);

  useEffect(() => {
    const mark = (event: Event) => {
      if (!(event instanceof ClipboardEvent)) return;
      const target = event.target;
      if (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) {
        const start = target.selectionStart ?? 0;
        const end = target.selectionEnd ?? 0;
        rememberExamWritingClip(target.value.slice(start, end));
        return;
      }
      rememberExamWritingClip(window.getSelection()?.toString() ?? '');
    };
    document.addEventListener('copy', mark);
    document.addEventListener('cut', mark);
    return () => {
      document.removeEventListener('copy', mark);
      document.removeEventListener('cut', mark);
    };
  }, []);

  const text = active ? readTextAnswer(answers[active.questionId]) : '';
  const words = countWords(text);
  const short = active != null && words < active.minWords;
  const flagged = active != null && flags[active.questionId] === true;

  return (
    <Stack gap={3} style={{ height: '100%', minHeight: 0 }}>
      <Heading level={1}>写作</Heading>
      <Layout
        height="fill"
        style={{ flex: '1 1 auto', minHeight: 0 }}
        start={
          <LayoutPanel width="48%" isScrollable hasDivider label="题干">
            <Stack gap={4}>
              <ExamNotes notes={notes} onNotes={onNotes} />
              {active ? (
                <TaskPrompt
                  task={active}
                  font={font}
                  highlights={highlights}
                  onHighlights={onHighlights}
                />
              ) : null}
            </Stack>
          </LayoutPanel>
        }
        footer={
          <Stack gap={3}>
            <QuestionNav
              mode="writing"
              parts={[]}
              tasks={tasks}
              answers={answers}
              flags={flags}
              currentId={active?.questionId ?? null}
              onSelect={(questionId) => {
                setActiveId(questionId);
                onFocus(questionId);
              }}
            />
            {canCheck ? <Button label="检查" variant="primary" onClick={onOpenCheck} /> : null}
          </Stack>
        }
      >
        <LayoutPanel isScrollable label="作文">
          {active ? (
            <Stack gap={3} id={`exam-q-${active.questionId}`} className="exam-question">
              <Text
                type="body"
                hasTabularNumbers
                style={short ? { color: 'var(--color-warning)' } : undefined}
              >
                {`已写 ${words} 词，至少 ${active.minWords} 词`}
              </Text>
              <TextArea
                ref={lockWritingSurface}
                label={`Task ${active.taskNo}`}
                value={text}
                rows={14}
                hasSpellCheck={false}
                onChange={(value) => onAnswer(active.questionId, value)}
                onCopy={markWritingClipboard}
                onCut={markWritingClipboard}
                onPaste={guardWritingPaste}
                onDrop={guardWritingDrop}
              />
              <Button
                label={flagged ? '取消标记' : '稍后再看'}
                variant={flagged ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => onFlag(active.questionId)}
              />
            </Stack>
          ) : null}
        </LayoutPanel>
      </Layout>
    </Stack>
  );
}
