import { Lock } from 'lucide-react';

interface FeatureEntryCardProps {
  title: string;
  description: string;
  index: string;
  locked?: boolean;
  onClick: () => void;
}

export function FeatureEntryCard({
  title,
  description,
  index,
  locked,
  onClick,
}: FeatureEntryCardProps) {
  return (
    <button
      type="button"
      className={`alevel-feature-card${locked ? ' locked' : ''}`}
      onClick={onClick}
      aria-label={locked ? `${title}（需开通）` : title}
    >
      <span className="feature-no">{index}</span>
      <div className="title">
        {title}
        {locked ? <Lock size={14} className="lock" aria-hidden /> : null}
      </div>
      <div className="desc">{description}</div>
    </button>
  );
}
