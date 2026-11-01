import { useState, type KeyboardEvent } from 'react';
import { Button } from '@astryxdesign/core';
import {
  checkSheetForParts,
  checkSheetForWriting,
  partsForSkill,
  type CheckSheetQuestion,
} from './answerEdit';
import { scrollToQuestion } from './QuestionNav';
import type { ExamAnswerMap, ExamPart, ExamWritingTask } from './types';

export interface CheckPageProps {
  section: 'listening' | 'listening_review' | 'reading' | 'writing';
  parts: ExamPart[];
  tasks: ExamWritingTask[];
  answers: ExamAnswerMap;
  flags: Record<string, boolean>;
  onJump: (questionId: string) => void;
  onBack: () => void;
  onConfirm: () => void;
}

type CheckFilter = 'all' | 'unanswered' | 'flagged' | 'short';

function confirmLabel(section: CheckPageProps['section']): string {
  if (section === 'listening' || section === 'listening_review') return '听力交卷';
  if (section === 'reading') return '确认并进入写作';
  return '确认交卷';
}

function sectionKicker(section: CheckPageProps['section']): string {
  if (section === 'listening' || section === 'listening_review') return 'LISTENING';
  if (section === 'reading') return 'READING';
  return 'WRITING';
}

function sectionNote(section: CheckPageProps['section']): string {
  if (section === 'listening' || section === 'listening_review') {
    return '确认所有答案后再交卷，交卷后进入阅读，不能返回听力。';
  }
  if (section === 'reading') return '确认答案后进入写作，不能返回阅读。';
  return '交卷后不能修改答案。';
}

function actionNote(section: CheckPageProps['section']): string {
  if (section === 'listening' || section === 'listening_review') {
    return '交卷后进入阅读，不能返回听力';
  }
  if (section === 'reading') return '确认后进入写作，不能返回阅读';
  return '交卷后不能修改答案';
}

function matchesFilter(question: CheckSheetQuestion, filter: CheckFilter): boolean {
  if (filter === 'unanswered') return !question.answered;
  if (filter === 'flagged') return question.flagged;
  if (filter === 'short') return question.short === true;
  return true;
}

function emptyCopy(filter: CheckFilter): string {
  if (filter === 'unanswered') return '所有题目都已作答';
  if (filter === 'flagged') return '还没有标记题目';
  if (filter === 'short') return '没有未达字数的作文';
  return '暂无可检查的题目';
}

/** Pre-submit review. Jumping back only changes the view; it never submits. */
export function CheckPage({
  section,
  parts,
  tasks,
  answers,
  flags,
  onJump,
  onBack,
  onConfirm,
}: CheckPageProps) {
  const [filter, setFilter] = useState<CheckFilter>('all');
  const skill =
    section === 'reading'
      ? 'reading'
      : section === 'listening' || section === 'listening_review'
        ? 'listening'
        : null;
  const writingSheet = section === 'writing' ? checkSheetForWriting(tasks, answers, flags) : null;
  const sheet =
    writingSheet ?? checkSheetForParts(skill ? partsForSkill(parts, skill) : [], answers, flags);
  const shortCount = writingSheet?.short ?? 0;
  const percent = sheet.total > 0 ? Math.round((sheet.answered / sheet.total) * 100) : 0;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const ringOffset = circumference * (1 - percent / 100);

  const filters: { key: CheckFilter; label: string; count: number }[] = [
    { key: 'all', label: '全部', count: sheet.total },
    { key: 'unanswered', label: '未答', count: sheet.unanswered },
    { key: 'flagged', label: '已标记', count: sheet.flagged },
    ...(section === 'writing'
      ? [{ key: 'short' as const, label: '未达字数', count: shortCount }]
      : []),
  ];

  const visibleGroups = sheet.groups
    .map((group) => ({
      ...group,
      questions: group.questions.filter((question) => matchesFilter(question, filter)),
    }))
    .filter((group) => group.questions.length > 0);

  const jumpTo = (questionId: string) => {
    onJump(questionId);
    scrollToQuestion(questionId);
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => scrollToQuestion(questionId));
    }
  };

  const onFilterKeyDown = (event: KeyboardEvent<HTMLElement>, index: number) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const step = event.key === 'ArrowRight' ? 1 : -1;
    const next = filters[(index + step + filters.length) % filters.length];
    if (!next) return;
    setFilter(next.key);
    window.requestAnimationFrame(() => {
      document.getElementById(`check-filter-${next.key}`)?.focus();
    });
  };

  return (
    <div className="ex-check">
      <div className="ex-check-scroll">
        <div className="ex-check-inner">
          <header className="ex-check-head">
            <div className="ex-check-head-copy">
              <p className="ex-check-kicker">{sectionKicker(section)} · CHECK</p>
              <h1 className="ex-check-title">检查答案</h1>
              <p className="ex-check-subtitle">{sectionNote(section)}</p>
            </div>
            <div className="ex-check-ring" role="img" aria-label={`已完成 ${percent}%`}>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle className="ex-check-ring-track" cx="60" cy="60" r={radius} />
                <circle
                  className="ex-check-ring-fill"
                  cx="60"
                  cy="60"
                  r={radius}
                  strokeDasharray={circumference}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 60 60)"
                />
              </svg>
              <div className="ex-check-ring-center">
                <strong>{percent}%</strong>
                <span>已完成</span>
              </div>
            </div>
          </header>

          <section className="ex-check-overview" aria-label="完成情况">
            <div className="ex-check-stats">
              <div className="ex-check-stat is-answered">
                <span>已答</span>
                <strong>{sheet.answered}</strong>
                <small>/ {sheet.total}</small>
              </div>
              <div className="ex-check-stat is-unanswered">
                <span>未答</span>
                <strong>{sheet.unanswered}</strong>
                <small>题</small>
              </div>
              <div className="ex-check-stat is-flagged">
                <span>已标记</span>
                <strong>{sheet.flagged}</strong>
                <small>题</small>
              </div>
              {section === 'writing' ? (
                <div className="ex-check-stat is-short">
                  <span>未达字数</span>
                  <strong>{shortCount}</strong>
                  <small>篇</small>
                </div>
              ) : null}
            </div>
            <div className="ex-check-progress" aria-hidden="true">
              <span style={{ width: `${percent}%` }} />
            </div>
          </section>

          <div className="ex-check-filters" role="tablist" aria-label="筛选题目">
            {filters.map((item, index) => (
              <button
                key={item.key}
                id={`check-filter-${item.key}`}
                type="button"
                role="tab"
                aria-selected={filter === item.key}
                aria-controls="check-answer-sheet"
                tabIndex={filter === item.key ? 0 : -1}
                className={`ex-check-filter${filter === item.key ? ' is-active' : ''}`}
                onClick={() => setFilter(item.key)}
                onKeyDown={(event) => onFilterKeyDown(event, index)}
              >
                {item.label}
                <span className="ex-check-filter-count">{item.count}</span>
              </button>
            ))}
          </div>

          <div
            id="check-answer-sheet"
            className="ex-check-sheet"
            role="tabpanel"
            aria-labelledby={`check-filter-${filter}`}
          >
            {visibleGroups.map((group) => (
              <section key={group.key} className="ex-check-group">
                <header className="ex-check-group-head">
                  <h2>{group.title}</h2>
                  {group.range ? <span>{group.range}</span> : null}
                </header>
                <div className="ex-check-grid">
                  {group.questions.map((question) => (
                    <button
                      key={question.questionId}
                      type="button"
                      className={`ex-check-chip${
                        question.answered ? ' is-answered' : ' is-unanswered'
                      }${question.flagged ? ' is-flagged' : ''}${question.wide ? ' is-wide' : ''}`}
                      aria-label={`${question.label}，${
                        question.answered ? '已答' : '未答'
                      }${question.flagged ? '，已标记' : ''}${question.short ? '，未达字数' : ''}`}
                      onClick={() => jumpTo(question.questionId)}
                    >
                      {question.label}
                    </button>
                  ))}
                </div>
              </section>
            ))}
            {visibleGroups.length === 0 ? (
              <div className="ex-check-empty">
                <span className="ex-check-empty-mark" aria-hidden="true">
                  ✓
                </span>
                <p>{emptyCopy(filter)}</p>
                {filter !== 'all' ? (
                  <button
                    type="button"
                    className="ex-check-empty-reset"
                    onClick={() => setFilter('all')}
                  >
                    查看全部题目
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <footer className="ex-check-actions">
        <div className="ex-check-actions-back">
          <Button label="← 返回作答" variant="secondary" onClick={onBack} />
        </div>
        <p className="ex-check-note">
          <i
            className={`ex-check-note-dot${sheet.unanswered === 0 ? ' is-ready' : ''}`}
            aria-hidden="true"
          />
          {sheet.unanswered > 0
            ? `还有 ${sheet.unanswered} 题未答 · ${actionNote(section)}`
            : `全部题目已作答 · ${actionNote(section)}`}
        </p>
        <div className="ex-check-actions-primary">
          <Button label={confirmLabel(section)} variant="primary" onClick={onConfirm} />
        </div>
      </footer>
    </div>
  );
}
