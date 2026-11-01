import { Stack, Text } from '@qhxh/ui';

export interface MicMeterProps {
  /** Normalized RMS from the uplink PCM frames, clamped to 0..1. */
  level: number;
  active: boolean;
}

const BAR_COUNT = 7;

export function MicMeter({ level, active }: MicMeterProps) {
  const safe = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0;
  const lit = Math.round(safe * BAR_COUNT);
  const label = !active ? '麦克风未开启' : safe > 0.08 ? '正在收音' : '麦克风已开启';

  return (
    <Stack direction="horizontal" gap={3} vAlign="center" style={{ minWidth: 0 }}>
      <div
        role="meter"
        aria-label="麦克风电平"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(safe * 100)}
        style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 26 }}
      >
        {Array.from({ length: BAR_COUNT }, (_, index) => {
          const height = 6 + index * 2.8;
          const on = active && index < lit;
          return (
            <span
              key={index}
              style={{
                width: 4,
                height,
                borderRadius: 999,
                background: on
                  ? 'var(--color-success, #1f9d55)'
                  : 'var(--color-border, rgba(0, 0, 0, 0.16))',
                transition: 'background 90ms linear, transform 90ms linear',
                transform: on ? 'scaleY(1)' : 'scaleY(0.72)',
                transformOrigin: 'bottom',
              }}
            />
          );
        })}
      </div>
      <Text type="supporting" role="status">
        {label}
      </Text>
    </Stack>
  );
}
