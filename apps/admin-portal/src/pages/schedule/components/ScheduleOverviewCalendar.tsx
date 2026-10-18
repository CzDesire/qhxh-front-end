import { useMemo } from 'react';
import { Button, EmptyState, Stack, TabList, Text } from '@qhxh/ui';
import { Tab } from '@astryxdesign/core';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ScheduleDto } from '@qhxh/types';
import { formatScheduleStudents, teacherColor } from '../scheduleLabels';
import {
  DEFAULT_GRID_END_ROW,
  DEFAULT_GRID_START_ROW,
  SLOTS_PER_DAY,
  SLOT_STEP_MINUTES,
  formatHm,
  formatYmd,
  layoutLanes,
  minutesToTod,
  monthCells,
  parseLocal,
  sameDay,
  slotIndexFromDate,
  weekDates,
} from '../slotOptions';

const DAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const ROW_H = 28;
const TIME_COL = 58;

interface Props {
  schedules: ScheduleDto[];
  loading?: boolean;
  weekStart: Date;
  monthAnchor: Date;
  view: 'week' | 'month';
  fullDay?: boolean;
  onViewChange: (view: 'week' | 'month') => void;
  onWeekDelta: (delta: number) => void;
  onMonthDelta: (delta: number) => void;
  onReset: () => void;
  onSelect?: (item: ScheduleDto) => void;
  onPickDay?: (day: Date) => void;
}

export function ScheduleOverviewCalendar({
  schedules,
  loading,
  weekStart,
  monthAnchor,
  view,
  fullDay = false,
  onViewChange,
  onWeekDelta,
  onMonthDelta,
  onReset,
  onSelect,
  onPickDay,
}: Props) {
  const days = weekDates(weekStart);
  const monthDays = monthCells(monthAnchor);
  const rangeLabel =
    view === 'week'
      ? `${formatYmd(days[0])} ~ ${formatYmd(days[6])}`
      : `${monthAnchor.getFullYear()}年${monthAnchor.getMonth() + 1}月`;

  return (
    <div
      style={{
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        background: 'var(--color-background-surface)',
        overflow: 'hidden',
      }}
    >
      <Stack
        direction="horizontal"
        gap={4}
        vAlign="center"
        justify="between"
        padding={4}
        style={{ borderBottom: '1px solid var(--color-border)', flexWrap: 'wrap' }}
      >
        <Stack direction="horizontal" gap={2} vAlign="center">
          <Button
            label="上一"
            size="sm"
            variant="secondary"
            isIconOnly
            icon={<ChevronLeft size={16} />}
            onClick={() => (view === 'week' ? onWeekDelta(-1) : onMonthDelta(-1))}
          />
          <Text type="large">{rangeLabel}</Text>
          <Button
            label="下一"
            size="sm"
            variant="secondary"
            isIconOnly
            icon={<ChevronRight size={16} />}
            onClick={() => (view === 'week' ? onWeekDelta(1) : onMonthDelta(1))}
          />
          <Button size="sm" variant="ghost" label="今天" onClick={onReset} />
        </Stack>
        <TabList value={view} onChange={(next) => onViewChange(next as 'week' | 'month')}>
          <Tab value="week" label="周" />
          <Tab value="month" label="月" />
        </TabList>
      </Stack>

      {loading ? (
        <Stack padding={6}>
          <EmptyState title="Thinking · 深度思考中" isCompact />
        </Stack>
      ) : view === 'week' ? (
        <WeekGrid days={days} schedules={schedules} fullDay={fullDay} onSelect={onSelect} />
      ) : (
        <MonthGrid
          days={monthDays}
          month={monthAnchor.getMonth()}
          schedules={schedules}
          onSelect={onSelect}
          onPickDay={onPickDay}
        />
      )}
    </div>
  );
}

function WeekGrid({
  days,
  schedules,
  fullDay,
  onSelect,
}: {
  days: Date[];
  schedules: ScheduleDto[];
  fullDay: boolean;
  onSelect?: (item: ScheduleDto) => void;
}) {
  const startRow = fullDay ? 0 : DEFAULT_GRID_START_ROW;
  const endRow = fullDay ? SLOTS_PER_DAY : DEFAULT_GRID_END_ROW;
  const rows = endRow - startRow;
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const byDay = days.map((day) => {
    const items = schedules
      .map((item) => {
        const start = parseLocal(item.startTime);
        const end = parseLocal(item.endTime);
        if (!start || !end || !sameDay(start, day)) return null;
        const startIndex = slotIndexFromDate(start);
        const endMins = end.getHours() * 60 + end.getMinutes();
        const endIndex = Math.max(
          startIndex + 1,
          Math.ceil(endMins / SLOT_STEP_MINUTES) || SLOTS_PER_DAY,
        );
        return {
          item,
          startMs: start.getTime(),
          endMs: end.getTime(),
          startIndex,
          endIndex,
          start,
          end,
        };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));
    return layoutLanes(items);
  });

  return (
    <div style={{ maxHeight: 680, overflow: 'auto' }}>
      <div style={{ minWidth: 860 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `${TIME_COL}px repeat(7, minmax(0, 1fr))`,
            position: 'sticky',
            top: 0,
            zIndex: 2,
            background: 'var(--color-background-body)',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          <div />
          {days.map((day, i) => {
            const isToday = sameDay(day, today);
            return (
              <div
                key={formatYmd(day)}
                style={{
                  padding: '10px 6px',
                  textAlign: 'center',
                  background: isToday ? 'var(--color-gray-100)' : undefined,
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 600 }}>{DAY_LABELS[i]}</div>
                <div style={{ fontSize: 12, color: 'var(--color-gray-700)', marginTop: 2 }}>
                  {day.getMonth() + 1}/{day.getDate()}
                </div>
              </div>
            );
          })}
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `${TIME_COL}px repeat(7, minmax(0, 1fr))`,
          }}
        >
          <div>
            {Array.from({ length: rows }, (_, i) => {
              const row = startRow + i;
              return (
                <div
                  key={row}
                  style={{
                    height: ROW_H,
                    fontSize: 11,
                    color: 'var(--color-gray-600)',
                    paddingLeft: 8,
                    lineHeight: `${ROW_H}px`,
                    borderTop: row % 2 === 0 ? '1px solid var(--color-border)' : undefined,
                  }}
                >
                  {row % 2 === 0 ? minutesToTod(row * SLOT_STEP_MINUTES) : ''}
                </div>
              );
            })}
          </div>
          {days.map((day, dayIdx) => (
            <div
              key={formatYmd(day)}
              style={{
                position: 'relative',
                height: rows * ROW_H,
                borderLeft: '1px solid var(--color-border)',
                background: sameDay(day, today) ? 'var(--color-background-body)' : undefined,
              }}
            >
              {Array.from({ length: rows }, (_, i) => {
                const row = startRow + i;
                return (
                  <div
                    key={row}
                    style={{
                      position: 'absolute',
                      top: i * ROW_H,
                      left: 0,
                      right: 0,
                      height: ROW_H,
                      borderTop:
                        row % 2 === 0
                          ? '1px solid var(--color-border)'
                          : '1px dashed var(--color-gray-400)',
                    }}
                  />
                );
              })}
              {byDay[dayIdx].map((ev) => {
                const visStart = Math.max(ev.startIndex, startRow);
                const visEnd = Math.min(ev.endIndex, endRow);
                if (visEnd <= visStart) return null;
                const width = `${100 / ev.laneCount}%`;
                const left = `${(ev.lane * 100) / ev.laneCount}%`;
                const cancelled = ev.item.status === 'cancelled';
                return (
                  <button
                    key={ev.item.id}
                    type="button"
                    onClick={() => onSelect?.(ev.item)}
                    style={{
                      position: 'absolute',
                      top: (visStart - startRow) * ROW_H + 1,
                      height: Math.max(ROW_H - 2, (visEnd - visStart) * ROW_H - 2),
                      left,
                      width,
                      padding: '2px 4px',
                      border: 'none',
                      borderLeft: `3px solid ${teacherColor(ev.item.teacherId)}`,
                      borderRadius: 4,
                      background: cancelled
                        ? 'var(--color-gray-200)'
                        : 'var(--color-background-surface)',
                      boxShadow: '0 0 0 1px var(--color-border)',
                      textAlign: 'left',
                      cursor: 'pointer',
                      overflow: 'hidden',
                      opacity: cancelled ? 0.55 : 1,
                      zIndex: 1,
                    }}
                    title={`${ev.item.teacherName || '教师'} · ${formatScheduleStudents(ev.item)} ${formatHm(ev.start)}–${formatHm(ev.end)}`}
                  >
                    <div style={{ fontSize: 11, fontWeight: 600, lineHeight: 1.2 }}>
                      {formatHm(ev.start)} {formatScheduleStudents(ev.item)}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--color-gray-700)' }}>
                      {ev.item.teacherName || ''}
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MonthGrid({
  days,
  month,
  schedules,
  onSelect,
  onPickDay,
}: {
  days: Date[];
  month: number;
  schedules: ScheduleDto[];
  onSelect?: (item: ScheduleDto) => void;
  onPickDay?: (day: Date) => void;
}) {
  const today = new Date();
  const grouped = new Map<string, ScheduleDto[]>();
  for (const item of schedules) {
    const start = parseLocal(item.startTime);
    if (!start) continue;
    const key = formatYmd(start);
    const list = grouped.get(key) || [];
    list.push(item);
    grouped.set(key, list);
  }

  return (
    <div style={{ padding: 12 }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: 1,
          background: 'var(--color-border)',
          border: '1px solid var(--color-border)',
          borderRadius: 8,
          overflow: 'hidden',
        }}
      >
        {DAY_LABELS.map((label) => (
          <div
            key={label}
            style={{
              background: 'var(--color-background-body)',
              padding: '8px 6px',
              textAlign: 'center',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {label}
          </div>
        ))}
        {days.map((day) => {
          const key = formatYmd(day);
          const items = (grouped.get(key) || []).filter((s) => s.status !== 'cancelled');
          const inMonth = day.getMonth() === month;
          const isToday = sameDay(day, today);
          const visible = items.slice(0, 3);
          const extra = items.length - visible.length;
          return (
            <div
              key={key}
              role="button"
              tabIndex={0}
              onClick={() => onPickDay?.(day)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPickDay?.(day);
                }
              }}
              style={{
                minHeight: 112,
                background: isToday ? 'var(--color-gray-100)' : 'var(--color-background-surface)',
                padding: 6,
                cursor: 'pointer',
                opacity: inMonth ? 1 : 0.45,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: isToday ? 700 : 500, marginBottom: 4 }}>
                {day.getDate()}
              </div>
              {visible.map((item) => {
                const start = parseLocal(item.startTime);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect?.(item);
                    }}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      border: 'none',
                      borderLeft: `3px solid ${teacherColor(item.teacherId)}`,
                      background: 'var(--color-background-body)',
                      borderRadius: 3,
                      padding: '2px 4px',
                      marginBottom: 3,
                      fontSize: 11,
                      cursor: 'pointer',
                      overflow: 'hidden',
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {start ? formatHm(start) : ''} {formatScheduleStudents(item)}
                  </button>
                );
              })}
              {extra > 0 ? (
                <div style={{ fontSize: 11, color: 'var(--color-gray-700)' }}>还有 {extra} 节</div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
