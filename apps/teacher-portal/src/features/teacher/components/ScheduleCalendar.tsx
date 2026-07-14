import { useState, Fragment } from 'react';
import { Button, Grid, Stack, Text } from '@qhxh/ui';
import { TabList, Tab } from '@astryxdesign/core';
import type { ScheduleDto } from '@qhxh/types';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';

interface ScheduleCalendarProps {
  schedules: ScheduleDto[];
  loading?: boolean;
  onEdit?: (schedule: ScheduleDto) => void;
}

const DAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const HOURS = Array.from({ length: 12 }, (_, i) => 8 + i);

function pad(n: number) {
  return n.toString().padStart(2, '0');
}

function fmtDate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function fmtShortDate(d: Date) {
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function fmtTime(d: Date) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getWeekDates(base: Date) {
  const start = new Date(base);
  const day = start.getDay() || 7;
  start.setDate(start.getDate() - day + 1);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function ScheduleCalendar({ schedules, loading, onEdit }: ScheduleCalendarProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [view, setView] = useState('week');
  const today = new Date();
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() + weekOffset * 7);
  const weekDates = getWeekDates(weekStart);

  const filtered = schedules.filter((s) => {
    const d = new Date(s.startTime);
    return weekDates.some((wd) => isSameDay(wd, d));
  });

  return (
    <div
      style={{
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--color-background-100)',
      }}
    >
      <Stack
        direction="horizontal"
        gap={4}
        vAlign="center"
        justify="between"
        padding={4}
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        <Stack direction="horizontal" gap={3} vAlign="center">
          <Button
            label="上一周"
            icon={<ChevronLeft size={16} />}
            variant="secondary"
            size="sm"
            isIconOnly
            onClick={() => setWeekOffset((w) => w - 1)}
          />
          <Text type="body">
            {fmtDate(weekDates[0])} ~ {fmtDate(weekDates[6])}
          </Text>
          <Button
            label="下一周"
            icon={<ChevronRight size={16} />}
            variant="secondary"
            size="sm"
            isIconOnly
            onClick={() => setWeekOffset((w) => w + 1)}
          />
        </Stack>
        <Stack direction="horizontal" gap={3} vAlign="center">
          <TabList value={view} onChange={setView}>
            <Tab value="week" label="周视图" />
            <Tab value="day" label="日视图" />
          </TabList>
          {onEdit && (
            <Button label="新增" icon={<Plus size={16} />} size="sm" variant="secondary" />
          )}
        </Stack>
      </Stack>

      <Stack padding={4}>
        {loading ? (
          <Text
            type="body"
            color="secondary"
            style={{ textAlign: 'center', padding: 'var(--spacing-8) 0' }}
          >
            加载中...
          </Text>
        ) : (
          <>
            {view === 'week' ? (
              <Grid columns={8} gap={2}>
                <Text type="label" color="secondary">
                  时间\日期
                </Text>
                {weekDates.map((d, i) => (
                  <Stack key={i} gap={0.5} vAlign="center">
                    <Text type="label" color="secondary">
                      {DAYS[i]}
                    </Text>
                    <Text type="body">{fmtShortDate(d)}</Text>
                  </Stack>
                ))}
                {HOURS.map((hour) => (
                  <Fragment key={`h-${hour}`}>
                    <Text
                      type="label"
                      color="secondary"
                      style={{ paddingBlock: 'var(--spacing-2)' }}
                    >
                      {hour}:00
                    </Text>
                    {weekDates.map((d, idx) => {
                      const items = filtered.filter((s) => {
                        const sd = new Date(s.startTime);
                        return isSameDay(sd, d) && sd.getHours() === hour;
                      });
                      return (
                        <div
                          key={idx}
                          style={{
                            minHeight: '3rem',
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor: 'var(--color-gray-100)',
                            padding: 'var(--spacing-1)',
                          }}
                        >
                          {items.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => onEdit?.(item)}
                              style={{
                                display: 'block',
                                width: '100%',
                                marginBottom: 4,
                                padding: '2px 4px',
                                borderRadius: 'var(--radius-sm)',
                                backgroundColor: 'var(--color-blue-100)',
                                color: 'var(--color-blue-900)',
                                textAlign: 'left',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                border: 'none',
                                cursor: 'pointer',
                              }}
                            >
                              <Text type="label">{item.title}</Text>
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </Fragment>
                ))}
              </Grid>
            ) : (
              <Stack gap={3}>
                {filtered.length === 0 && (
                  <Text
                    type="body"
                    color="secondary"
                    style={{ textAlign: 'center', padding: 'var(--spacing-8) 0' }}
                  >
                    今日无课程
                  </Text>
                )}
                {filtered.map((s) => (
                  <Stack
                    key={s.id}
                    direction="horizontal"
                    gap={3}
                    vAlign="center"
                    justify="between"
                    padding={3}
                    style={{
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <Stack gap={1}>
                      <Text type="body" weight="semibold">
                        {s.title}
                      </Text>
                      <Text type="label" color="secondary">
                        {fmtTime(new Date(s.startTime))} - {fmtTime(new Date(s.endTime))}
                        {s.location && ` · ${s.location}`}
                      </Text>
                    </Stack>
                    {onEdit && (
                      <Button
                        label="编辑"
                        variant="secondary"
                        size="sm"
                        onClick={() => onEdit(s)}
                      />
                    )}
                  </Stack>
                ))}
              </Stack>
            )}
          </>
        )}
      </Stack>
    </div>
  );
}
