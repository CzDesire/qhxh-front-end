import { Lock } from 'lucide-react';

interface FeatureEntryCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  locked?: boolean;
  onClick: () => void;
}

export function FeatureEntryCard({
  title,
  description,
  icon,
  locked,
  onClick,
}: FeatureEntryCardProps) {
  return (
    <button
      type="button"
      className={`alevel-feature-card${locked ? ' locked' : ''}`}
      onClick={onClick}
      aria-label={locked ? `${title}（需解锁）` : title}
    >
      <div className="icon-wrap">{icon}</div>
      <div className="title">
        {title}
        {locked && <Lock size={14} aria-hidden />}
      </div>
      <div className="desc">{description}</div>
    </button>
  );
}
