import { Card, Heading, Stack, Text } from '@qhxh/ui';
import { formatDurationMs } from '../../exam/display';

export interface PartTimingTurn {
  part: number | null;
  startMs: number | null;
  endMs: number | null;
}

export interface PartBreakdownProps {
  /** §8.7 voiceMsByPart：key 可能是 "1" / "part1"。 */
  voiceMsByPart: Record<string, number> | null;
  durationSec: number | null;
  turns: PartTimingTurn[] | null;
}

const PARTS = [1, 2, 3] as const;

function voiceMsFor(raw: Record<string, number> | null, part: number): number | null {
  if (!raw) return null;
  for (const key of [String(part), `part${part}`, `part_${part}`, `Part ${part}`]) {
    const value = raw[key];
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value;
  }
  return null;
}

/** 该 Part 在转写里的时间跨度，作为「用时」的只读估计；没有 turn 就返回 null。 */
function turnSpanMs(turns: PartTimingTurn[] | null, part: number): number | null {
  if (!turns || turns.length === 0) return null;
  let start = Infinity;
  let end = -Infinity;
  for (const turn of turns) {
    if (turn.part !== part) continue;
    if (typeof turn.startMs === 'number' && Number.isFinite(turn.startMs)) {
      start = Math.min(start, turn.startMs);
    }
    if (typeof turn.endMs === 'number' && Number.isFinite(turn.endMs)) {
      end = Math.max(end, turn.endMs);
    }
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return end - start;
}

function durationText(ms: number | null): string {
  if (ms == null) return '—';
  return formatDurationMs(ms) ?? '—';
}

/**
 * 报告第 4 块：Part 1/2/3 的有效人声时长（voiceMsByPart）与转写时间跨度。
 * 只用服务端数字；缺失显示「—」。
 */
export function PartBreakdown({ voiceMsByPart, durationSec, turns }: PartBreakdownProps) {
  const total =
    typeof durationSec === 'number' && Number.isFinite(durationSec) && durationSec > 0
      ? formatDurationMs(durationSec * 1000)
      : null;

  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2} wrap="wrap">
          <Heading level={3}>逐 Part</Heading>
          {total ? <Text type="supporting">本场用时 {total}</Text> : null}
        </Stack>
        <Stack gap={2}>
          {PARTS.map((part) => {
            const voice = voiceMsFor(voiceMsByPart, part);
            const span = turnSpanMs(turns, part);
            return (
              <Stack
                key={part}
                direction="horizontal"
                hAlign="between"
                gap={3}
                wrap="wrap"
                style={{
                  paddingBottom: 8,
                  borderBottom: '1px solid var(--shell-hairline-strong, #00000014)',
                }}
              >
                <Text type="body">Part {part}</Text>
                <Text type="supporting" hasTabularNumbers>
                  人声 {durationText(voice)}
                  {span != null ? ` · 用时 ${durationText(span)}` : ''}
                </Text>
              </Stack>
            );
          })}
        </Stack>
        <Text type="supporting">人声时长只统计你说话的录音片段，不含考官与停顿。</Text>
      </Stack>
    </Card>
  );
}
