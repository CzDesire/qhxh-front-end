import { Star } from 'lucide-react';
import type { DifficultyLevel } from '@qhxh/types';

interface DifficultyStarsProps {
  value: DifficultyLevel | number;
  size?: number;
}

export function DifficultyStars({ value, size = 14 }: DifficultyStarsProps) {
  return (
    <span
      style={{ display: 'inline-flex', gap: 2, alignItems: 'center' }}
      aria-label={`难度 ${value}`}
    >
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          size={size}
          fill={i < value ? 'var(--shell-ink, #141414)' : 'transparent'}
          color={i < value ? 'var(--shell-ink, #141414)' : 'var(--shell-muted-2, #a4a4a4)'}
        />
      ))}
    </span>
  );
}
