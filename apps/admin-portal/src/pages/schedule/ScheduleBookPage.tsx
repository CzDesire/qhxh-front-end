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
import { BookingSlotGrid } from './components/BookingSlotGrid';
import {
  addDays,
  bookedByDate,
  dateWindowsToSlotIndexes,
  durationMinutes,
  formatHm,
  formatLocal,
  formatYmd,
  parseLocal,
  sameDay,
  startOfWeek,
  weekDates,
  windowContains,
  windowOverlaps,
  type TimeSpan,
} from './slotOptions';

const DAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const DURATIONS = [30, 45, 60, 90, 120];

export default function ScheduleBookPage() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [teacherId, setTeacherId] = useState<number | null>(null);
  const [studentIds, setStudentIds] = useState<number[]>([]);
  const [duration, setDuration] = useState(60);
  const [title, setTitle] = useState('课程');
  const [subject, setSubject] = useState('IELTS');
  const [location, setLocation] = useState('线上 ClassIn');
  const [classinUrl, setClassinUrl] = useState('');
  const [force, setForce] = useState(false);
  const [forceReason, setForceReason] = useState('');
  const [selection, setSelection] = useState<TimeSpan | null>(null);
  const [fullDay, setFullDay] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const weekStart = useMemo(() => {
    const d = startOfWeek(new Date());
    return addDays(d, weekOffset * 7);
  }, [weekOffset]);
  const days = weekDates(weekStart);
  const from = formatYmd(days[0]);
  const to = formatYmd(days[6]);
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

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
      setSelection(null);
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
        .filter((w): w is TimeSpan => Boolean(w)),
    [preview?.freeWindows],
  );

  const available = useMemo(() => {
    const out: Record<string, Set<number>> = {};
    for (const day of days) {
      const ymd = formatYmd(day);
      out[ymd] = dateWindowsToSlotIndexes(parsedWindows, day);
    }
    return out;
  }, [days, parsedWindows]);

  const bookedMaps = useMemo(
    () => bookedByDate(preview?.booked || [], days),
    [preview?.booked, days],
  );

  const columns = days.map((d, i) => ({
    key: formatYmd(d),
    title: DAY_LABELS[i],
    subtitle: `${d.getMonth() + 1}/${d.getDate()}`,
    today: sameDay(d, today),
  }));

  const teacherOptions = teacherRows.map((t) => ({
    value: String(t.userId),
    label: t.displayName || t.userName,
  }));

  const forceRequired = Boolean(
    selection && !windowContains(parsedWindows, selection.start, selection.end),
  );
  const forceEnabled = forceRequired || force;

  const handleTeacherChange = (value: string) => {
    setTeacherId(Number(value));
    setStudentIds([]);
    setSelection(null);
    setError(null);
    setSuccess(null);
  };

  const toggleStudent = (id: number, checked: boolean) => {
    setStudentIds((prev) => (checked ? [...prev, id] : prev.filter((x) => x !== id)));
  };

  const handleDuration = (minutes: number) => {
    setDuration(minutes);
    if (!selection) return;
    const nextEnd = new Date(selection.start.getTime() + minutes * 60_000);
    const dayEnd = addDays(
      new Date(
        selection.start.getFullYear(),
        selection.start.getMonth(),
        selection.start.getDate(),
      ),
      1,
    );
    if (nextEnd.getTime() > dayEnd.getTime()) return;
    const next = { start: selection.start, end: nextEnd };
    if (windowOverlaps(bookedMaps.spans[formatYmd(selection.start)] || [], next.start, next.end)) {
      return;
    }
    setSelection(next);
  };

  const handleSelect = (next: TimeSpan | null) => {
    setSelection(next);
    setError(null);
    setSuccess(null);
    if (next && !windowContains(parsedWindows, next.start, next.end)) {
      setForce(true);
    }
  };

  const handleSubmit = async () => {
    if (!teacherId || studentIds.length === 0 || !selection) {
      setError('请选择教师、至少一名学员和时间');
      return;
    }
    if (forceEnabled && !forceReason.trim()) {
      setError('不在可约时间内排课必须填写原因');
      return;
    }
    await book.mutateAsync({
      teacherId,
      studentIds,
      title: title || '课程',
      subject,
      location,
      classinUrl: classinUrl || undefined,
      startTime: formatLocal(selection.start),
      endTime: formatLocal(selection.end),
      status: 'scheduled',
      force: forceEnabled,
      forceReason: forceEnabled ? forceReason : undefined,
    });
  };

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="预约排课"
        description="在 7×24 周历上拖选课时。同一课次可挂多名已绑定学员；空白时段也可强制排课。"
      />

      {error ? <Banner status="error" title={error} /> : null}
      {success ? <Banner status="success" title={success} /> : null}

      <Card padding={4}>
        <Stack gap={3}>
          <Text type="large">1. 选老师与学员</Text>
          <Stack direction="horizontal" gap={3} style={{ flexWrap: 'wrap' }}>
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
              width={280}
            />
            <div style={{ minWidth: 280, flex: 1 }}>
              <Text type="label">学员（可多选）</Text>
              {!teacherId ? (
                <Text type="supporting">请先选择老师</Text>
              ) : bindings.isLoading ? (
                <Text type="supporting">加载绑定学员…</Text>
              ) : students.length === 0 ? (
                <Text type="supporting">该老师暂无绑定学员</Text>
              ) : (
                <Stack gap={2} style={{ marginTop: 8, maxHeight: 220, overflowY: 'auto' }}>
                  {students.map((b) => (
                    <CheckboxInput
                      key={b.studentId}
                      label={b.studentName || String(b.studentId)}
                      value={studentIds.includes(b.studentId)}
                      onChange={(checked) => toggleStudent(b.studentId, checked)}
                    />
                  ))}
                </Stack>
              )}
            </div>
          </Stack>
          {teacherId && !bindings.isLoading && students.length === 0 ? (
            <Text type="supporting">该老师暂无绑定学员，请先到人员管理建立绑定。</Text>
          ) : null}
        </Stack>
      </Card>

      <Card padding={4}>
        <Stack gap={3}>
          <Stack
            direction="horizontal"
            justify="between"
            vAlign="center"
            style={{ flexWrap: 'wrap' }}
            gap={3}
          >
            <Text type="large">
              2. 选时间 · {from} ~ {to}
            </Text>
            <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
              <Button
                size="sm"
                variant="secondary"
                label="上一周"
                onClick={() => {
                  setWeekOffset((n) => n - 1);
                  setSelection(null);
                }}
              />
              <Button
                size="sm"
                variant="secondary"
                label="本周"
                onClick={() => {
                  setWeekOffset(0);
                  setSelection(null);
                }}
              />
              <Button
                size="sm"
                variant="secondary"
                label="下一周"
                onClick={() => {
                  setWeekOffset((n) => n + 1);
                  setSelection(null);
                }}
              />
              <Button
                size="sm"
                variant="ghost"
                label={fullDay ? '显示 07:00–22:00' : '显示 24 小时'}
                onClick={() => setFullDay((v) => !v)}
              />
            </Stack>
          </Stack>

          <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }} vAlign="center">
            <Text type="supporting">单击时长</Text>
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

          {!teacherId ? (
            <Text type="supporting">选择教师后显示可约 / 已排课周历</Text>
          ) : availability.isLoading ? (
            <Text type="supporting">Thinking · 深度思考中</Text>
          ) : (
            <BookingSlotGrid
              columns={columns}
              available={available}
              booked={bookedMaps.cells}
              bookedSpans={bookedMaps.spans}
              selection={selection}
              durationMinutes={duration}
              fullDay={fullDay}
              onSelect={handleSelect}
              onBlocked={(reason) => {
                setError(reason);
                setSuccess(null);
              }}
            />
          )}

          {forceRequired ? (
            <Banner
              status="warning"
              title="所选时间不在老师公布的可约范围内，提交时将按强制排课处理。"
            />
          ) : null}
        </Stack>
      </Card>

      <Card padding={4}>
        <Stack gap={3}>
          <Text type="large">3. 课节信息</Text>
          {selection ? (
            <Text>
              将约 {formatLocal(selection.start)} → {formatHm(selection.end)}（
              {durationMinutes(selection.start, selection.end)} 分钟）
              {forceRequired ? ' · 强制排课' : ''}
            </Text>
          ) : (
            <Text type="supporting">在周历上拖选或单击一段课时</Text>
          )}
          <TextInput label="标题" value={title} onChange={setTitle} />
          <TextInput label="科目" value={subject} onChange={setSubject} />
          <TextInput label="地点" value={location} onChange={setLocation} />
          <TextInput label="ClassIn 链接" value={classinUrl} onChange={setClassinUrl} />
          <CheckboxInput
            label="强制排课（绕过空档，仍检查时间冲突）"
            value={forceEnabled}
            onChange={setForce}
            isDisabled={forceRequired}
          />
          {forceEnabled ? (
            <TextInput label="强制原因" value={forceReason} onChange={setForceReason} isRequired />
          ) : null}
          <Stack direction="horizontal" justify="end">
            <Button
              label={book.isPending ? '提交中…' : '确认预约'}
              variant="primary"
              isDisabled={
                book.isPending ||
                !teacherId ||
                studentIds.length === 0 ||
                !selection ||
                (forceEnabled && !forceReason.trim())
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
