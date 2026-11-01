import { useMemo, useState, Fragment } from 'react';
import { Badge, Button, Dialog, EmptyState, Grid, Stack, TabList, Table, Text } from '@qhxh/ui';
import { Tab } from '@astryxdesign/core';
import type { ScheduleDto, ScheduleStatus } from '@qhxh/types';
import { proportional, pixel } from '@astryxdesign/core';
import type { TableColumn } from '@astryxdesign/core';
import { ChevronLeft, ChevronRight, MapPin, Monitor } from 'lucide-react';
import {
  SCHEDULE_STATUS_LABEL,
  SCHEDULE_STATUS_VARIANT,
  formatDate,
  formatDateTime,
  formatScheduleStudents,
  formatTime,
  pad,
} from '../utils/format';
import { getClassInEnterState, openClassIn } from '../utils/classin';

interface ScheduleCalendarProps {
  schedules: ScheduleDto[];
  loading?: boolean;
  onSelect?: (schedule: ScheduleDto) => void;
}

const DAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const HOURS = Array.from({ length: 12 }, (_, i) => 8 + i);

type ViewMode = 'week' | 'day' | 'list';

function fmtShortDate(d: Date) {
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function getWeekDates(base: Date) {
  const start = new Date(base);
  const day = start.getDay() || 7;
  start.setDate(start.getDate() - day + 1);
  start.setHours(0, 0, 0, 0);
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

function statusColor(status?: ScheduleStatus) {
  switch (status) {
    case 'completed':
      return 'var(--color-green-600, #16a34a)';
    case 'cancelled':
      return 'var(--color-red-600, #dc2626)';
    case 'rescheduled':
      return 'var(--color-orange-600, #ea580c)';
    default:
      return 'var(--color-gray-500, #737373)';
  }
}

function ClassInButton({ schedule }: { schedule: ScheduleDto }) {
  const state = getClassInEnterState(schedule);
  if (schedule.status === 'completed') return null;
  return (
    <span title={state.enterable ? '打开 ClassIn' : state.reason}>
      <Button
        label="进入教室"
        size="sm"
        variant="secondary"
        isDisabled={!state.enterable}
        onClick={() => {
          if (state.enterable && schedule.classinUrl) openClassIn(schedule.classinUrl);
        }}
      />
    </span>
  );
}

export function ScheduleCalendar({ schedules, loading }: ScheduleCalendarProps) {
  const [offset, setOffset] = useState(0);
  const [view, setView] = useState<ViewMode>('week');
  const [selected, setSelected] = useState<ScheduleDto | null>(null);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const anchor = useMemo(() => {
    const d = new Date(today);
    if (view === 'day') {
      d.setDate(today.getDate() + offset);
    } else {
      d.setDate(today.getDate() + offset * 7);
    }
    return d;
  }, [today, offset, view]);

  const weekDates = useMemo(() => getWeekDates(anchor), [anchor]);

  const filtered = useMemo(() => {
    if (view === 'list') {
      return [...schedules].sort(
        (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
      );
    }
    if (view === 'day') {
      return schedules.filter((s) => isSameDay(new Date(s.startTime), anchor));
    }
    return schedules.filter((s) => weekDates.some((wd) => isSameDay(wd, new Date(s.startTime))));
  }, [schedules, view, weekDates, anchor]);

  const listColumns: TableColumn<ScheduleDto & Record<string, unknown>>[] = [
    {
      key: 'time',
      header: '时间',
      width: proportional(1.4),
      renderCell: (row) => formatDateTime(row.startTime),
    },
    {
      key: 'student',
      header: '学员',
      width: proportional(1),
      renderCell: (row) => formatScheduleStudents(row),
    },
    {
      key: 'subject',
      header: '科目',
      width: proportional(0.8),
      renderCell: (row) => row.subject || '-',
    },
    {
      key: 'status',
      header: '状态',
      width: proportional(0.8),
      renderCell: (row) => {
        const st = (row.status || 'scheduled') as ScheduleStatus;
        return <Badge label={SCHEDULE_STATUS_LABEL[st]} variant={SCHEDULE_STATUS_VARIANT[st]} />;
      },
    },
    {
      key: 'location',
      header: '地点',
      width: proportional(1),
      renderCell: (row) => row.location || (row.classinUrl ? '线上' : '-'),
    },
    {
      key: 'actions',
      header: '操作',
      width: pixel(160),
      renderCell: (row) => (
        <Stack direction="horizontal" gap={2}>
          <Button label="详情" size="sm" variant="ghost" onClick={() => setSelected(row)} />
          <ClassInButton schedule={row} />
        </Stack>
      ),
    },
  ];

  const rangeLabel =
    view === 'day'
      ? formatDate(anchor.toISOString())
      : `${formatDate(weekDates[0].toISOString())} ~ ${formatDate(weekDates[6].toISOString())}`;

  return (
    <div
      className="qhxh-table-frame"
      style={{
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--color-background-surface)',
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
        <Stack direction="horizontal" gap={3} vAlign="center">
          <Button
            label="上一"
            icon={<ChevronLeft size={16} />}
            variant="secondary"
            size="sm"
            isIconOnly
            onClick={() => setOffset((w) => w - 1)}
          />
          <Text type="body">{rangeLabel}</Text>
          <Button
            label="下一"
            icon={<ChevronRight size={16} />}
            variant="secondary"
            size="sm"
            isIconOnly
            onClick={() => setOffset((w) => w + 1)}
          />
          <Button label="今天" variant="secondary" size="sm" onClick={() => setOffset(0)} />
        </Stack>
        <TabList
          value={view}
          onChange={(v) => {
            setView(v as ViewMode);
            setOffset(0);
          }}
        >
          <Tab value="week" label="周" />
          <Tab value="day" label="日" />
          <Tab value="list" label="列表" />
        </TabList>
      </Stack>

      <Stack padding={4}>
        {loading ? (
          <EmptyState title="Thinking · 深度思考中" isCompact />
        ) : view === 'list' ? (
          <Table
            data={filtered as (ScheduleDto & Record<string, unknown>)[]}
            columns={listColumns}
            idKey="id"
            emptyState={<EmptyState title="暂无排课" isCompact />}
          />
        ) : view === 'week' ? (
          filtered.length === 0 ? (
            <EmptyState title="本周暂无排课" isCompact />
          ) : (
            <Grid columns={8} gap={2}>
              <Text type="label" color="secondary">
                时间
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
                  <Text type="label" color="secondary" style={{ paddingBlock: 'var(--spacing-2)' }}>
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
                            onClick={() => setSelected(item)}
                            style={{
                              display: 'block',
                              width: '100%',
                              marginBottom: 4,
                              padding: '4px 6px',
                              borderRadius: 'var(--radius-sm)',
                              backgroundColor: 'var(--color-background-surface)',
                              borderLeft: `3px solid ${statusColor(item.status)}`,
                              textAlign: 'left',
                              border: '1px solid var(--color-border)',
                              borderLeftWidth: 3,
                              borderLeftColor: statusColor(item.status),
                              cursor: 'pointer',
                            }}
                          >
                            <Text type="label" weight="semibold">
                              {item.title ||
                                `${item.subject || ''} ${formatScheduleStudents(item)}`}
                            </Text>
                            <Text type="supporting" color="secondary">
                              {formatTime(item.startTime)}–{formatTime(item.endTime)}
                            </Text>
                            <Stack direction="horizontal" gap={1} vAlign="center">
                              {item.classinUrl ? <Monitor size={12} /> : <MapPin size={12} />}
                              <Text type="supporting" color="secondary">
                                {formatScheduleStudents(item)}
                              </Text>
                            </Stack>
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </Fragment>
              ))}
            </Grid>
          )
        ) : (
          <Stack gap={3}>
            {filtered.length === 0 && <EmptyState title="当日暂无排课" isCompact />}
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
                  borderLeft: `3px solid ${statusColor(s.status)}`,
                  cursor: 'pointer',
                }}
                onClick={() => setSelected(s)}
              >
                <Stack gap={1}>
                  <Stack direction="horizontal" gap={2} vAlign="center">
                    <Text type="body" weight="semibold">
                      {s.title}
                    </Text>
                    <Badge
                      label={SCHEDULE_STATUS_LABEL[(s.status || 'scheduled') as ScheduleStatus]}
                      variant={SCHEDULE_STATUS_VARIANT[(s.status || 'scheduled') as ScheduleStatus]}
                    />
                  </Stack>
                  <Text type="label" color="secondary">
                    {formatTime(s.startTime)} – {formatTime(s.endTime)}
                    {formatScheduleStudents(s) !== '-' ? ` · ${formatScheduleStudents(s)}` : ''}
                    {s.subject ? ` · ${s.subject}` : ''}
                    {s.location ? ` · ${s.location}` : ''}
                  </Text>
                </Stack>
                {/* Event barrier so ClassIn click does not open the row dialog. */}
                {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
                <div onClick={(e) => e.stopPropagation()}>
                  <ClassInButton schedule={s} />
                </div>
              </Stack>
            ))}
          </Stack>
        )}
      </Stack>

      <Dialog isOpen={selected !== null} onOpenChange={() => setSelected(null)} purpose="info">
        {selected && (
          <Stack gap={4} padding={4} style={{ minWidth: 320 }}>
            <Stack direction="horizontal" gap={2} vAlign="center" justify="between">
              <Text type="large">{selected.title}</Text>
              <Badge
                label={SCHEDULE_STATUS_LABEL[(selected.status || 'scheduled') as ScheduleStatus]}
                variant={
                  SCHEDULE_STATUS_VARIANT[(selected.status || 'scheduled') as ScheduleStatus]
                }
              />
            </Stack>
            <Stack gap={1}>
              <Text type="body">
                时间：{formatDateTime(selected.startTime)} – {formatTime(selected.endTime)}
              </Text>
              <Text type="body">学员：{formatScheduleStudents(selected)}</Text>
              <Text type="body">科目：{selected.subject || '-'}</Text>
              <Text type="body">
                地点：{selected.location || (selected.classinUrl ? '线上 ClassIn' : '-')}
              </Text>
              {selected.remark ? <Text type="body">备注：{selected.remark}</Text> : null}
            </Stack>
            <Stack direction="horizontal" gap={2} justify="end">
              <Button label="关闭" variant="secondary" onClick={() => setSelected(null)} />
              <ClassInButton schedule={selected} />
            </Stack>
          </Stack>
        )}
      </Dialog>
    </div>
  );
}
