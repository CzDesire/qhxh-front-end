import { Button, Stack, Text } from '@qhxh/ui';
import { SLOTS_PER_DAY, displayEndTod, slotToRange } from '../utils/datetime';

interface Props {
  selectedSlots: Set<number>;
  onChange: (next: Set<number>) => void;
}

export function AvailabilityDaySlots({ selectedSlots, onChange }: Props) {
  const toggle = (index: number) => {
    const next = new Set(selectedSlots);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    onChange(next);
  };

  return (
    <Stack gap={3}>
      <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
        <Button
          size="sm"
          variant="secondary"
          label="全天可选"
          onClick={() => onChange(new Set(Array.from({ length: SLOTS_PER_DAY }, (_, i) => i)))}
        />
        <Button
          size="sm"
          variant="secondary"
          label="工作时间 9–21"
          onClick={() =>
            onChange(
              new Set(
                Array.from({ length: SLOTS_PER_DAY }, (_, i) => i).filter((i) => {
                  const hour = Math.floor(i / 2);
                  return hour >= 9 && hour < 21;
                }),
              ),
            )
          }
        />
        <Button size="sm" variant="ghost" label="清空当天" onClick={() => onChange(new Set())} />
      </Stack>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: 6,
          maxHeight: 420,
          overflowY: 'auto',
        }}
      >
        {Array.from({ length: SLOTS_PER_DAY }, (_, index) => {
          const { startTod, endTod } = slotToRange(index);
          const on = selectedSlots.has(index);
          return (
            <button
              key={index}
              type="button"
              onClick={() => toggle(index)}
              style={{
                border: '1px solid var(--color-border)',
                borderRadius: 6,
                padding: '6px 4px',
                fontSize: 12,
                cursor: 'pointer',
                background: on ? 'var(--color-gray-900)' : 'var(--color-background-100)',
                color: on ? 'var(--color-background-100)' : 'inherit',
              }}
            >
              {startTod}–{displayEndTod(endTod)}
            </button>
          );
        })}
      </div>
      <Text type="supporting">深色格子是可约时段。可点选任意 30 分钟，覆盖 00:00–24:00。</Text>
    </Stack>
  );
}
