import { Lock } from 'lucide-react';
import type { AlevelPaperListItem } from '@qhxh/types';
import { DifficultyStars } from '../../ielts/components/DifficultyStars';
import { formatDuration, seasonLabel, subjectLabel } from '../utils/labels';

interface PracticeSetCardProps {
  paper: AlevelPaperListItem;
  locked?: boolean;
  onStart: (paper: AlevelPaperListItem) => void;
  onUnlock?: () => void;
}

const BOOK_TONES = ['c18', 'olive', 'stone', 'navy'] as const;

function bookTone(paper: AlevelPaperListItem) {
  const n = Number(String(paper.id).replace(/\D/g, '')) || paper.year || 1;
  return BOOK_TONES[(n - 1) % BOOK_TONES.length];
}

export function PracticeSetCard({ paper, locked, onStart, onUnlock }: PracticeSetCardProps) {
  const progress =
    paper.practiced && paper.lastScore != null
      ? `${paper.lastScore} 分`
      : paper.practiced
        ? '已练习'
        : null;

  return (
    <article className="alevel-set-row">
      <div className={`alevel-book ${bookTone(paper)}`} aria-hidden>
        <span className="yr">{paper.year}</span>
        <span className="no">{paper.paperNumber || 'Paper'}</span>
        <span className="lab">A-Level</span>
      </div>
      <div className="alevel-set-main">
        <div className="title">{paper.title}</div>
        <div className="meta">
          {paper.isFree ? <span className="alevel-tag free">免费</span> : null}
          <span>{subjectLabel(paper.subject)}</span>
          {paper.season ? <span>{seasonLabel(paper.season)}</span> : null}
          {paper.questionCount ? <span>{paper.questionCount} 题</span> : null}
          {paper.durationSeconds ? <span>{formatDuration(paper.durationSeconds)}</span> : null}
          <DifficultyStars value={paper.difficulty} />
        </div>
      </div>
      {progress ? <div className="alevel-set-status">{progress}</div> : null}
      <div className="alevel-set-actions">
        {locked ? (
          <button
            type="button"
            className="shell-cta shell-cta-sm shell-cta-ghost"
            onClick={onUnlock}
          >
            <Lock size={14} aria-hidden />
            开通完整练习
          </button>
        ) : (
          <button type="button" className="shell-cta shell-cta-sm" onClick={() => onStart(paper)}>
            开始
          </button>
        )}
      </div>
    </article>
  );
}
