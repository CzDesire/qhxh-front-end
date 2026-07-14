import { Stack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';

interface ProgressBarProps {
  value: number;
  max?: number;
  style?: React.CSSProperties;
  showLabel?: boolean;
}

export function ProgressBar({ value, max = 100, style, showLabel = true }: ProgressBarProps) {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <Stack gap={1} style={style}>
      <div
        style={{
          height: 8,
          overflow: 'hidden',
          borderRadius: '9999px',
          backgroundColor: 'var(--color-gray-200)',
        }}
      >
        <div
          style={{
            height: '100%',
            borderRadius: '9999px',
            backgroundColor: 'var(--color-text-primary)',
            transition: 'width 300ms cubic-bezier(0.175, 0.885, 0.32, 1.1)',
            width: `${percentage}%`,
          }}
        />
      </div>
      {showLabel && <Text type="supporting">{Math.round(percentage)}%</Text>}
    </Stack>
  );
}
