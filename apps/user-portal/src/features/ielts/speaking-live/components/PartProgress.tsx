import { Stack, Text } from '@qhxh/ui';
import type { SpeakingLiveConfig } from '../types';

export interface PartProgressProps {
  parts: SpeakingLiveConfig['parts'];
  currentPart: number;
  section: string | null;
  index?: number | null;
  total?: number | null;
}

function partTitle(part: number): string {
  if (part === 2) return 'Part 2';
  return `Part ${part}`;
}

function partDetail(
  part: SpeakingLiveConfig['parts'][number],
  section: string | null,
  isCurrent: boolean,
): string {
  if (part.part === 2) {
    const prep = part.prepSeconds ?? 60;
    const speak = part.speakSeconds ?? 120;
    if (isCurrent && section === 'part2_prep') return `准备 ${prep}s`;
    if (isCurrent && section === 'part2_speak') return `陈述 ${speak}s`;
    return `准备 ${prep}s · 陈述 ${speak}s`;
  }
  const count = part.questionCount;
  const seconds = part.totalSeconds;
  const bits: string[] = [];
  if (typeof count === 'number' && count > 0) bits.push(`${count} 题`);
  if (typeof seconds === 'number' && seconds > 0) bits.push(`${Math.round(seconds / 60)} 分钟`);
  return bits.join(' · ') || '问答';
}

/**
 * Part 1/2/3 progress rail. The server owns section changes; this component
 * only reflects the last `ready`/`state` event.
 */
export function PartProgress({ parts, currentPart, section, index, total }: PartProgressProps) {
  const ordered = [1, 2, 3]
    .map((partNo) => parts.find((item) => item.part === partNo) ?? null)
    .filter((item): item is SpeakingLiveConfig['parts'][number] => item != null);

  return (
    <Stack
      direction="horizontal"
      gap={2}
      wrap="wrap"
      vAlign="stretch"
      style={{ width: '100%' }}
      aria-label="考试进度"
    >
      {ordered.map((item) => {
        const isCurrent = item.part === currentPart;
        const isPast = item.part < currentPart;
        return (
          <div
            key={item.part}
            aria-current={isCurrent ? 'step' : undefined}
            style={{
              flex: '1 1 120px',
              minWidth: 104,
              padding: '10px 12px',
              borderRadius: 12,
              border: `1px solid ${
                isCurrent ? 'var(--color-accent, #2f6fed)' : 'var(--color-border)'
              }`,
              background: isCurrent
                ? 'var(--color-accent-subtle, rgba(47, 111, 237, 0.08))'
                : 'var(--color-background-surface)',
              opacity: isPast ? 0.72 : 1,
            }}
          >
            <Stack direction="horizontal" gap={2} vAlign="center" hAlign="between">
              <Text type="label" weight={isCurrent ? 'medium' : 'normal'}>
                {partTitle(item.part)}
              </Text>
              {isCurrent && typeof index === 'number' && typeof total === 'number' && total > 0 ? (
                <Text type="supporting" hasTabularNumbers>
                  {index}/{total}
                </Text>
              ) : null}
              {isPast ? <Text type="supporting">已完成</Text> : null}
            </Stack>
            <Text type="supporting">{partDetail(item, section, isCurrent)}</Text>
            <div
              aria-hidden
              style={{
                height: 3,
                marginTop: 8,
                borderRadius: 999,
                background: 'var(--color-border)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: isPast ? '100%' : isCurrent ? '55%' : '0%',
                  background: isCurrent
                    ? 'var(--color-accent, #2f6fed)'
                    : 'var(--color-text-tertiary)',
                  transition: 'width 320ms ease',
                }}
              />
            </div>
          </div>
        );
      })}
    </Stack>
  );
}
