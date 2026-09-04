import { Button } from '@qhxh/ui';
import { Lock } from 'lucide-react';
import type { AlevelPaperListItem } from '@qhxh/types';
import { DifficultyStars } from '../../ielts/components/DifficultyStars';
import { formatDuration, seasonLabel, subjectAccent, subjectLabel } from '../utils/labels';

interface PracticeSetCardProps {
  paper: AlevelPaperListItem;
  locked?: boolean;
  onStart: (paper: AlevelPaperListItem) => void;
  onUnlock?: () => void;
}

export function PracticeSetCard({ paper, locked, onStart, onUnlock }: PracticeSetCardProps) {
  return (
    <article className="alevel-paper-card">
      <div className="cover" style={{ background: subjectAccent(paper.subject) }}>
        <span>{paper.year}</span>
        <span style={{ opacity: 0.9 }}>{paper.paperNumber}</span>
      </div>
      <div>
        <div className="title">{paper.title}</div>
        <div className="meta">
          <span>{subjectLabel(paper.subject)}</span>
          {paper.season ? (
            <>
              <span>·</span>
              <span>{seasonLabel(paper.season)}</span>
            </>
          ) : null}
          <span>·</span>
          <span>{paper.questionCount} 题</span>
          <span>·</span>
          <span>{formatDuration(paper.durationSeconds)}</span>
          <span>·</span>
          <DifficultyStars value={paper.difficulty} />
        </div>
        <div className="tags">
          {paper.isFree ? <span className="alevel-tag success">免费体验</span> : null}
          {paper.hasQuestionPaper ? <span className="alevel-tag">有试题包</span> : null}
          {paper.hasMarkScheme ? <span className="alevel-tag">有评分细则</span> : null}
          {paper.practiced ? (
            <span className="alevel-tag muted">
              已练习{paper.lastScore != null ? ` · ${paper.lastScore} 分` : ''}
            </span>
          ) : (
            <span className="alevel-tag muted">未练习</span>
          )}
          {paper.knowledgePoints.slice(0, 3).map((kp) => (
            <span key={kp} className="alevel-tag">
              {kp}
            </span>
          ))}
        </div>
      </div>
      <div className="alevel-paper-actions">
        {locked ? (
          <Button
            label="解锁完整题库"
            variant="secondary"
            size="sm"
            icon={<Lock size={14} />}
            onClick={onUnlock}
          />
        ) : (
          <Button label="开始真题任务" size="sm" onClick={() => onStart(paper)} />
        )}
      </div>
    </article>
  );
}
