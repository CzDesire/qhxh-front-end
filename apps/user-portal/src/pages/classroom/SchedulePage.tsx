import { Stack, Text, Thinking } from '@qhxh/ui';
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
    return (
      <div className="shell-empty classroom-empty">
        <div className="shell-kicker">
          <i /> 课表
        </div>
        <h2>还没有排课</h2>
        <p>管理员为你预约课后，课表会显示在这里。</p>
      </div>
    );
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
        <p className="classroom-section-label">{title}</p>
        <Text type="supporting">暂无</Text>
      </Stack>
    );
  }
  return (
    <Stack gap={2}>
      <p className="classroom-section-label">{title}</p>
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
                <span className="classroom-mark">
                  {STATUS_LABEL[item.status || 'scheduled'] || item.status || '已排课'}
                </span>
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
      <button
        type="button"
        className="shell-cta shell-cta-sm"
        disabled={!state.enterable}
        onClick={() => {
          if (state.enterable && schedule.classinUrl) openClassIn(schedule.classinUrl);
        }}
      >
        进入教室
      </button>
    </span>
  );
}
