import { Badge, Button, EmptyState, Stack, Text, Thinking } from '@qhxh/ui';
import type { ScheduleDto } from '@qhxh/types';
import { useMySchedule } from '../../features/classroom/hooks';
import { getClassInEnterState, openClassIn } from '../../features/classroom/classin';

const STATUS_LABEL: Record<string, string> = {
  scheduled: '已排课',
  completed: '已完成',
  done: '已完成',
  cancelled: '已取消',
  rescheduled: '已调课',
};

const STATUS_VARIANT: Record<string, 'info' | 'success' | 'error' | 'warning' | 'neutral'> = {
  scheduled: 'info',
  completed: 'success',
  done: 'success',
  cancelled: 'error',
  rescheduled: 'warning',
};

function formatWhen(s: string) {
  return s?.replace('T', ' ').slice(0, 16) || '-';
}

function teacherOf(item: ScheduleDto) {
  return item.teacherName || '-';
}

export default function ClassroomSchedulePage() {
  const { data, isLoading } = useMySchedule();
  const rows = Array.isArray(data) ? data : [];

  if (isLoading) return <Thinking variant="page" label="加载中…" />;

  if (!rows.length) {
    return <EmptyState title="还没有排课" description="管理员为你预约课后，课表会显示在这里" />;
  }

  const upcoming = rows.filter((s) => s.status === 'scheduled');
  const rest = rows.filter((s) => s.status !== 'scheduled');

  return (
    <Stack gap={5}>
      <Section title="即将上课" items={upcoming} />
      {rest.length ? <Section title="历史课次" items={rest} /> : null}
    </Stack>
  );
}

function Section({ title, items }: { title: string; items: ScheduleDto[] }) {
  if (!items.length) {
    return (
      <Stack gap={2}>
        <Text type="label">{title}</Text>
        <Text type="supporting">暂无</Text>
      </Stack>
    );
  }
  return (
    <Stack gap={2}>
      <Text type="label">{title}</Text>
      {items.map((item) => (
        <article key={item.id} className="classroom-card">
          <Stack
            direction="horizontal"
            justify="between"
            vAlign="center"
            gap={3}
            style={{ flexWrap: 'wrap' }}
          >
            <Stack gap={1}>
              <Stack direction="horizontal" gap={2} vAlign="center">
                <Text type="body" weight="semibold">
                  {item.title || '课程'}
                </Text>
                <Badge
                  label={STATUS_LABEL[item.status || 'scheduled'] || item.status || '已排课'}
                  variant={STATUS_VARIANT[item.status || 'scheduled'] || 'neutral'}
                />
              </Stack>
              <div className="classroom-meta">
                {formatWhen(item.startTime)} – {formatWhen(item.endTime).slice(-5)}
                {item.subject ? ` · ${item.subject}` : ''}
                {` · ${teacherOf(item)}`}
                {item.location ? ` · ${item.location}` : ''}
              </div>
            </Stack>
            <EnterButton schedule={item} />
          </Stack>
        </article>
      ))}
    </Stack>
  );
}

function EnterButton({ schedule }: { schedule: ScheduleDto }) {
  const state = getClassInEnterState(schedule);
  if (
    schedule.status === 'completed' ||
    schedule.status === 'done' ||
    schedule.status === 'cancelled'
  ) {
    return null;
  }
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
