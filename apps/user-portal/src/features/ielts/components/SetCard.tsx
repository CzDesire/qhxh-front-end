import type { MouseEvent } from 'react';
import type { IeltsSetListItem } from '@qhxh/types';
import {
  cardStatusLabel,
  examCardAction,
  examDateTitle,
  examTypeLabel,
  formatEpochMs,
  portraitLines,
} from '../exam/display';
import { DifficultyStars } from './DifficultyStars';

interface SetCardProps {
  set: IeltsSetListItem;
  onStart: (set: IeltsSetListItem) => void;
  onContinue: (set: IeltsSetListItem) => void;
  onRecords: (set: IeltsSetListItem) => void;
  variant?: 'row' | 'card';
}

const BOOK_TONES = ['c18', 'olive', 'stone', 'navy'] as const;

function bookTone(set: IeltsSetListItem) {
  const n =
    Number((set.date || '').slice(5, 7)) || Number(String(set.setId).replace(/\D/g, '')) || 1;
  return BOOK_TONES[(n - 1) % BOOK_TONES.length];
}

function bookNo(set: IeltsSetListItem) {
  if (set.setNo) return set.setNo;
  const day = (set.date || '').slice(8, 10);
  if (/^\d{2}$/.test(day)) return `Test ${Number(day)}`;
  return 'IELTS';
}

function yearLabel(set: IeltsSetListItem) {
  const y = (set.date || '').slice(0, 4);
  return /^\d{4}$/.test(y) ? y : set.setNo || '真题';
}

function SetFacts({ set }: { set: IeltsSetListItem }) {
  const typeLabel = examTypeLabel(set.examType);
  const meta = [typeLabel, set.region].filter(Boolean).join(' · ');
  const lines = portraitLines(set.portraitScore);
  const due = typeof set.homeworkDueAt === 'number' ? formatEpochMs(set.homeworkDueAt) : null;
  return (
    <>
      <div className="meta">
        <span className={`ielts-tag ${set.isFree ? 'free' : 'vip'}`}>
          {set.isFree ? '免费' : '会员'}
        </span>
        {meta ? <span>{meta}</span> : null}
        <DifficultyStars value={set.difficulty} />
      </div>
      {typeof set.attemptCount === 'number' ? (
        <div className="ielts-set-sub">本套已考 {set.attemptCount} 次</div>
      ) : null}
      {due ? <div className="ielts-set-sub">作业截止 {due}</div> : null}
      {lines.length > 0 ? (
        <div className="ielts-set-scores">
          {lines.map((line) => (
            <span key={line} className="pair done">
              <b>{line}</b>
            </span>
          ))}
        </div>
      ) : null}
    </>
  );
}

export function SetCard({ set, onStart, onContinue, onRecords, variant = 'row' }: SetCardProps) {
  const action = examCardAction(set);
  const heading = examDateTitle(set);
  const statusText = cardStatusLabel(set.cardStatus);
  const run = (e?: MouseEvent) => {
    e?.stopPropagation();
    if (action.kind === 'continue') onContinue(set);
    else if (action.kind === 'records') onRecords(set);
    else onStart(set);
  };

  const button = (
    <button
      type="button"
      className={
        action.kind === 'records'
          ? 'shell-cta shell-cta-sm shell-cta-ghost'
          : 'shell-cta shell-cta-sm'
      }
      onClick={run}
    >
      {action.label}
    </button>
  );

  if (variant === 'card') {
    return (
      <div
        className="ielts-set-card"
        role="button"
        tabIndex={0}
        onClick={() => run()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            run();
          }
        }}
      >
        <div className={`cover ielts-book ${bookTone(set)}`}>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', opacity: 0.9 }}>
            {yearLabel(set)}
          </span>
          <span style={{ fontSize: 18, fontWeight: 650, letterSpacing: '-0.02em', marginTop: 2 }}>
            {bookNo(set)}
          </span>
        </div>
        <div className="body">
          <div className="ielts-set-main">
            <div className="date">{heading}</div>
            <SetFacts set={set} />
          </div>
          <div className="ielts-set-card-foot">
            <span className={`ielts-status-mark is-${set.cardStatus ?? 'not_started'}`}>
              {statusText}
            </span>
            <span className="ielts-speaking-closed">口语未开放</span>
          </div>
          {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- isolate button from card click */}
          <div onClick={(e) => e.stopPropagation()}>{button}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="ielts-set-row"
      role="button"
      tabIndex={0}
      onClick={() => run()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          run();
        }
      }}
    >
      <div className={`ielts-book ${bookTone(set)}`} aria-hidden>
        <span className="yr">{yearLabel(set)}</span>
        <span className="no">{bookNo(set)}</span>
        <span className="lab">IELTS</span>
      </div>

      <div className="ielts-set-main">
        <div className="date">{heading}</div>
        <SetFacts set={set} />
      </div>

      <div className="ielts-set-status">
        <span className={`ielts-status-mark is-${set.cardStatus ?? 'not_started'}`}>
          {statusText}
        </span>
        <span className="ielts-speaking-closed">口语未开放</span>
      </div>

      <div className="ielts-set-actions">{button}</div>
    </div>
  );
}
