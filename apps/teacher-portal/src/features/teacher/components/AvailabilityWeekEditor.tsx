import { useMemo, useRef, useState } from 'react';
import { Stack, Text } from '@qhxh/ui';
import type { TeacherAvailRuleDto } from '@qhxh/types';
import { mergeRulesOnDay, minutesToTod, normalizeTod, todToMinutes } from '../utils/datetime';

const DAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const START_MIN = 0;
const END_MIN = 24 * 60;
const SLOT = 30;
const ROWS = (END_MIN - START_MIN) / SLOT;

interface Props {
  rules: TeacherAvailRuleDto[];
  onChange: (rules: TeacherAvailRuleDto[]) => void;
}

interface DragState {
  weekday: number;
  startRow: number;
  endRow: number;
}

function rowToTod(row: number, end = false): string {
  return minutesToTod(START_MIN + (row + (end ? 1 : 0)) * SLOT);
}

export function AvailabilityWeekEditor({ rules, onChange }: Props) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const blocks = useMemo(
    () =>
      rules.map((rule) => {
        const startTod = normalizeTod(rule.startTod);
        const endTod = normalizeTod(rule.endTod);
        const endMin = endTod === '23:59' ? END_MIN : todToMinutes(endTod);
        return {
          ...rule,
          startTod,
          endTod,
          startRow: (todToMinutes(startTod) - START_MIN) / SLOT,
          endRow: (endMin - START_MIN) / SLOT,
        };
      }),
    [rules],
  );

  const commitDrag = (state: DragState) => {
    const from = Math.min(state.startRow, state.endRow);
    const to = Math.max(state.startRow, state.endRow) + 1;
    const next = mergeRulesOnDay([
      ...rules.map((r) => ({ weekday: r.weekday, startTod: r.startTod, endTod: r.endTod })),
      {
        weekday: state.weekday,
        startTod: rowToTod(from),
        endTod: minutesToTod(START_MIN + to * SLOT),
      },
    ]);
    onChange(next);
    setDrag(null);
  };

  const removeBlock = (weekday: number, startTod: string, endTod: string) => {
    onChange(
      rules.filter(
        (r) => !(r.weekday === weekday && r.startTod === startTod && r.endTod === endTod),
      ),
    );
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- week grid is mouse-drag to paint slots
    <div
      ref={rootRef}
      onMouseLeave={() => setDrag(null)}
      onMouseUp={() => {
        if (drag) commitDrag(drag);
      }}
      style={{
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        overflow: 'auto',
        maxHeight: 560,
        userSelect: 'none',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '56px repeat(7, 1fr)',
          borderBottom: '1px solid var(--color-border)',
          background: 'var(--color-background-200)',
        }}
      >
        <div />
        {DAYS.map((d) => (
          <div key={d} style={{ padding: '8px 4px', textAlign: 'center' }}>
            <Text type="supporting">{d}</Text>
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '56px repeat(7, 1fr)' }}>
        <div>
          {Array.from({ length: ROWS }, (_, i) => (
            <div
              key={i}
              style={{
                height: 22,
                fontSize: 11,
                color: 'var(--color-gray-500)',
                paddingLeft: 6,
                borderTop: i % 2 === 0 ? '1px solid var(--color-border)' : undefined,
              }}
            >
              {i % 2 === 0 ? rowToTod(i) : ''}
            </div>
          ))}
        </div>
        {DAYS.map((_, dayIdx) => {
          const weekday = dayIdx + 1;
          const dayBlocks = blocks.filter((b) => b.weekday === weekday);
          return (
            <div
              key={weekday}
              style={{ position: 'relative', borderLeft: '1px solid var(--color-border)' }}
            >
              {Array.from({ length: ROWS }, (_, row) => (
                // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- cell is drag handle, not a button
                <div
                  key={row}
                  onMouseDown={() => setDrag({ weekday, startRow: row, endRow: row })}
                  onMouseEnter={() => {
                    if (drag && drag.weekday === weekday) {
                      setDrag({ ...drag, endRow: row });
                    }
                  }}
                  style={{
                    height: 22,
                    borderTop:
                      row % 2 === 0
                        ? '1px solid var(--color-border)'
                        : '1px dashed var(--color-border)',
                    background:
                      drag &&
                      drag.weekday === weekday &&
                      row >= Math.min(drag.startRow, drag.endRow) &&
                      row <= Math.max(drag.startRow, drag.endRow)
                        ? 'var(--color-gray-200)'
                        : undefined,
                    cursor: 'crosshair',
                  }}
                />
              ))}
              {dayBlocks.map((b) => (
                <button
                  key={`${b.weekday}-${b.startTod}-${b.endTod}`}
                  type="button"
                  title="点击删除这段可用时间"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={() => removeBlock(b.weekday, b.startTod, b.endTod)}
                  style={{
                    position: 'absolute',
                    left: 2,
                    right: 2,
                    top: Math.max(0, b.startRow) * 22 + 1,
                    height: Math.max(1, b.endRow - b.startRow) * 22 - 2,
                    border: 'none',
                    borderRadius: 4,
                    background: 'var(--color-gray-900)',
                    color: 'var(--color-background-100)',
                    fontSize: 11,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  {b.startTod}–{b.endTod}
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <Stack padding={3}>
        <Text type="supporting">
          00:00–24:00 可拖选。色块是已保存/待保存的可用时间，点击色块删除。
        </Text>
      </Stack>
    </div>
  );
}
