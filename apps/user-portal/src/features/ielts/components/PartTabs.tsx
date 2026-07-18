import { Stack } from '@qhxh/ui';

interface PartTabsProps {
  labels: string[];
  value: number;
  onChange: (value: number) => void;
  completed?: number[];
}

export function PartTabs({ labels, value, onChange, completed = [] }: PartTabsProps) {
  return (
    <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
      {labels.map((label, index) => {
        const part = index + 1;
        const active = value === part;
        const done = completed.includes(part);
        return (
          <button
            key={label}
            type="button"
            onClick={() => onChange(part)}
            style={{
              height: 36,
              paddingInline: 14,
              borderRadius: 6,
              border: '1px solid var(--color-border)',
              backgroundColor: active ? 'var(--color-text-primary)' : 'transparent',
              color: active ? '#fff' : 'var(--color-text-primary)',
              fontSize: 14,
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            {label}
            {done ? ' ✓' : ''}
          </button>
        );
      })}
    </Stack>
  );
}
