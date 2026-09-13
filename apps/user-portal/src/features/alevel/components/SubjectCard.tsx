import type { AlevelSubjectMeta } from '@qhxh/types';

interface SubjectCardProps {
  subject: AlevelSubjectMeta;
  index: string;
  onClick: (subject: AlevelSubjectMeta) => void;
}

export function SubjectCard({ subject, index, onClick }: SubjectCardProps) {
  const metaBits = [`${subject.setCount} 套`];
  if (subject.questionCount) metaBits.push(`${subject.questionCount} 题`);
  if (subject.latestSeason) metaBits.push(subject.latestSeason);

  return (
    <button
      type="button"
      className="alevel-skill-cell"
      onClick={() => onClick(subject)}
      aria-label={`进入 ${subject.name} 真题`}
    >
      <span className="skill-no">{index}</span>
      <span className="title">{subject.name}</span>
      <span className="skill-meta">{metaBits.join(' · ')}</span>
    </button>
  );
}
