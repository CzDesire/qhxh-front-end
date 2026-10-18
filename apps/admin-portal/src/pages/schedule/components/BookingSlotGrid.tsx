import { useEffect, useMemo, useRef, useState } from 'react';
import { Text } from '@qhxh/ui';
import {
  DEFAULT_GRID_END_ROW,
  DEFAULT_GRID_START_ROW,
  SLOTS_PER_DAY,
  indexesOverlapping,
  minutesToTod,
  selectionFromClick,
  selectionFromRows,
  windowOverlaps,
  type BookedCell,
  type TimeSpan,
} from '../slotOptions';

const ROW_H = 26;
const TIME_COL = 58;

interface BookingGridColumn {
  key: string;
  title: string;
  subtitle?: string;
  today?: boolean;
}

interface DragState {
  pointerId: number;
  col: number;
  startRow: number;
  endRow: number;
}

interface Props {
  columns: BookingGridColumn[];
  available: Record<string, Set<number>>;
  booked: Record<string, BookedCell[]>;
  bookedSpans?: Record<string, TimeSpan[]>;
  selection: TimeSpan | null;
  durationMinutes: number;
  onSelect: (next: TimeSpan | null) => void;
  onBlocked?: (reason: string) => void;
  fullDay?: boolean;
}

function inDrag(drag: DragState, col: number, row: number) {
  if (col !== drag.col) return false;
  const lo = Math.min(drag.startRow, drag.endRow);
  const hi = Math.max(drag.startRow, drag.endRow);
  return row >= lo && row <= hi;
}

export function BookingSlotGrid({
  columns,
  available,
  booked,
  bookedSpans,
  selection,
  durationMinutes,
  onSelect,
  onBlocked,
  fullDay = false,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const columnsRef = useRef(columns);
  const durationRef = useRef(durationMinutes);
  const bookedSpansRef = useRef(bookedSpans);
  const onSelectRef = useRef(onSelect);
  const onBlockedRef = useRef(onBlocked);
  const [drag, setDrag] = useState<DragState | null>(null);
  const colKeys = useMemo(() => columns.map((c) => c.key), [columns]);
  const columnKeySig = colKeys.join('|');
  const startRow = fullDay ? 0 : DEFAULT_GRID_START_ROW;
  const endRow = fullDay ? SLOTS_PER_DAY : DEFAULT_GRID_END_ROW;
  const rows = endRow - startRow;

  columnsRef.current = columns;
  durationRef.current = durationMinutes;
  bookedSpansRef.current = bookedSpans;
  onSelectRef.current = onSelect;
  onBlockedRef.current = onBlocked;

  useEffect(() => {
    dragRef.current = drag;
  }, [drag]);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node || fullDay) return;
    node.scrollTop = 0;
  }, [fullDay, columnKeySig]);

  const preview = useMemo(() => {
    if (!drag) return selection;
    const day = columns[drag.col];
    if (!day) return selection;
    return selectionFromRows(
      // Date is reconstructed from ymd key
      parseYmd(day.key),
      drag.startRow,
      drag.endRow,
    );
  }, [drag, selection, columns]);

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
      if (!hit || hit.col !== current.col) return;
      if (hit.row === current.endRow) return;
      const next = { ...current, endRow: hit.row };
      dragRef.current = next;
      setDrag(next);
    };
    const up = (event: PointerEvent) => {
      const current = dragRef.current;
      if (!current || event.pointerId !== current.pointerId) return;
      const col = columnsRef.current[current.col];
      dragRef.current = null;
      setDrag(null);
      if (!col) return;
      const day = parseYmd(col.key);
      const dragged = current.startRow !== current.endRow;
      const next = dragged
        ? selectionFromRows(day, current.startRow, current.endRow)
        : selectionFromClick(day, current.startRow, durationRef.current);
      if (!next) {
        onBlockedRef.current?.('课时不能跨日，且须在 30 分钟到 4 小时之间');
        return;
      }
      const busy = bookedSpansRef.current?.[col.key] || [];
      if (windowOverlaps(busy, next.start, next.end)) {
        onBlockedRef.current?.('该时间段教师已有排课');
        return;
      }
      onSelectRef.current(next);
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

  const selectedByCol = useMemo(() => {
    const out: Record<string, Set<number>> = {};
    if (!preview) return out;
    for (const col of columns) {
      const day = parseYmd(col.key);
      out[col.key] = indexesOverlapping(preview, day);
    }
    return out;
  }, [preview, columns]);

  return (
    <div
      ref={rootRef}
      style={{
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        background: 'var(--color-background-surface)',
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
              background: 'var(--color-background-body)',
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
              const free = available[col.key] || new Set<number>();
              const bookedRows = new Map(
                (booked[col.key] || []).map((item) => [item.index, item.label || '已有课']),
              );
              const selected = selectedByCol[col.key] || new Set<number>();
              const busySpans = bookedSpans?.[col.key] || [];
              const dragBusy =
                drag && preview && colIdx === drag.col
                  ? windowOverlaps(busySpans, preview.start, preview.end)
                  : false;
              return (
                <div
                  key={col.key}
                  style={{
                    position: 'relative',
                    borderLeft: '1px solid var(--color-border)',
                    background: col.today ? 'var(--color-background-body)' : undefined,
                  }}
                >
                  {Array.from({ length: rows }, (_, i) => {
                    const row = startRow + i;
                    const isFree = free.has(row);
                    const bookedLabel = bookedRows.get(row);
                    const on = selected.has(row);
                    const dragging = drag ? inDrag(drag, colIdx, row) : false;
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
                          if (bookedLabel) {
                            onBlocked?.('该时间段教师已有排课');
                            return;
                          }
                          const next: DragState = {
                            pointerId: event.pointerId,
                            col: colIdx,
                            startRow: row,
                            endRow: row,
                          };
                          dragRef.current = next;
                          setDrag(next);
                        }}
                        style={{
                          height: ROW_H,
                          cursor: bookedLabel ? 'not-allowed' : 'crosshair',
                          touchAction: 'none',
                          borderTop:
                            row % 2 === 0
                              ? '1px solid var(--color-border)'
                              : '1px dashed var(--color-gray-400)',
                          background: cellBackground({
                            on,
                            dragging,
                            isFree,
                            booked: Boolean(bookedLabel),
                            dragBusy,
                          }),
                          backgroundImage: bookedLabel
                            ? 'repeating-linear-gradient(-45deg, transparent, transparent 4px, rgba(0,0,0,.14) 4px, rgba(0,0,0,.14) 5px)'
                            : undefined,
                          boxShadow: on
                            ? dragBusy
                              ? 'inset 0 0 0 1px #dc2626'
                              : isFree
                                ? 'inset 0 0 0 1px var(--color-gray-900)'
                                : 'inset 0 0 0 1px #ea580c'
                            : undefined,
                        }}
                        title={
                          bookedLabel
                            ? `${minutesToTod(row * 30)} · 已排课 ${bookedLabel}`
                            : isFree
                              ? `${minutesToTod(row * 30)} · 可约`
                              : `${minutesToTod(row * 30)} · 未公布（可强制排课）`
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
          background: 'var(--color-background-body)',
        }}
      >
        <StackLegend />
        <Text type="supporting">
          按住拖选一节课；单击则按上方时长落点。浅绿是老师可约时间，斜线是已排课，空白也可排（强制排课）。
        </Text>
      </div>
    </div>
  );
}

function StackLegend() {
  const item = (color: string, label: string, striped?: boolean) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginRight: 14 }}>
      <span
        style={{
          width: 14,
          height: 14,
          borderRadius: 3,
          background: color,
          backgroundImage: striped
            ? 'repeating-linear-gradient(-45deg, transparent, transparent 3px, rgba(0,0,0,.18) 3px, rgba(0,0,0,.18) 4px)'
            : undefined,
          border: '1px solid var(--color-border)',
        }}
      />
      <span style={{ fontSize: 12, color: 'var(--color-gray-700)' }}>{label}</span>
    </span>
  );
  return (
    <div style={{ marginBottom: 6 }}>
      {item('rgba(22, 163, 74, 0.28)', '可约')}
      {item('rgba(220, 38, 38, 0.16)', '已排课', true)}
      {item('transparent', '未公布')}
      {item('var(--color-gray-900)', '本次选择')}
      {item('#ea580c', '强制排课选择')}
    </div>
  );
}

function cellBackground(opts: {
  on: boolean;
  dragging: boolean;
  isFree: boolean;
  booked: boolean;
  dragBusy: boolean;
}) {
  if (opts.on) {
    if (opts.dragBusy) return 'rgba(220, 38, 38, 0.55)';
    if (!opts.isFree) return '#ea580c';
    return 'var(--color-gray-900)';
  }
  if (opts.booked) return 'rgba(220, 38, 38, 0.14)';
  if (opts.dragging) return 'var(--color-gray-200)';
  if (opts.isFree) return 'rgba(22, 163, 74, 0.22)';
  return 'transparent';
}

function parseYmd(ymd: string) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
