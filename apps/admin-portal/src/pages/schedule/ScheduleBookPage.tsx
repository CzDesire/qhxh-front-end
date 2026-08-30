import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Banner, Button, Card, CheckboxInput, Selector, Stack, Text, TextInput } from '@qhxh/ui';
import type { TeacherAvailPreviewDto } from '@qhxh/types';
import { PageHeader } from '../../features/content/components/PageHeader';
import {
  createSchedule,
  fetchBindings,
  fetchTeacherAvailability,
  fetchTeachers,
} from '../../features/people/api/peopleApi';
import {
  addMinutes,
  formatHm,
  formatYmd,
  listBookableStarts,
  periodLabel,
  sameDay,
} from './slotOptions';

const DAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const DURATIONS = [30, 45, 60, 90, 120];

function pad(n: number) {
  return n.toString().padStart(2, '0');
}

function startOfWeek(base: Date) {
  const start = new Date(base);
  start.setHours(0, 0, 0, 0);
  const day = start.getDay() || 7;
  start.setDate(start.getDate() - day + 1);
  return start;
}

function weekDates(base: Date) {
  const start = startOfWeek(base);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

function parseLocal(value?: string | null): Date | null {
  if (!value) return null;
  const m = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (!m) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
}

function formatLocal(d: Date) {
  return `${formatYmd(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
}

function slotValue(start: Date) {
  return `${formatYmd(start)} ${formatHm(start)}`;
}

export default function ScheduleBookPage() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [teacherId, setTeacherId] = useState<number | null>(null);
  const [studentId, setStudentId] = useState<number | null>(null);
  const [duration, setDuration] = useState(60);
  const [title, setTitle] = useState('1v1 课程');
  const [subject, setSubject] = useState('IELTS');
  const [location, setLocation] = useState('线上 ClassIn');
  const [classinUrl, setClassinUrl] = useState('');
  const [force, setForce] = useState(false);
  const [forceReason, setForceReason] = useState('');
  const [pickStart, setPickStart] = useState<Date | null>(null);
  const [selectedYmd, setSelectedYmd] = useState<string | null>(null);
  const [forceStart, setForceStart] = useState('');
  const [forceEnd, setForceEnd] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const weekStart = useMemo(() => {
    const d = startOfWeek(new Date());
    d.setDate(d.getDate() + weekOffset * 7);
    return d;
  }, [weekOffset]);
  const days = weekDates(weekStart);
  const from = formatYmd(days[0]);
  const to = formatYmd(days[6]);

  const teachers = useQuery({
    queryKey: ['admin', 'people', 'teachers', 'book'],
    queryFn: () => fetchTeachers({ status: 'active', pageSize: 200 }),
  });

  const bindings = useQuery({
    queryKey: ['admin', 'people', 'bindings', teacherId],
    queryFn: () => fetchBindings({ teacherId: teacherId!, status: 'active', pageSize: 200 }),
    enabled: Boolean(teacherId),
  });

  const availability = useQuery({
    queryKey: ['admin', 'teachers', teacherId, 'availability', from, to],
    queryFn: () => fetchTeacherAvailability(teacherId!, { from, to }),
    enabled: Boolean(teacherId),
  });

  const book = useMutation({
    mutationFn: createSchedule,
    onSuccess: () => {
      setSuccess('已预约，课表已写入');
      setError(null);
      setPickStart(null);
      availability.refetch();
    },
    onError: (err: unknown) => {
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message?: string }).message)
          : '预约失败';
      setError(msg);
      setSuccess(null);
    },
  });

  const preview: TeacherAvailPreviewDto | undefined = availability.data;
  const teacherRows = teachers.data?.rows || [];
  const students = (bindings.data?.rows || []).filter((b) => b.status === 'active');

  const parsedWindows = useMemo(
    () =>
      (preview?.freeWindows || [])
        .map((w) => {
          const start = parseLocal(w.startTime);
          const end = parseLocal(w.endTime);
          return start && end ? { start, end } : null;
        })
        .filter((w): w is { start: Date; end: Date } => Boolean(w)),
    [preview?.freeWindows],
  );

  const selectedDay = useMemo(
    () => days.find((d) => formatYmd(d) === selectedYmd) || null,
    [days, selectedYmd],
  );

  const dayWindows = useMemo(
    () => (selectedDay ? parsedWindows.filter((w) => sameDay(w.start, selectedDay)) : []),
    [parsedWindows, selectedDay],
  );

  const bookableStarts = useMemo(
    () => listBookableStarts(dayWindows, duration),
    [dayWindows, duration],
  );

  const pickStartValid =
    pickStart != null && bookableStarts.some((s) => s.getTime() === pickStart.getTime());
  const resolvedPickStart = pickStartValid ? pickStart : null;
  const pickEnd = resolvedPickStart
    ? addMinutes(resolvedPickStart, duration)
    : parseLocal(forceEnd);

  const resolvedStart = resolvedPickStart || parseLocal(forceStart);
  const resolvedEnd = resolvedPickStart && pickEnd ? pickEnd : parseLocal(forceEnd);

  const teacherOptions = teacherRows.map((t) => ({
    value: String(t.userId),
    label: t.displayName || t.userName,
  }));

  const studentOptions = students.map((b) => ({
    value: String(b.studentId),
    label: b.studentName || String(b.studentId),
  }));

  const handleTeacherChange = (value: string) => {
    setTeacherId(Number(value));
    setStudentId(null);
    setPickStart(null);
    setSelectedYmd(null);
    setError(null);
    setSuccess(null);
  };

  const handleDayClick = (d: Date) => {
    setSelectedYmd(formatYmd(d));
    setPickStart(null);
    setError(null);
    setSuccess(null);
  };

  const handlePickStart = (start: Date) => {
    setPickStart(start);
    setSelectedYmd(formatYmd(start));
    setError(null);
    setSuccess(null);
  };

  const handleDuration = (minutes: number) => {
    setDuration(minutes);
  };

  const handleSubmit = async () => {
    if (!teacherId || !studentId || !resolvedStart || !resolvedEnd) {
      setError('请选择教师、学员和时间');
      return;
    }
    if (force && !forceReason.trim()) {
      setError('强制排课必须填写原因');
      return;
    }
    await book.mutateAsync({
      teacherId,
      studentId,
      title: title || '1v1 课程',
      subject,
      location,
      classinUrl: classinUrl || undefined,
      startTime: formatLocal(resolvedStart),
      endTime: formatLocal(resolvedEnd),
      status: 'scheduled',
      force,
      forceReason: force ? forceReason : undefined,
    });
  };

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="预约排课"
        description="按老师公布的空档约 1v1 课；不在空档内需勾选强制排课"
      />

      {error ? <Banner status="error" title={error} /> : null}
      {success ? <Banner status="success" title={success} /> : null}

      <Card padding={4}>
        <Stack gap={3}>
          <Text type="large">1. 选老师</Text>
          <Selector
            label="老师"
            placeholder="请选择老师"
            hasSearch
            searchPlaceholder="搜索老师"
            isLoading={teachers.isLoading}
            options={teacherOptions}
            value={teacherId != null ? String(teacherId) : undefined}
            onChange={handleTeacherChange}
            isRequired
            width={360}
          />
          {teacherRows.length === 0 && !teachers.isLoading ? (
            <Text type="supporting">暂无教师</Text>
          ) : null}
        </Stack>
      </Card>

      <Card padding={4}>
        <Stack gap={3}>
          <Text type="large">2. 选学员（须已绑定）</Text>
          <Selector
            label="学员"
            placeholder={
              !teacherId ? '请先选择老师' : students.length ? '请选择学员' : '该老师暂无绑定学员'
            }
            hasSearch
            searchPlaceholder="搜索学员"
            isDisabled={!teacherId || students.length === 0}
            isLoading={Boolean(teacherId) && bindings.isLoading}
            options={studentOptions}
            value={studentId != null ? String(studentId) : undefined}
            onChange={(value) => setStudentId(Number(value))}
            isRequired
            width={360}
          />
          {teacherId && !bindings.isLoading && students.length === 0 ? (
            <Text type="supporting">该老师暂无绑定学员，请先到人员管理建立绑定。</Text>
          ) : null}
        </Stack>
      </Card>

      <Card padding={4}>
        <Stack gap={3}>
          <Stack direction="horizontal" justify="between" vAlign="center">
            <Text type="large">
              3. 选空档 · {from} ~ {to}
            </Text>
            <Stack direction="horizontal" gap={2}>
              <Button
                size="sm"
                variant="secondary"
                label="上一周"
                onClick={() => setWeekOffset((n) => n - 1)}
              />
              <Button size="sm" variant="secondary" label="本周" onClick={() => setWeekOffset(0)} />
              <Button
                size="sm"
                variant="secondary"
                label="下一周"
                onClick={() => setWeekOffset((n) => n + 1)}
              />
            </Stack>
          </Stack>

          {!teacherId ? (
            <Text type="supporting">选择教师后显示空档</Text>
          ) : availability.isLoading ? (
            <Text type="supporting">Thinking · 深度思考中</Text>
          ) : (preview?.freeWindows || []).length === 0 && (preview?.booked || []).length === 0 ? (
            <Text type="supporting">该老师尚未公布可用时间</Text>
          ) : (
            <Stack gap={3}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  gap: 8,
                }}
              >
                {days.map((d, i) => {
                  const ymd = formatYmd(d);
                  const windows = parsedWindows.filter((w) => sameDay(w.start, d));
                  const booked = (preview?.booked || []).filter((s) => {
                    const start = parseLocal(s.startTime);
                    return start && sameDay(start, d);
                  });
                  const selected = selectedYmd === ymd;
                  return (
                    <div
                      key={ymd}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleDayClick(d)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleDayClick(d);
                        }
                      }}
                      style={{
                        border: selected
                          ? '2px solid var(--color-gray-900)'
                          : '1px solid var(--color-border)',
                        borderRadius: 8,
                        padding: 8,
                        minHeight: 140,
                        textAlign: 'left',
                        background: selected
                          ? 'var(--color-gray-100)'
                          : 'var(--color-background-100)',
                        cursor: 'pointer',
                      }}
                    >
                      <Text type="supporting">
                        {DAY_LABELS[i]} {ymd.slice(5)}
                      </Text>
                      {windows.map((w) => (
                        <div
                          key={`${w.start.getTime()}-${w.end.getTime()}`}
                          style={{ marginTop: 6, fontSize: 12 }}
                        >
                          空档 {formatHm(w.start)}–{formatHm(w.end)}
                        </div>
                      ))}
                      {booked.map((s) => {
                        const start = parseLocal(s.startTime);
                        const end = parseLocal(s.endTime);
                        return (
                          <div
                            key={s.id}
                            style={{
                              marginTop: 6,
                              fontSize: 12,
                              color: 'var(--color-gray-500)',
                              textDecoration: s.status === 'cancelled' ? 'line-through' : undefined,
                            }}
                          >
                            已排 {start ? formatHm(start) : ''}–{end ? formatHm(end) : ''}{' '}
                            {s.studentName || ''}
                          </div>
                        );
                      })}
                      {windows.length === 0 && booked.length === 0 ? (
                        <Text type="supporting">—</Text>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              <Text type="supporting">
                先点一天，再从空档里选一段具体课时（例如 14:00–15:00）。
              </Text>

              <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
                {DURATIONS.map((m) => (
                  <Button
                    key={m}
                    size="sm"
                    variant={duration === m ? 'primary' : 'secondary'}
                    label={`${m} 分钟`}
                    onClick={() => handleDuration(m)}
                  />
                ))}
              </Stack>

              {!selectedDay ? (
                <Text type="supporting">请先在日历中选择一天</Text>
              ) : dayWindows.length === 0 ? (
                <Text type="supporting">这天没有空档，请换一天或勾选强制排课</Text>
              ) : bookableStarts.length === 0 ? (
                <Text type="supporting">当天空档装不下 {duration} 分钟，请缩短时长或换一天</Text>
              ) : (
                <Stack gap={3}>
                  <Text>可选课时（{duration} 分钟）</Text>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(108px, 1fr))',
                      gap: 6,
                      maxHeight: 280,
                      overflowY: 'auto',
                    }}
                  >
                    {bookableStarts.map((start) => {
                      const selected = resolvedPickStart?.getTime() === start.getTime();
                      return (
                        <button
                          key={slotValue(start)}
                          type="button"
                          onClick={() => handlePickStart(start)}
                          style={{
                            border: '1px solid var(--color-border)',
                            borderRadius: 6,
                            padding: '6px 4px',
                            fontSize: 12,
                            cursor: 'pointer',
                            background: selected
                              ? 'var(--color-gray-900)'
                              : 'var(--color-background-100)',
                            color: selected ? 'var(--color-background-100)' : 'inherit',
                          }}
                        >
                          {periodLabel(start, duration)}
                        </button>
                      );
                    })}
                  </div>
                </Stack>
              )}
            </Stack>
          )}
        </Stack>
      </Card>

      <Card padding={4}>
        <Stack gap={3}>
          <Text type="large">4. 课节信息</Text>
          {resolvedPickStart && pickEnd ? (
            <Text>
              将约 {formatLocal(resolvedPickStart)} → {formatHm(pickEnd)}（{duration} 分钟）
            </Text>
          ) : (
            <Text type="supporting">选一天后，从空档里挑一段具体课时</Text>
          )}
          <TextInput label="标题" value={title} onChange={setTitle} />
          <TextInput label="科目" value={subject} onChange={setSubject} />
          <TextInput label="地点" value={location} onChange={setLocation} />
          <TextInput label="ClassIn 链接" value={classinUrl} onChange={setClassinUrl} />
          <CheckboxInput
            label="强制排课（绕过空档，仍检查时间冲突）"
            value={force}
            onChange={setForce}
          />
          {force ? (
            <Stack gap={3}>
              <TextInput
                label="强制原因"
                value={forceReason}
                onChange={setForceReason}
                isRequired
              />
              <TextInput
                label="强制开始 yyyy-MM-dd HH:mm:ss"
                value={forceStart}
                onChange={setForceStart}
              />
              <TextInput
                label="强制结束 yyyy-MM-dd HH:mm:ss"
                value={forceEnd}
                onChange={setForceEnd}
              />
            </Stack>
          ) : null}
          <Stack direction="horizontal" justify="end">
            <Button
              label={book.isPending ? '提交中…' : '确认预约'}
              variant="primary"
              isDisabled={
                book.isPending ||
                !teacherId ||
                !studentId ||
                (!resolvedStart && !force) ||
                (force && !forceReason.trim())
              }
              isLoading={book.isPending}
              onClick={handleSubmit}
            />
          </Stack>
        </Stack>
      </Card>
    </Stack>
  );
}
