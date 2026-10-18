import {
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type MouseEvent,
} from 'react';
import {
  Button,
  CheckboxInput,
  RadioList,
  RadioListItem,
  Selector,
  Stack,
  Text,
  TextArea,
  TextInput,
} from '@astryxdesign/core';
import {
  assignGroupedKey,
  commitTextAnswer,
  optionPool,
  optionTakenByOther,
  readKeyList,
  readTextAnswer,
  rememberExamWritingClip,
  toggleMultiSelect,
  visibleHelp,
  writingPasteAllowed,
  writingPassageKey,
} from './answerEdit';
import './exam.css';
import { examCopyClass } from './examCopy';
import type {
  ExamAnswerMap,
  ExamAnswerValue,
  ExamFont,
  ExamHighlight,
  ExamQuestion,
  ExamQuestionGroup,
} from './types';

export interface QuestionHandlers {
  onAnswer: (questionId: string, value: ExamAnswerValue) => void;
  onFlag: (questionId: string) => void;
}

function questionLabel(qNo: number): string {
  return `第 ${qNo} 题`;
}

function optionLabel(option: { key: string; label: string }): string {
  return option.label || option.key;
}

export function ExamNotes({ notes, onNotes }: { notes: string; onNotes: (notes: string) => void }) {
  return <TextArea label="笔记" value={notes} onChange={onNotes} rows={4} />;
}

function HelpBlock({ help }: { help: string }) {
  const [open, setOpen] = useState(false);
  const text = visibleHelp(help);
  return (
    <Stack gap={2}>
      <Button
        label={open ? '关闭帮助' : '帮助'}
        variant="secondary"
        size="sm"
        onClick={() => setOpen((value) => !value)}
      />
      {open ? <Text type="body">{text.length > 0 ? text : '没有帮助说明'}</Text> : null}
    </Stack>
  );
}

function ExampleBlock({ question, font }: { question: ExamQuestion; font: ExamFont }) {
  return (
    <Stack
      gap={2}
      className={`exam-question ${examCopyClass(font)}`}
      id={`exam-q-${question.questionId}`}
    >
      <Text type="label">示例</Text>
      <Text type="body" className={examCopyClass(font)}>
        {question.stem}
      </Text>
    </Stack>
  );
}

function FillControl({
  question,
  answers,
  font,
  onAnswer,
}: {
  question: ExamQuestion;
  answers: ExamAnswerMap;
  font: ExamFont;
  onAnswer: QuestionHandlers['onAnswer'];
}) {
  return (
    <Stack gap={2}>
      <Text type="body" className={examCopyClass(font)}>
        {question.stem}
      </Text>
      <TextInput
        label={questionLabel(question.qNo)}
        value={readTextAnswer(answers[question.questionId])}
        onChange={(value) => {
          const next = commitTextAnswer(answers, question, value);
          if (next === answers) return;
          onAnswer(question.questionId, next[question.questionId] ?? '');
        }}
      />
    </Stack>
  );
}

function ChoiceControl({
  question,
  options,
  answers,
  font,
  onAnswer,
}: {
  question: ExamQuestion;
  options: { key: string; label: string }[];
  answers: ExamAnswerMap;
  font: ExamFont;
  onAnswer: QuestionHandlers['onAnswer'];
}) {
  const current = readTextAnswer(answers[question.questionId]);
  return (
    <Stack gap={2}>
      <Text type="body" className={examCopyClass(font)}>
        {question.stem}
      </Text>
      <RadioList
        label={questionLabel(question.qNo)}
        value={current}
        onChange={(value) => {
          if (question.example) return;
          onAnswer(question.questionId, value);
        }}
      >
        {options.map((option) => (
          <RadioListItem key={option.key} value={option.key} label={optionLabel(option)} />
        ))}
      </RadioList>
    </Stack>
  );
}

function MultiControl({
  question,
  options,
  answers,
  font,
  onAnswer,
}: {
  question: ExamQuestion;
  options: { key: string; label: string }[];
  answers: ExamAnswerMap;
  font: ExamFont;
  onAnswer: QuestionHandlers['onAnswer'];
}) {
  const selected = readKeyList(answers[question.questionId]);
  return (
    <Stack gap={2}>
      <Text type="body" className={examCopyClass(font)}>
        {question.stem}
      </Text>
      <Text type="label">{questionLabel(question.qNo)}</Text>
      {options.map((option) => (
        <CheckboxInput
          key={option.key}
          label={optionLabel(option)}
          value={selected.includes(option.key)}
          onChange={() => {
            if (question.example) return;
            onAnswer(
              question.questionId,
              toggleMultiSelect(selected, option.key, question.maxSelect),
            );
          }}
        />
      ))}
    </Stack>
  );
}

function KeyControl({
  question,
  group,
  answers,
  font,
  onAnswer,
}: {
  question: ExamQuestion;
  group: ExamQuestionGroup;
  answers: ExamAnswerMap;
  font: ExamFont;
  onAnswer: QuestionHandlers['onAnswer'];
}) {
  const options = optionPool(group, question);
  const selected = readKeyList(answers[question.questionId]);
  const current = selected[0] ?? null;
  const apply = (key: string | null) => {
    const next = assignGroupedKey(
      answers,
      group.questions,
      question.questionId,
      key,
      group.optionUseOnce,
    );
    if (next === answers) return;
    const value = next[question.questionId];
    if (Array.isArray(value)) onAnswer(question.questionId, value);
  };
  return (
    <Stack
      gap={2}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event: DragEvent<HTMLElement>) => {
        event.preventDefault();
        const key = event.dataTransfer.getData('text/plain');
        if (key) apply(key);
      }}
    >
      <Text type="body" className={examCopyClass(font)}>
        {question.stem}
      </Text>
      <Selector
        label={questionLabel(question.qNo)}
        hasClear
        placeholder="选择"
        value={current}
        options={options.map((option) => ({
          value: option.key,
          label: optionLabel(option),
          disabled: optionTakenByOther(
            answers,
            group.questions,
            question.questionId,
            option.key,
            group.optionUseOnce,
          ),
        }))}
        onChange={(value) => apply(value)}
      />
      <Stack direction="horizontal" gap={2} wrap="wrap">
        {options.map((option) => {
          const taken = optionTakenByOther(
            answers,
            group.questions,
            question.questionId,
            option.key,
            group.optionUseOnce,
          );
          return (
            <Button
              key={option.key}
              label={optionLabel(option)}
              size="sm"
              variant={current === option.key ? 'primary' : 'secondary'}
              isDisabled={taken}
              draggable={!taken}
              onDragStart={(event) => {
                event.dataTransfer.setData('text/plain', option.key);
                event.dataTransfer.effectAllowed = 'copy';
              }}
              onClick={() => apply(option.key)}
            />
          );
        })}
      </Stack>
    </Stack>
  );
}

function QuestionBlock({
  question,
  group,
  answers,
  flags,
  font,
  onAnswer,
  onFlag,
}: {
  question: ExamQuestion;
  group: ExamQuestionGroup;
  answers: ExamAnswerMap;
  flags: Record<string, boolean>;
  font: ExamFont;
} & QuestionHandlers) {
  if (question.example) return <ExampleBlock question={question} font={font} />;
  const options = optionPool(group, question);
  const qType = question.qType || group.qType;
  let control = (
    <FillControl question={question} answers={answers} font={font} onAnswer={onAnswer} />
  );
  if (qType === 'choice' || qType === 'tfng' || qType === 'ynng') {
    control = (
      <ChoiceControl
        question={question}
        options={options}
        answers={answers}
        font={font}
        onAnswer={onAnswer}
      />
    );
  } else if (qType === 'multi') {
    control = (
      <MultiControl
        question={question}
        options={options}
        answers={answers}
        font={font}
        onAnswer={onAnswer}
      />
    );
  } else if (qType === 'matching' || qType === 'map_label' || qType === 'word_bank') {
    control = (
      <KeyControl
        question={question}
        group={group}
        answers={answers}
        font={font}
        onAnswer={onAnswer}
      />
    );
  }
  const flagged = flags[question.questionId] === true;
  return (
    <Stack gap={2} id={`exam-q-${question.questionId}`} className="exam-question">
      {control}
      <Button
        label={flagged ? '取消标记' : '稍后再看'}
        variant={flagged ? 'primary' : 'secondary'}
        size="sm"
        onClick={() => onFlag(question.questionId)}
      />
    </Stack>
  );
}

export function QuestionGroups({
  groups,
  answers,
  flags,
  font,
  onAnswer,
  onFlag,
}: {
  groups: ExamQuestionGroup[];
  answers: ExamAnswerMap;
  flags: Record<string, boolean>;
  font: ExamFont;
} & QuestionHandlers) {
  return (
    <Stack gap={5}>
      {groups.map((group) => (
        <Stack key={group.groupKey} gap={3}>
          {group.instruction ? <Text type="body">{group.instruction}</Text> : null}
          {group.wordLimitLabel ? <Text type="body">{group.wordLimitLabel}</Text> : null}
          <HelpBlock help={group.help} />
          {group.questions.map((question) => (
            <QuestionBlock
              key={question.questionId}
              question={question}
              group={group}
              answers={answers}
              flags={flags}
              font={font}
              onAnswer={onAnswer}
              onFlag={onFlag}
            />
          ))}
        </Stack>
      ))}
    </Stack>
  );
}

function sanitizeExamHtml(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
}

function rangeOffset(root: HTMLElement, container: Node, offset: number): number | null {
  try {
    const probe = document.createRange();
    probe.setStart(root, 0);
    probe.setEnd(container, offset);
    return probe.toString().length;
  } catch {
    return null;
  }
}

function applyMarks(root: HTMLElement, ranges: ExamHighlight[]): void {
  const merged: { start: number; end: number }[] = [];
  const sorted = ranges
    .filter((range) => range.end > range.start)
    .sort((left, right) => left.start - right.start);
  for (const range of sorted) {
    const last = merged[merged.length - 1];
    if (!last || range.start > last.end) merged.push({ start: range.start, end: range.end });
    else last.end = Math.max(last.end, range.end);
  }
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    nodes.push(current as Text);
    current = walker.nextNode();
  }
  let cursor = 0;
  for (const node of nodes) {
    const len = node.data.length;
    const nodeStart = cursor;
    cursor += len;
    const hits = merged
      .filter((range) => range.start < nodeStart + len && range.end > nodeStart)
      .map((range) => ({
        start: Math.max(0, range.start - nodeStart),
        end: Math.min(len, range.end - nodeStart),
      }));
    if (hits.length === 0 || !node.parentNode) continue;
    const pieces: { text: string; mark: boolean }[] = [];
    let at = 0;
    for (const hit of hits) {
      if (hit.start > at) pieces.push({ text: node.data.slice(at, hit.start), mark: false });
      pieces.push({ text: node.data.slice(hit.start, hit.end), mark: true });
      at = hit.end;
    }
    if (at < len) pieces.push({ text: node.data.slice(at), mark: false });
    const fragment = document.createDocumentFragment();
    for (const piece of pieces) {
      if (!piece.text) continue;
      if (piece.mark) {
        const mark = document.createElement('mark');
        mark.className = 'exam-mark';
        mark.textContent = piece.text;
        fragment.appendChild(mark);
      } else {
        fragment.appendChild(document.createTextNode(piece.text));
      }
    }
    node.parentNode.replaceChild(fragment, node);
  }
}

export function HighlightBlock({
  passageKey,
  html,
  highlights,
  font,
  onHighlights,
}: {
  passageKey: string;
  html: string;
  highlights: ExamHighlight[];
  font: ExamFont;
  onHighlights: (highlights: ExamHighlight[]) => void;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    root.innerHTML = sanitizeExamHtml(html);
    applyMarks(
      root,
      highlights.filter((item) => item.passageKey === passageKey),
    );
  }, [html, highlights, passageKey]);

  const selectionOffsets = () => {
    const root = ref.current;
    const selection = typeof window === 'undefined' ? null : window.getSelection();
    if (!root || !selection || selection.rangeCount === 0 || selection.isCollapsed) return null;
    const range = selection.getRangeAt(0);
    if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null;
    const start = rangeOffset(root, range.startContainer, range.startOffset);
    const end = rangeOffset(root, range.endContainer, range.endOffset);
    if (start == null || end == null || end <= start) return null;
    return { start, end };
  };

  const keepSelection = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
  };

  return (
    <Stack gap={2}>
      <Stack direction="horizontal" gap={2} wrap="wrap">
        <Button
          label="高亮"
          variant="secondary"
          size="sm"
          onMouseDown={keepSelection}
          onClick={() => {
            const offsets = selectionOffsets();
            if (!offsets) return;
            onHighlights([...highlights, { passageKey, start: offsets.start, end: offsets.end }]);
          }}
        />
        <Button
          label="清除高亮"
          variant="secondary"
          size="sm"
          onMouseDown={keepSelection}
          onClick={() => {
            const offsets = selectionOffsets();
            const rest = highlights.filter((item) => item.passageKey !== passageKey);
            if (!offsets) {
              onHighlights(rest);
              return;
            }
            const mine = highlights.filter((item) => item.passageKey === passageKey);
            const kept = mine.filter(
              (item) => item.end <= offsets.start || item.start >= offsets.end,
            );
            onHighlights([...rest, ...kept]);
          }}
        />
      </Stack>
      <Stack
        as="article"
        ref={ref}
        className={`exam-passage ${examCopyClass(font)}`}
        style={{ minHeight: 'var(--spacing-8)' }}
      />
    </Stack>
  );
}

function writingField(node: EventTarget | null): HTMLTextAreaElement | null {
  return node instanceof HTMLTextAreaElement ? node : null;
}

export function markWritingClipboard(event: ClipboardEvent<HTMLElement>): void {
  const field = writingField(event.currentTarget);
  if (!field) return;
  const start = field.selectionStart ?? 0;
  const end = field.selectionEnd ?? 0;
  rememberExamWritingClip(field.value.slice(start, end));
}

export function guardWritingPaste(event: ClipboardEvent<HTMLElement>): void {
  const text = event.clipboardData?.getData('text/plain') ?? '';
  if (!writingPasteAllowed(text)) event.preventDefault();
}

export function guardWritingDrop(event: DragEvent<HTMLElement>): void {
  const text = event.dataTransfer.getData('text/plain');
  if (!writingPasteAllowed(text)) event.preventDefault();
}

export function lockWritingSurface(node: HTMLTextAreaElement | null): void {
  if (!node) return;
  node.spellcheck = false;
  node.autocorrect = false;
  node.autocapitalize = 'off';
}

export { writingPassageKey };
