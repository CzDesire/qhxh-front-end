import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type MouseEvent,
} from 'react';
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
  writingPassageKey,
  writingPasteAllowed,
} from './answerEdit';
import './exam.css';
import { examCopyClass } from './examCopy';
import { sanitizeExamHtml } from './examHtml';
import {
  BookmarkIcon,
  BookIcon,
  ChevronDownIcon,
  EraserIcon,
  HelpIcon,
  HighlighterIcon,
} from './icons';
import type {
  ExamAnswerMap,
  ExamAnswerValue,
  ExamFont,
  ExamHighlight,
  ExamOption,
  ExamQuestion,
  ExamQuestionGroup,
  ExamQType,
} from './types';

export interface QuestionHandlers {
  onAnswer: (questionId: string, value: ExamAnswerValue) => void;
  onFlag: (questionId: string) => void;
}

const TYPE_LABEL: Record<ExamQType, string> = {
  fill: '填空题',
  choice: '单选题',
  multi: '多选题',
  matching: '匹配题',
  tfng: '判断题',
  ynng: '判断题',
  map_label: '地图题',
  word_bank: '选词填空',
  essay: '写作',
  writing: '写作',
};

function questionLabel(qNo: number): string {
  return `第 ${qNo} 题`;
}

function optionLabel(option: { key: string; label: string }): string {
  return option.label || option.key;
}

function optionBadge(key: string): string | null {
  return /^[A-Z]$/.test(key) ? key : null;
}

function optionText(option: ExamOption): string {
  const badge = optionBadge(option.key);
  return badge ? `${badge}. ${optionLabel(option)}` : optionLabel(option);
}

function groupTitle(group: ExamQuestionGroup): string {
  if (group.from === group.to) return `Questions ${group.from}`;
  return `Questions ${group.from}–${group.to}`;
}

function isGroupedType(qType: ExamQType): boolean {
  return qType === 'matching' || qType === 'map_label' || qType === 'word_bank';
}

function bankOptions(group: ExamQuestionGroup): ExamOption[] {
  if (group.options.length > 0) return group.options;
  for (const question of group.questions) {
    if (!question.example && question.options.length > 0) return question.options;
  }
  return [];
}

export function ExamNotes({ notes, onNotes }: { notes: string; onNotes: (notes: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`ex-notes${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="ex-notes-toggle"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <BookIcon size={15} />
        <span className="ex-notes-title">笔记</span>
        <span className="ex-notes-hint">（可折叠，最多4行）</span>
        <ChevronDownIcon size={16} className="ex-notes-chevron" />
      </button>
      {open ? (
        <textarea
          className="ex-notes-input"
          aria-label="笔记"
          rows={4}
          value={notes}
          placeholder="记下阅读或听音时的想法…"
          onChange={(event) => onNotes(event.target.value)}
        />
      ) : null}
    </div>
  );
}

function HelpBlock({ help }: { help: string }) {
  const [open, setOpen] = useState(false);
  const text = visibleHelp(help);
  return (
    <div className="ex-help">
      <button
        type="button"
        className="ex-help-btn"
        aria-label={open ? '关闭帮助' : '帮助'}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <HelpIcon size={16} />
      </button>
      {open ? <p className="ex-help-text">{text.length > 0 ? text : '没有帮助说明'}</p> : null}
    </div>
  );
}

function ExampleBlock({ question, font }: { question: ExamQuestion; font: ExamFont }) {
  return (
    <div className={`ex-qrow ex-qrow--example ${examCopyClass(font)}`}>
      <span className="ex-qno ex-qno--example">例</span>
      <div className="ex-qbody">
        <p className="ex-stem">{question.stem}</p>
      </div>
    </div>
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
    <div className="ex-fill-row">
      <p className={`ex-stem ${examCopyClass(font)}`}>{question.stem}</p>
      <input
        type="text"
        className="ex-fill-input"
        aria-label={questionLabel(question.qNo)}
        value={readTextAnswer(answers[question.questionId])}
        placeholder="填写答案"
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => {
          const next = commitTextAnswer(answers, question, event.target.value);
          if (next === answers) return;
          onAnswer(question.questionId, next[question.questionId] ?? '');
        }}
      />
    </div>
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
  options: ExamOption[];
  answers: ExamAnswerMap;
  font: ExamFont;
  onAnswer: QuestionHandlers['onAnswer'];
}) {
  const current = readTextAnswer(answers[question.questionId]);
  return (
    <fieldset className="ex-choice">
      <legend className="ex-visually-hidden">{questionLabel(question.qNo)}</legend>
      <p className={`ex-stem ${examCopyClass(font)}`}>{question.stem}</p>
      <div className="ex-options">
        {options.map((option) => {
          const checked = current === option.key;
          const badge = optionBadge(option.key);
          return (
            <label
              key={option.key}
              className={`ex-option${checked ? ' is-selected' : ''}${
                question.example ? ' is-disabled' : ''
              }`}
            >
              <input
                type="radio"
                className="ex-option-input"
                name={question.questionId}
                value={option.key}
                checked={checked}
                disabled={question.example}
                onChange={() => {
                  if (question.example) return;
                  onAnswer(question.questionId, option.key);
                }}
              />
              {badge ? (
                <span className="ex-option-key">{badge}</span>
              ) : (
                <span className="ex-option-key ex-option-key--blank" aria-hidden="true" />
              )}
              <span className="ex-option-label">{optionLabel(option)}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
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
  options: ExamOption[];
  answers: ExamAnswerMap;
  font: ExamFont;
  onAnswer: QuestionHandlers['onAnswer'];
}) {
  const selected = readKeyList(answers[question.questionId]);
  return (
    <fieldset className="ex-choice">
      <legend className="ex-visually-hidden">{questionLabel(question.qNo)}</legend>
      <p className={`ex-stem ${examCopyClass(font)}`}>{question.stem}</p>
      <div className="ex-options ex-options--multi">
        {options.map((option) => {
          const checked = selected.includes(option.key);
          const badge = optionBadge(option.key);
          return (
            <label
              key={option.key}
              className={`ex-option${checked ? ' is-selected' : ''}${
                question.example ? ' is-disabled' : ''
              }`}
            >
              <input
                type="checkbox"
                className="ex-option-input"
                name={`${question.questionId}-${option.key}`}
                value={option.key}
                checked={checked}
                disabled={question.example}
                onChange={() => {
                  if (question.example) return;
                  onAnswer(
                    question.questionId,
                    toggleMultiSelect(selected, option.key, question.maxSelect),
                  );
                }}
              />
              {badge ? (
                <span className="ex-option-key">{badge}</span>
              ) : (
                <span className="ex-option-key ex-option-key--blank" aria-hidden="true" />
              )}
              <span className="ex-option-label">{optionLabel(option)}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function KeyControl({
  question,
  group,
  answers,
  font,
  onAnswer,
  onActivate,
}: {
  question: ExamQuestion;
  group: ExamQuestionGroup;
  answers: ExamAnswerMap;
  font: ExamFont;
  onAnswer: QuestionHandlers['onAnswer'];
  onActivate: () => void;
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
    if (value != null) onAnswer(question.questionId, value);
  };
  return (
    <div
      className="ex-match-row"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event: DragEvent<HTMLElement>) => {
        event.preventDefault();
        const key = event.dataTransfer.getData('text/plain');
        if (key) apply(key);
      }}
    >
      <p className={`ex-stem ${examCopyClass(font)}`}>{question.stem}</p>
      <select
        className="ex-select"
        aria-label={questionLabel(question.qNo)}
        value={current ?? ''}
        onFocus={onActivate}
        onClick={onActivate}
        onChange={(event) => apply(event.target.value || null)}
      >
        <option value="">选择答案</option>
        {options.map((option) => (
          <option
            key={option.key}
            value={option.key}
            disabled={optionTakenByOther(
              answers,
              group.questions,
              question.questionId,
              option.key,
              group.optionUseOnce,
            )}
          >
            {optionText(option)}
          </option>
        ))}
      </select>
    </div>
  );
}

function OptionBank({
  options,
  group,
  answers,
  onPick,
}: {
  options: ExamOption[];
  group: ExamQuestionGroup;
  answers: ExamAnswerMap;
  onPick: (key: string) => void;
}) {
  if (options.length === 0) return null;
  return (
    <div className="ex-option-bank" aria-label="可选答案">
      {options.map((option) => {
        const taken = optionTakenByOther(
          answers,
          group.questions,
          '',
          option.key,
          group.optionUseOnce,
        );
        return (
          <button
            key={option.key}
            type="button"
            className={`ex-bank-chip${taken ? ' is-taken' : ''}`}
            draggable={!taken}
            disabled={taken}
            onDragStart={(event) => {
              event.dataTransfer.setData('text/plain', option.key);
              event.dataTransfer.effectAllowed = 'copy';
            }}
            onClick={() => onPick(option.key)}
          >
            {optionText(option)}
          </button>
        );
      })}
    </div>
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
  onActivate,
  isActive,
}: {
  question: ExamQuestion;
  group: ExamQuestionGroup;
  answers: ExamAnswerMap;
  flags: Record<string, boolean>;
  font: ExamFont;
  onAnswer: QuestionHandlers['onAnswer'];
  onFlag: QuestionHandlers['onFlag'];
  onActivate: () => void;
  isActive: boolean;
}) {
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
  } else if (isGroupedType(qType)) {
    control = (
      <KeyControl
        question={question}
        group={group}
        answers={answers}
        font={font}
        onAnswer={onAnswer}
        onActivate={onActivate}
      />
    );
  }
  const flagged = flags[question.questionId] === true;
  return (
    <div
      id={`exam-q-${question.questionId}`}
      className={`ex-qrow${flagged ? ' is-flagged' : ''}${isActive ? ' is-current' : ''}`}
    >
      <span className="ex-qno" aria-hidden="true">
        {question.qNo}
      </span>
      <div className="ex-qbody">{control}</div>
      <button
        type="button"
        className={`ex-flag${flagged ? ' is-on' : ''}`}
        aria-label={`${questionLabel(question.qNo)}${flagged ? '取消标记' : '标记'}`}
        aria-pressed={flagged}
        title={flagged ? '取消标记' : '标记本题'}
        onClick={() => onFlag(question.questionId)}
      >
        <BookmarkIcon size={18} filled={flagged} />
      </button>
    </div>
  );
}

function GroupBlock({
  group,
  answers,
  flags,
  font,
  currentId,
  onAnswer,
  onFlag,
}: {
  group: ExamQuestionGroup;
  answers: ExamAnswerMap;
  flags: Record<string, boolean>;
  font: ExamFont;
  currentId?: string | null;
  onAnswer: QuestionHandlers['onAnswer'];
  onFlag: QuestionHandlers['onFlag'];
}) {
  const first = group.questions.find((question) => !question.example);
  const [activeId, setActiveId] = useState<string | null>(first?.questionId ?? null);
  const qType = first?.qType || group.qType;
  const grouped = isGroupedType(qType);
  const options = grouped ? bankOptions(group) : [];

  const pick = (key: string) => {
    if (!activeId) return;
    const next = assignGroupedKey(answers, group.questions, activeId, key, group.optionUseOnce);
    if (next === answers) return;
    const value = next[activeId];
    if (value != null) onAnswer(activeId, value);
  };

  return (
    <section className="ex-qgroup" aria-labelledby={`group-${group.groupKey}`}>
      <header className="ex-qgroup-head">
        <h3 id={`group-${group.groupKey}`} className="ex-qgroup-title">
          {groupTitle(group)}
        </h3>
        <span className="ex-chip">{TYPE_LABEL[qType] ?? group.qType}</span>
        {group.wordLimitLabel ? (
          <span className="ex-chip ex-chip--limit">{group.wordLimitLabel}</span>
        ) : null}
        {grouped && group.optionUseOnce ? (
          <span className="ex-chip ex-chip--muted">选项只能用一次</span>
        ) : null}
        {group.help ? <HelpBlock help={group.help} /> : null}
      </header>
      {group.instruction ? <p className="ex-qgroup-instruction">{group.instruction}</p> : null}
      {grouped ? (
        <OptionBank options={options} group={group} answers={answers} onPick={pick} />
      ) : null}
      <div className="ex-qlist">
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
            onActivate={() => setActiveId(question.questionId)}
            isActive={currentId === question.questionId}
          />
        ))}
      </div>
    </section>
  );
}

export function QuestionGroups({
  groups,
  answers,
  flags,
  font,
  currentId,
  onAnswer,
  onFlag,
}: {
  groups: ExamQuestionGroup[];
  answers: ExamAnswerMap;
  flags: Record<string, boolean>;
  font: ExamFont;
  currentId?: string | null;
  onAnswer: QuestionHandlers['onAnswer'];
  onFlag: QuestionHandlers['onFlag'];
}) {
  return (
    <div className="ex-qgroups">
      {groups.map((group) => (
        <GroupBlock
          key={group.groupKey}
          group={group}
          answers={answers}
          flags={flags}
          font={font}
          currentId={currentId}
          onAnswer={onAnswer}
          onFlag={onFlag}
        />
      ))}
    </div>
  );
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
  paragraphLabels = false,
}: {
  passageKey: string;
  html: string;
  highlights: ExamHighlight[];
  font: ExamFont;
  onHighlights: (highlights: ExamHighlight[]) => void;
  /** Reading passages show A/B/C paragraph markers. Writing prompts do not. */
  paragraphLabels?: boolean;
}) {
  const rootRef = useRef<HTMLElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [toolbar, setToolbar] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.innerHTML = sanitizeExamHtml(html);
    applyMarks(
      root,
      highlights.filter((item) => item.passageKey === passageKey),
    );
  }, [html, highlights, passageKey]);

  const selectionOffsets = useCallback(() => {
    const root = rootRef.current;
    const selection = typeof window === 'undefined' ? null : window.getSelection();
    if (!root || !selection || selection.rangeCount === 0 || selection.isCollapsed) return null;
    const range = selection.getRangeAt(0);
    if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null;
    const start = rangeOffset(root, range.startContainer, range.startOffset);
    const end = rangeOffset(root, range.endContainer, range.endOffset);
    if (start == null || end == null || end <= start) return null;
    return { start, end };
  }, []);

  const hideToolbar = useCallback(() => setToolbar(null), []);

  const positionToolbar = useCallback(() => {
    if (!selectionOffsets()) {
      hideToolbar();
      return;
    }
    const root = rootRef.current;
    const wrap = wrapRef.current;
    const selection = typeof window === 'undefined' ? null : window.getSelection();
    if (!root || !wrap || !selection || selection.rangeCount === 0) {
      hideToolbar();
      return;
    }
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const wrapRect = wrap.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      hideToolbar();
      return;
    }
    const left = Math.min(
      Math.max(rect.left - wrapRect.left + rect.width / 2, 72),
      Math.max(72, wrapRect.width - 72),
    );
    setToolbar({
      left,
      top: Math.max(8, rect.top - wrapRect.top - 10),
    });
  }, [hideToolbar, selectionOffsets]);

  useEffect(() => {
    const onSelectionChange = () => positionToolbar();
    document.addEventListener('selectionchange', onSelectionChange);
    window.addEventListener('scroll', hideToolbar, true);
    return () => {
      document.removeEventListener('selectionchange', onSelectionChange);
      window.removeEventListener('scroll', hideToolbar, true);
    };
  }, [hideToolbar, positionToolbar]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onMouseUp = () => positionToolbar();
    root.addEventListener('mouseup', onMouseUp);
    return () => root.removeEventListener('mouseup', onMouseUp);
  }, [positionToolbar]);

  const keepSelection = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
  };

  const applyHighlight = () => {
    const offsets = selectionOffsets();
    if (!offsets) return;
    onHighlights([...highlights, { passageKey, start: offsets.start, end: offsets.end }]);
    window.getSelection()?.removeAllRanges();
    hideToolbar();
  };

  const clearHighlight = () => {
    const offsets = selectionOffsets();
    const rest = highlights.filter((item) => item.passageKey !== passageKey);
    if (!offsets) {
      onHighlights(rest);
      hideToolbar();
      return;
    }
    const mine = highlights.filter((item) => item.passageKey === passageKey);
    const kept = mine.filter((item) => item.end <= offsets.start || item.start >= offsets.end);
    onHighlights([...rest, ...kept]);
    window.getSelection()?.removeAllRanges();
    hideToolbar();
  };

  return (
    <div className="ex-passage-wrap" ref={wrapRef}>
      {toolbar ? (
        <div
          className="ex-sel-toolbar"
          style={{ left: toolbar.left, top: toolbar.top }}
          role="toolbar"
          aria-label="选中文字操作"
        >
          <button type="button" onMouseDown={keepSelection} onClick={applyHighlight}>
            <HighlighterIcon size={15} />
            高亮
          </button>
          <span className="ex-sel-divider" aria-hidden="true" />
          <button type="button" onMouseDown={keepSelection} onClick={clearHighlight}>
            <EraserIcon size={15} />
            清除
          </button>
        </div>
      ) : null}
      <article
        ref={rootRef}
        className={`exam-passage ex-read-text ${examCopyClass(font)}${
          paragraphLabels ? ' ex-lettered' : ''
        }`}
      />
    </div>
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
