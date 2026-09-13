import { useEffect, useState } from 'react';
import { Text } from '@qhxh/ui';

interface TimerProps {
  seconds: number;
  onExpire?: () => void;
  paused?: boolean;
  className?: string;
  /** 'mmss'（默认）显示 40:00；'minutes' 显示 "N minutes remaining"（最后 2 分钟退回 MM:SS） */
  format?: 'mmss' | 'minutes';
}

export function Timer({
  seconds,
  onExpire,
  paused = false,
  className,
  format = 'mmss',
}: TimerProps) {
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

  const display =
    format === 'minutes' && remaining >= 120
      ? `${Math.ceil(remaining / 60)} minutes remaining`
      : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

  return (
    <Text
      type="large"
      className={className}
      style={{
        fontFamily: 'var(--shell-mono, ui-monospace, monospace)',
        fontVariantNumeric: 'tabular-nums',
        color: isCritical ? 'var(--shell-danger, #8b1e1e)' : 'var(--shell-ink, #141414)',
        animation: isCritical ? 'pulse 1s ease-in-out infinite' : undefined,
      }}
    >
      {display}
    </Text>
  );
}
