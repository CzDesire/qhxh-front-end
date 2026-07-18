import type { AlevelSubjectMeta } from '@qhxh/types';
import { SUBJECT_ACCENT } from '../utils/labels';

interface SubjectCardProps {
  subject: AlevelSubjectMeta;
  onClick: (subject: AlevelSubjectMeta) => void;
}

export function SubjectCard({ subject, onClick }: SubjectCardProps) {
  return (
    <button
      type="button"
      className="alevel-subject-card"
      onClick={() => onClick(subject)}
      aria-label={`进入 ${subject.name} 真题`}
    >
      <div className="cover" style={{ background: SUBJECT_ACCENT[subject.id] }}>
        {subject.name.slice(0, 1)}
      </div>
      <div className="name">{subject.name}</div>
      <div className="meta">
        {subject.questionCount} 题 · {subject.setCount} 套
        <br />
        最近：{subject.latestSeason ?? '—'}
      </div>
    </button>
  );
}
