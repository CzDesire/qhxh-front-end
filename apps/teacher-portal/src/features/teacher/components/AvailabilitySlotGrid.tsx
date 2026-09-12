import { useEffect, useMemo, useRef, useState } from 'react';
import { Text } from '@qhxh/ui';
import {
  SLOTS_PER_DAY,
  applySlotRect,
  minutesToTod,
  type SlotMap,
  type SlotRect,
} from '../utils/datetime';

const ROW_H = 26;
const TIME_COL = 58;
const DEFAULT_START_ROW = 14; // 07:00
const DEFAULT_END_ROW = 44; // 22:00

export interface SlotGridColumn {
  key: string;
  title: string;
  subtitle?: string;
  hint?: string;
  today?: boolean;
}

export interface SlotGridBooked {
  index: number;
  label?: string;
}

interface DragState extends SlotRect {
  pointerId: number;
}

interface Props {
  columns: SlotGridColumn[];
  value: SlotMap;
  onChange: (next: SlotMap) => void;
  booked?: Record<string, SlotGridBooked[]>;
  onColumnInteract?: (key: string) => void;
  fullDay?: boolean;
}

function inRect(drag: DragState, col: number, row: number) {
  const c0 = Math.min(drag.startCol, drag.endCol);
  const c1 = Math.max(drag.startCol, drag.endCol);
  const r0 = Math.min(drag.startRow, drag.endRow);
  const r1 = Math.max(drag.startRow, drag.endRow);
  return col >= c0 && col <= c1 && row >= r0 && row <= r1;
}

export function AvailabilitySlotGrid({
  columns,
  value,
  onChange,
  booked,
  onColumnInteract,
  fullDay = false,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const [drag, setDrag] = useState<DragState | null>(null);
  const colKeys = useMemo(() => columns.map((c) => c.key), [columns]);
  const columnKeySig = colKeys.join('|');
  const startRow = fullDay ? 0 : DEFAULT_START_ROW;
  const endRow = fullDay ? SLOTS_PER_DAY : DEFAULT_END_ROW;
  const rows = endRow - startRow;

  valueRef.current = value;
  onChangeRef.current = onChange;

  useEffect(() => {
    dragRef.current = drag;
  }, [drag]);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node || fullDay) return;
    node.scrollTop = 0;
  }, [fullDay, columnKeySig]);

  const preview = drag ? applySlotRect(value, drag) : value;

  useEffect(() => {
    const cellFromPoint = (x: number, y: number) => {
      const el = document.elementFromPoint(x, y);
      const cell = el?.closest('[data-slot-cell]') as HTMLElement | null;
      if (!cell || !rootRef.current?.contains(cell)) return null;
      return { col: Number(cell.dataset.col), row: Number(cell.dataset.row) };
    };
    const move = (event: PointerEvent) => {
      const current = dragRef.current;
      if (!current) return;
      const hit = cellFromPoint(event.clientX, event.clientY);
      if (!hit) return;
      if (hit.col === current.endCol && hit.row === current.endRow) return;
      const next = { ...current, endCol: hit.col, endRow: hit.row };
      dragRef.current = next;
      setDrag(next);
    };
    const up = (event: PointerEvent) => {
      const current = dragRef.current;
      if (!current || event.pointerId !== current.pointerId) return;
      onChangeRef.current(applySlotRect(valueRef.current, current));
      dragRef.current = null;
      setDrag(null);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      style={{
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        background: 'var(--color-background-100)',
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      <div ref={scrollRef} style={{ maxHeight: 620, overflow: 'auto' }}>
        <div style={{ minWidth: 760 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `${TIME_COL}px repeat(${columns.length}, minmax(0, 1fr))`,
              position: 'sticky',
              top: 0,
              zIndex: 2,
              background: 'var(--color-background-200)',
              borderBottom: '1px solid var(--color-border)',
            }}
          >
            <div />
            {columns.map((col) => (
              <div
                key={col.key}
                style={{
                  padding: '10px 6px',
                  textAlign: 'center',
                  background: col.today ? 'var(--color-gray-100)' : undefined,
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 600 }}>{col.title}</div>
                {col.subtitle ? (
                  <div
                    style={{
                      fontSize: 12,
                      color: col.today ? 'var(--color-gray-1000)' : 'var(--color-gray-700)',
                      marginTop: 2,
                    }}
                  >
                    {col.subtitle}
                  </div>
                ) : null}
                {col.hint ? (
                  <div style={{ fontSize: 11, color: 'var(--color-gray-700)', marginTop: 2 }}>
                    {col.hint}
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `${TIME_COL}px repeat(${columns.length}, minmax(0, 1fr))`,
            }}
          >
            <div>
              {Array.from({ length: rows }, (_, i) => {
                const row = startRow + i;
                const hour = row % 2 === 0;
                return (
                  <div
                    key={row}
                    style={{
                      height: ROW_H,
                      fontSize: 11,
                      color: 'var(--color-gray-600)',
                      paddingLeft: 8,
                      lineHeight: `${ROW_H}px`,
                      borderTop: hour ? '1px solid var(--color-border)' : undefined,
                    }}
                  >
                    {hour ? minutesToTod(row * 30) : ''}
                  </div>
                );
              })}
            </div>

            {columns.map((col, colIdx) => {
              const selected = preview[col.key] || new Set<number>();
              const bookedRows = new Map(
                (booked?.[col.key] || []).map((item) => [item.index, item.label || '已有课']),
              );
              return (
                <div
                  key={col.key}
                  style={{
                    position: 'relative',
                    borderLeft: '1px solid var(--color-border)',
                    background: col.today ? 'var(--color-background-200)' : undefined,
                  }}
                >
                  {Array.from({ length: rows }, (_, i) => {
                    const row = startRow + i;
                    const on = selected.has(row);
                    const dragging = drag ? inRect(drag, colIdx, row) : false;
                    const bookedLabel = bookedRows.get(row);
                    return (
                      <div
                        key={row}
                        data-slot-cell
                        data-col={colIdx}
                        data-row={row}
                        aria-label={`${col.title} ${minutesToTod(row * 30)}`}
                        onPointerDown={(event) => {
                          if (event.button !== 0) return;
                          event.preventDefault();
                          onColumnInteract?.(col.key);
                          const next: DragState = {
                            colKeys,
                            startCol: colIdx,
                            startRow: row,
                            endCol: colIdx,
                            endRow: row,
                            mode: on ? 'remove' : 'add',
                            pointerId: event.pointerId,
                          };
                          dragRef.current = next;
                          setDrag(next);
                        }}
                        style={{
                          height: ROW_H,
                          cursor: 'crosshair',
                          touchAction: 'none',
                          borderTop:
                            row % 2 === 0
                              ? '1px solid var(--color-border)'
                              : '1px dashed var(--color-gray-400)',
                          background: on
                            ? 'var(--color-gray-900)'
                            : dragging
                              ? 'var(--color-gray-200)'
                              : 'transparent',
                          backgroundImage: bookedLabel
                            ? on
                              ? 'repeating-linear-gradient(-45deg, transparent, transparent 4px, rgba(255,255,255,.28) 4px, rgba(255,255,255,.28) 5px)'
                              : 'repeating-linear-gradient(-45deg, transparent, transparent 4px, rgba(0,0,0,.12) 4px, rgba(0,0,0,.12) 5px)'
                            : undefined,
                          boxShadow: on ? 'inset 0 0 0 1px var(--color-gray-900)' : undefined,
                        }}
                        title={
                          bookedLabel
                            ? `${minutesToTod(row * 30)} · ${bookedLabel}`
                            : minutesToTod(row * 30)
                        }
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div
        style={{
          padding: '10px 12px',
          borderTop: '1px solid var(--color-border)',
          background: 'var(--color-background-200)',
        }}
      >
        <Text type="supporting">
          按住拖选，可一次划过多天同一时段。从空白格拖是添加，从深色格拖是取消。斜线格子表示已有课。
        </Text>
      </div>
    </div>
  );
}
