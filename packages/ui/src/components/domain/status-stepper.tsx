export type StatusStep = {
  key: string;
  label: string;
};

interface StatusStepperProps {
  steps: readonly StatusStep[];
  currentIndex: number;
  cancelled?: boolean;
  cancelledLabel?: string;
  compact?: boolean;
}

export function StatusStepper({
  steps,
  currentIndex,
  cancelled = false,
  cancelledLabel = '已取消',
  compact = false,
}: StatusStepperProps) {
  if (cancelled) {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          height: compact ? 22 : 24,
          paddingInline: 8,
          borderRadius: 999,
          fontSize: compact ? 11 : 12,
          fontWeight: 600,
          color: 'var(--geist-gray-700, #8f8f8f)',
          background: 'var(--geist-gray-100, #f2f2f2)',
        }}
      >
        {cancelledLabel}
      </span>
    );
  }

  const safeIndex = Math.min(Math.max(currentIndex, 0), Math.max(steps.length - 1, 0));
  const dot = compact ? 8 : 10;
  const gap = compact ? 6 : 8;

  return (
    <ol
      style={{
        display: 'flex',
        alignItems: 'center',
        gap,
        margin: 0,
        padding: 0,
        listStyle: 'none',
        flexWrap: 'wrap',
      }}
    >
      {steps.map((step, i) => {
        const done = i < safeIndex;
        const current = i === safeIndex;
        const color =
          done || current ? 'var(--geist-gray-1000, #171717)' : 'var(--geist-gray-500, #c9c9c9)';
        return (
          <li key={step.key} style={{ display: 'flex', alignItems: 'center', gap }}>
            {i > 0 ? (
              <span
                aria-hidden="true"
                style={{
                  width: compact ? 12 : 18,
                  height: 1,
                  background:
                    i <= safeIndex
                      ? 'var(--geist-gray-1000, #171717)'
                      : 'var(--geist-gray-400, #eaeaea)',
                }}
              />
            ) : null}
            <span
              aria-current={current ? 'step' : undefined}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                color,
                fontSize: compact ? 11 : 12,
                fontWeight: current ? 650 : 500,
                lineHeight: 1,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: dot,
                  height: dot,
                  borderRadius: '50%',
                  background: done || current ? 'var(--geist-gray-1000, #171717)' : 'transparent',
                  border: `1.5px solid ${color}`,
                  boxShadow: current ? '0 0 0 3px var(--geist-gray-200, #ebebeb)' : undefined,
                }}
              />
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
