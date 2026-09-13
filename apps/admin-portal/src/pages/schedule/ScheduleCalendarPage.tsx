import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Badge, Banner, Button, Dialog, Selector, Stack, Text } from '@qhxh/ui';
import type { ScheduleDto } from '@qhxh/types';
import { PageHeader } from '../../features/content/components/PageHeader';
import { fetchSchedules, fetchTeachers } from '../../features/people/api/peopleApi';
import { ScheduleOverviewCalendar } from './components/ScheduleOverviewCalendar';
import {
  formatScheduleStudents,
  scheduleStatusLabel,
  scheduleStatusVariant,
} from './scheduleLabels';
import {
  addDays,
  formatHm,
  formatYmd,
  monthCells,
  parseLocal,
  startOfWeek,
  weekDates,
} from './slotOptions';

export default function ScheduleCalendarPage() {
  const navigate = useNavigate();
  const [view, setView] = useState<'week' | 'month'>('week');
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [teacherId, setTeacherId] = useState<number | null>(null);
  const [fullDay, setFullDay] = useState(false);
  const [selected, setSelected] = useState<ScheduleDto | null>(null);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const weekStart = useMemo(() => addDays(startOfWeek(today), weekOffset * 7), [today, weekOffset]);
  const monthAnchor = useMemo(
    () => new Date(today.getFullYear(), today.getMonth() + monthOffset, 1),
    [today, monthOffset],
  );

  const range = useMemo(() => {
    if (view === 'week') {
      const days = weekDates(weekStart);
      return { from: formatYmd(days[0]), to: formatYmd(days[6]) };
    }
    const cells = monthCells(monthAnchor);
    return { from: formatYmd(cells[0]), to: formatYmd(cells[41]) };
  }, [view, weekStart, monthAnchor]);

  const teachers = useQuery({
    queryKey: ['admin', 'people', 'teachers', 'calendar'],
    queryFn: () => fetchTeachers({ status: 'active', pageSize: 200 }),
  });

  const schedules = useQuery({
    queryKey: ['admin', 'schedules', 'calendar', range.from, range.to, teacherId],
    queryFn: () =>
      fetchSchedules({
        from: range.from,
        to: range.to,
        teacherId: teacherId ?? undefined,
        pageNum: 1,
        pageSize: 500,
      }),
  });

  const teacherOptions = [
    { value: 'all', label: '全部老师' },
    ...(teachers.data?.rows || []).map((t) => ({
      value: String(t.userId),
      label: t.displayName || t.userName,
    })),
  ];

  const rows = schedules.data?.rows || [];

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="排课日历"
        description="看全部老师的课表。周视图按 7×24 小时铺开，月视图看整体密度。"
        createLabel="预约排课"
        onCreate={() => navigate('/schedule/book')}
        extra={
          <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
            <Selector
              label="老师"
              isLabelHidden
              hasSearch
              searchPlaceholder="筛选老师"
              options={teacherOptions}
              value={teacherId != null ? String(teacherId) : 'all'}
              onChange={(value) => setTeacherId(value === 'all' ? null : Number(value))}
              width={220}
            />
            <Button
              size="sm"
              variant="secondary"
              label={fullDay ? '显示 07:00–22:00' : '显示 24 小时'}
              onClick={() => setFullDay((v) => !v)}
            />
          </Stack>
        }
      />

      {schedules.isError ? <Banner status="error" title="课表加载失败，请刷新后重试。" /> : null}

      <ScheduleOverviewCalendar
        schedules={rows}
        loading={schedules.isLoading}
        weekStart={weekStart}
        monthAnchor={monthAnchor}
        view={view}
        fullDay={fullDay}
        onViewChange={(next) => {
          setView(next);
        }}
        onWeekDelta={(delta) => setWeekOffset((n) => n + delta)}
        onMonthDelta={(delta) => setMonthOffset((n) => n + delta)}
        onReset={() => {
          setWeekOffset(0);
          setMonthOffset(0);
        }}
        onSelect={setSelected}
        onPickDay={(day) => {
          const start = startOfWeek(today);
          const picked = startOfWeek(day);
          setWeekOffset(
            Math.round((picked.getTime() - start.getTime()) / (7 * 24 * 60 * 60 * 1000)),
          );
          setView('week');
        }}
      />

      <Dialog isOpen={selected !== null} onOpenChange={() => setSelected(null)} purpose="info">
        {selected ? (
          <Stack gap={4} padding={4} style={{ minWidth: 320 }}>
            <Stack direction="horizontal" gap={2} vAlign="center" justify="between">
              <Text type="large">{selected.title}</Text>
              <Badge
                label={scheduleStatusLabel(selected.status)}
                variant={scheduleStatusVariant(selected.status)}
              />
            </Stack>
            <Stack gap={1}>
              <Text type="body">
                时间：{selected.startTime} – {formatHm(parseLocal(selected.endTime) || new Date(0))}
              </Text>
              <Text type="body">教师：{selected.teacherName || '-'}</Text>
              <Text type="body">学员：{formatScheduleStudents(selected)}</Text>
              <Text type="body">科目：{selected.subject || '-'}</Text>
              <Text type="body">
                地点：{selected.location || (selected.classinUrl ? '线上 ClassIn' : '-')}
              </Text>
              {selected.forceBooked ? (
                <Text type="body">强制排课：{selected.forceReason || '是'}</Text>
              ) : null}
              {selected.remark ? <Text type="body">备注：{selected.remark}</Text> : null}
            </Stack>
            <Stack direction="horizontal" gap={2} justify="end">
              <Button label="关闭" variant="secondary" onClick={() => setSelected(null)} />
              <Button
                label="详情"
                variant="primary"
                onClick={() => navigate(`/schedule/${selected.id}`)}
              />
            </Stack>
          </Stack>
        ) : null}
      </Dialog>
    </Stack>
  );
}
