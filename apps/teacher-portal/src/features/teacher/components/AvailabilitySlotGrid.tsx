import { useEffect, useMemo, useRef, useState } from 'react';
import { Text } from '@qhxh/ui';
import { Clock3 } from 'lucide-react';
import {
  SLOTS_PER_DAY,
  applySlotRect,
  minutesToTod,
  type SlotMap,
  type SlotRect,
} from '../utils/datetime';

const ROW_H = 26;
const TIME_COL = 66;
const DEFAULT_START_ROW = 14; // 07:00
const DEFAULT_END_ROW = 44; // 22:00
const BLOCK_RADIUS = 7;
const SURFACE = 'var(--color-background-surface)';
const MUTED = 'var(--color-background-muted)';

export interface SlotGridColumn {
  key: string;
  title: string;
  subtitle?: string;
  hint?: string;
  today?: boolean;
  weekend?: boolean;
  summary?: string;
  hours?: number;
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
  activeKey?: string | null;
  showBookedLegend?: boolean;
}

const EMPTY_SET: Set<number> = new Set();

function inRect(drag: DragState, col: number, row: number) {
  const c0 = Math.min(drag.startCol, drag.endCol);
  const c1 = Math.max(drag.startCol, drag.endCol);
  const r0 = Math.min(drag.startRow, drag.endRow);
  const r1 = Math.max(drag.startRow, drag.endRow);
  return col >= c0 && col <= c1 && row >= r0 && row <= r1;
}

function runLength(selected: Set<number>, start: number) {
  let length = 1;
  while (selected.has(start + length)) length += 1;
  return length;
}

function LegendSwatch({ booked = false }: { booked?: boolean }) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: 'inline-block',
        width: 14,
        height: 14,
        borderRadius: 3,
        backgroundColor: booked ? 'var(--color-warning-muted)' : 'var(--color-gray-300)',
        backgroundImage: booked
          ? 'repeating-linear-gradient(-45deg, transparent 0 3px, rgba(255, 174, 0, 0.5) 3px 4px)'
          : undefined,
        boxShadow: booked
          ? 'inset 0 0 0 1px var(--color-warning)'
          : 'inset 3px 0 0 var(--color-gray-1000), inset 0 0 0 1px var(--color-gray-600)',
      }}
    />
  );
}

export function AvailabilitySlotGrid({
  columns,
  value,
  onChange,
  booked,
  onColumnInteract,
  fullDay = false,
  activeKey = null,
  showBookedLegend = true,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [hover, setHover] = useState<{ col: number; row: number } | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [now, setNow] = useState(() => new Date());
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
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node || fullDay) return;
    node.scrollTop = 0;
  }, [fullDay, columnKeySig]);

  const preview = drag ? applySlotRect(value, drag) : value;

  const dragInfo = useMemo(() => {
    if (!drag) return null;
    const c0 = Math.min(drag.startCol, drag.endCol);
    const c1 = Math.max(drag.startCol, drag.endCol);
    const r0 = Math.min(drag.startRow, drag.endRow);
    const r1 = Math.max(drag.startRow, drag.endRow);
    const from = c0 === c1 ? columns[c0]?.title : `${columns[c0]?.title}–${columns[c1]?.title}`;
    const slots = (c1 - c0 + 1) * (r1 - r0 + 1);
    return {
      mode: drag.mode,
      label: `${from} ${minutesToTod(r0 * 30)}–${minutesToTod(Math.min(r1 + 1, SLOTS_PER_DAY) * 30)}`,
      hours: slots / 2,
    };
  }, [drag, columns]);

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowTop = ((nowMinutes - startRow * 30) / 30) * ROW_H;
  const showNow = nowMinutes >= startRow * 30 && nowMinutes < endRow * 30;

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
      setHover(hit);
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
        borderRadius: 'var(--radius-container)',
        background: SURFACE,
        overflow: 'hidden',
        userSelect: 'none',
        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
      }}
      onPointerLeave={() => setHover(null)}
    >
      <div
        ref={scrollRef}
        style={{ maxHeight: 640, overflow: 'auto', overscrollBehavior: 'contain' }}
        onScroll={(event) => setScrolled(event.currentTarget.scrollTop > 2)}
      >
        <div style={{ minWidth: 820 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `${TIME_COL}px repeat(${columns.length}, minmax(0, 1fr))`,
              position: 'sticky',
              top: 0,
              zIndex: 3,
              background: SURFACE,
              borderBottom: '1px solid var(--color-border)',
              boxShadow: scrolled ? '0 6px 16px rgba(0, 0, 0, 0.06)' : 'none',
              transition: 'box-shadow 160ms ease',
            }}
          >
            <div
              style={{
                position: 'sticky',
                left: 0,
                zIndex: 4,
                background: SURFACE,
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                gap: 4,
                paddingBottom: 11,
                fontSize: 10,
                letterSpacing: '0.04em',
                color: 'var(--color-text-secondary)',
              }}
            >
              <Clock3 size={12} />
              时间
            </div>
            {columns.map((col, index) => {
              const hours = col.hours || 0;
              const ratio = Math.min(1, hours / 24);
              const isActive = activeKey === col.key;
              const isHot = hover?.col === index;
              const tint = col.today
                ? 'color-mix(in srgb, var(--color-accent) 5%, ' + SURFACE + ')'
                : col.weekend
                  ? 'color-mix(in srgb, var(--color-gray-1000) 2%, ' + SURFACE + ')'
                  : SURFACE;
              return (
                <div
                  key={col.key}
                  style={{
                    position: 'relative',
                    padding: '10px 8px 9px',
                    textAlign: 'center',
                    borderLeft: '1px solid var(--color-border)',
                    background: isHot
                      ? 'color-mix(in srgb, var(--color-gray-1000) 3%, ' + SURFACE + ')'
                      : isActive && !col.today
                        ? 'color-mix(in srgb, var(--color-gray-1000) 2%, ' + SURFACE + ')'
                        : tint,
                    transition: 'background 140ms ease',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      minHeight: 18,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: col.today ? 'var(--color-accent)' : 'var(--color-text-secondary)',
                      }}
                    >
                      {col.title}
                    </span>
                    {col.today ? (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 600,
                          lineHeight: '16px',
                          padding: '0 6px',
                          borderRadius: 999,
                          color: '#fff',
                          background: 'var(--color-accent)',
                        }}
                      >
                        今天
                      </span>
                    ) : null}
                  </div>
                  {col.subtitle ? (
                    <div
                      style={{
                        marginTop: 1,
                        fontSize: 19,
                        fontWeight: 600,
                        letterSpacing: '-0.02em',
                        lineHeight: 1.25,
                        fontVariantNumeric: 'tabular-nums',
                        color: 'var(--color-text-primary)',
                      }}
                    >
                      {col.subtitle}
                    </div>
                  ) : null}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                      rowGap: 2,
                      flexWrap: 'wrap',
                      marginTop: 3,
                      minHeight: 16,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 11,
                        color:
                          hours > 0 ? 'var(--color-text-secondary)' : 'var(--color-text-disabled)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {col.summary || '未设置'}
                    </span>
                    {col.hint ? (
                      <span
                        style={{
                          fontSize: 10,
                          lineHeight: '16px',
                          padding: '0 5px',
                          borderRadius: 999,
                          color: 'var(--color-text-accent)',
                          background: 'var(--color-accent-muted)',
                        }}
                      >
                        {col.hint}
                      </span>
                    ) : null}
                  </div>
                  <div
                    aria-hidden="true"
                    style={{
                      marginTop: 6,
                      height: 3,
                      borderRadius: 2,
                      background: 'var(--color-gray-100)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${ratio * 100}%`,
                        height: '100%',
                        borderRadius: 2,
                        background: col.today
                          ? 'var(--color-accent)'
                          : isActive
                            ? 'var(--color-gray-1000)'
                            : 'var(--color-gray-600)',
                        transition: 'width 140ms ease',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `${TIME_COL}px repeat(${columns.length}, minmax(0, 1fr))`,
            }}
          >
            <div
              style={{
                position: 'sticky',
                left: 0,
                zIndex: 1,
                background: SURFACE,
                borderRight: '1px solid var(--color-border)',
              }}
            >
              {Array.from({ length: rows }, (_, i) => {
                const row = startRow + i;
                const hour = row % 2 === 0;
                return (
                  <div
                    key={row}
                    style={{
                      height: ROW_H,
                      fontSize: 11,
                      color: 'var(--color-text-secondary)',
                      paddingRight: 8,
                      textAlign: 'right',
                      lineHeight: `${ROW_H}px`,
                      fontVariantNumeric: 'tabular-nums',
                      borderTop: hour
                        ? '1px solid var(--color-border)'
                        : '1px dashed var(--color-gray-200)',
                    }}
                  >
                    {hour ? minutesToTod(row * 30) : ''}
                  </div>
                );
              })}
            </div>

            {columns.map((col, colIdx) => {
              const selected = preview[col.key] || EMPTY_SET;
              const original = value[col.key] || EMPTY_SET;
              const bookedRows = new Map(
                (booked?.[col.key] || []).map((item) => [item.index, item.label || '已有课']),
              );
              const columnTint = col.today
                ? 'color-mix(in srgb, var(--color-accent) 4%, transparent)'
                : col.weekend
                  ? 'color-mix(in srgb, var(--color-gray-1000) 1.5%, transparent)'
                  : 'transparent';
              return (
                <div
                  key={col.key}
                  style={{
                    position: 'relative',
                    borderLeft: '1px solid var(--color-border)',
                    background: columnTint,
                  }}
                >
                  {Array.from({ length: rows }, (_, i) => {
                    const row = startRow + i;
                    const on = selected.has(row);
                    const wasOn = original.has(row);
                    const dragging = drag ? inRect(drag, colIdx, row) : false;
                    const willAdd = !!drag && dragging && !wasOn;
                    const willRemove = !!drag && dragging && wasOn;
                    const isStart = on && !selected.has(row - 1);
                    const isEnd = on && !selected.has(row + 1);
                    const span = isStart ? runLength(selected, row) : 0;
                    const bookedLabel = bookedRows.get(row);
                    const hovered = hover?.col === colIdx && hover?.row === row;
                    const label =
                      isStart && span >= 2
                        ? `${minutesToTod(row * 30)} – ${minutesToTod((row + span) * 30)}`
                        : null;
                    let background = 'transparent';
                    if (willAdd)
                      background = 'color-mix(in srgb, var(--color-accent) 11%, transparent)';
                    else if (willRemove)
                      background = 'color-mix(in srgb, var(--color-error) 11%, transparent)';
                    else if (on) background = 'var(--color-gray-200)';
                    else if (hovered) background = 'var(--color-gray-100)';
                    if (bookedLabel && !on && !willRemove)
                      background = 'var(--color-warning-muted)';
                    const shadows: string[] = [];
                    if (on && !willRemove) {
                      shadows.push('inset 2px 0 0 var(--color-gray-1000)');
                      if (isStart) shadows.push('inset 0 1px 0 var(--color-gray-300)');
                      if (isEnd) shadows.push('inset 0 -1px 0 var(--color-gray-300)');
                    } else if (willAdd) {
                      shadows.push('inset 2px 0 0 var(--color-accent)');
                      shadows.push(
                        'inset 0 0 0 1px color-mix(in srgb, var(--color-accent) 35%, transparent)',
                      );
                    } else if (willRemove) {
                      shadows.push('inset 2px 0 0 var(--color-error)');
                      shadows.push(
                        'inset 0 0 0 1px color-mix(in srgb, var(--color-error) 35%, transparent)',
                      );
                    } else if (hovered) {
                      shadows.push('inset 0 0 0 1px var(--color-border-emphasized)');
                    }
                    return (
                      <div
                        key={row}
                        data-slot-cell
                        data-col={colIdx}
                        data-row={row}
                        role="gridcell"
                        aria-label={`${col.title} ${minutesToTod(row * 30)} ${
                          on ? '可约' : '不可约'
                        }${bookedLabel ? `，已有课：${bookedLabel}` : ''}`}
                        onPointerDown={(event) => {
                          if (event.button !== 0) return;
                          event.preventDefault();
                          onColumnInteract?.(col.key);
                          setHover({ col: colIdx, row });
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
                        onPointerEnter={() => setHover({ col: colIdx, row })}
                        style={{
                          position: 'relative',
                          height: ROW_H,
                          cursor: 'crosshair',
                          touchAction: 'none',
                          borderTop:
                            on && !willRemove
                              ? undefined
                              : row % 2 === 0
                                ? '1px solid var(--color-border)'
                                : '1px dashed var(--color-gray-200)',
                          backgroundColor: background,
                          backgroundImage: bookedLabel
                            ? 'repeating-linear-gradient(-45deg, transparent 0 4px, rgba(255, 174, 0, 0.48) 4px 5px)'
                            : undefined,
                          borderRadius: isStart || isEnd ? undefined : 0,
                          borderTopLeftRadius: isStart ? BLOCK_RADIUS : undefined,
                          borderTopRightRadius: isStart ? BLOCK_RADIUS : undefined,
                          borderBottomLeftRadius: isEnd ? BLOCK_RADIUS : undefined,
                          borderBottomRightRadius: isEnd ? BLOCK_RADIUS : undefined,
                          boxShadow: shadows.length ? shadows.join(', ') : undefined,
                          transition: 'background-color 90ms ease',
                        }}
                        title={
                          bookedLabel
                            ? `${minutesToTod(row * 30)} · ${bookedLabel}`
                            : `${minutesToTod(row * 30)}–${minutesToTod((row + 1) * 30)}`
                        }
                      >
                        {label ? (
                          <span
                            style={{
                              position: 'absolute',
                              top: 3,
                              left: 5,
                              right: 5,
                              fontSize: 10,
                              lineHeight: '13px',
                              fontWeight: 500,
                              letterSpacing: '0.01em',
                              color: 'var(--color-gray-900)',
                              background: bookedLabel ? 'rgba(255, 255, 255, 0.72)' : undefined,
                              borderRadius: bookedLabel ? 3 : undefined,
                              padding: bookedLabel ? '0 3px' : undefined,
                              fontVariantNumeric: 'tabular-nums',
                              pointerEvents: 'none',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {label}
                          </span>
                        ) : null}
                      </div>
                    );
                  })}
                  {col.today && showNow ? (
                    <div
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        top: nowTop,
                        height: 2,
                        background: 'var(--color-accent)',
                        zIndex: 2,
                        pointerEvents: 'none',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          left: -4,
                          top: -3,
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: 'var(--color-accent)',
                          boxShadow: `0 0 0 2px ${SURFACE}`,
                        }}
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div
        style={{
          padding: '10px 14px',
          borderTop: '1px solid var(--color-border)',
          background: MUTED,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <LegendSwatch />
            <Text type="supporting">可约</Text>
          </span>
          {showBookedLegend ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <LegendSwatch booked />
              <Text type="supporting">已排课</Text>
            </span>
          ) : null}
          {dragInfo ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background:
                    dragInfo.mode === 'remove' ? 'var(--color-error)' : 'var(--color-accent)',
                }}
              />
              <Text type="supporting">
                {dragInfo.mode === 'remove' ? '正在取消' : '正在选择'} · {dragInfo.label} ·{' '}
                {dragInfo.hours} 小时
              </Text>
            </span>
          ) : (
            <Text type="supporting">按住拖选，可跨天选择；从灰色块拖是取消。</Text>
          )}
        </div>
        <Text type="supporting" style={{ fontSize: 10 }}>
          每格 30 分钟
        </Text>
      </div>
    </div>
  );
}
