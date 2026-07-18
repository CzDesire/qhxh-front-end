import { useEffect, useState } from 'react';
import { Text } from '@qhxh/ui';

interface TimerProps {
  seconds: number;
  onExpire?: () => void;
  paused?: boolean;
  className?: string;
}

export function Timer({ seconds, onExpire, paused = false, className }: TimerProps) {
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    setRemaining(seconds);
  }, [seconds]);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          onExpire?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [seconds, onExpire, paused]);

  const m = Math.floor(remaining / 60);
  const s = remaining % 60;
  const isCritical = remaining < 60;
  const isWarn = remaining < 300 && !isCritical;

  return (
    <Text
      type="large"
      className={className}
      style={{
        fontFamily: 'var(--font-mono, monospace)',
        fontVariantNumeric: 'tabular-nums',
        color: isCritical
          ? 'var(--geist-red-700, #fc0035)'
          : isWarn
            ? 'var(--geist-amber-700, #ffae00)'
            : 'var(--color-text-primary)',
        animation: isCritical ? 'pulse 1s ease-in-out infinite' : undefined,
      }}
    >
      {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
    </Text>
  );
}
