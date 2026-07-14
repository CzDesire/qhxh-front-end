import { useEffect, useState } from 'react';
import { Text } from '@qhxh/ui';

interface TimerProps {
  seconds: number;
  onExpire?: () => void;
  className?: string;
}

export function Timer({ seconds, onExpire, className }: TimerProps) {
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    setRemaining(seconds);
    const timer = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onExpire?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [seconds, onExpire]);

  const m = Math.floor(remaining / 60);
  const s = remaining % 60;
  const isLow = remaining < 60;

  return (
    <Text
      type="large"
      className={className}
      style={{
        fontFamily: 'monospace',
        color: isLow ? 'var(--color-error)' : 'var(--color-text-primary)',
      }}
    >
      {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
    </Text>
  );
}
