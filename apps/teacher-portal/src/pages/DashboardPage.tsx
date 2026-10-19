import { useNavigate } from 'react-router-dom';
import { Button, Card, EmptyState, Grid, Stack, StatCard, Text, Thinking } from '@qhxh/ui';
import { BookOpen, CalendarDays, Inbox, TrendingUp } from 'lucide-react';
import { useDashboard } from '../features/teacher/hooks/useDashboard';
import { useTeacherInbox } from '../features/teacher/hooks/useTeacherIelts';
import { getClassInEnterState, openClassIn } from '../features/teacher/utils/classin';
import { formatDateTime, formatTime } from '../features/teacher/utils/format';
import type { ScheduleDto } from '@qhxh/types';

function EnterClassroomButton({ schedule }: { schedule: ScheduleDto }) {
  const state = getClassInEnterState(schedule);
  if (schedule.status === 'completed' || schedule.status === 'cancelled') return null;
  return (
    <span title={state.enterable ? undefined : state.reason}>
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

export default function DashboardPage() {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useDashboard();
  const { data: inbox } = useTeacherInbox();
  const inboxCount = inbox?.count ?? 0;

  if (isLoading) return <Thinking variant="page" />;

  if (isError || !data) {
    return (
      <Stack gap={4} padding={0}>
        <Text type="display-2" as="h1">
          工作台
        </Text>
        <EmptyState title="加载失败，请重试" />
        <Button label="重试" onClick={() => refetch()} />
      </Stack>
    );
  }

  const schedules = data.todaySchedules?.length ? data.todaySchedules : [];

  return (
    <Stack gap={6} padding={0}>
      <Stack gap={1}>
        <Text type="display-2" as="h1">
          工作台
        </Text>
        <Text type="supporting">今天的课次与待批改</Text>
      </Stack>

      <Grid columns={4} gap={4}>
        <StatCard title="本周课次" value={data.weeklyLessons} />
        <StatCard title="待批改" value={data.pendingGrading} />
        <StatCard title="满绩冲刺" value={data.pendingSprintTasks ?? 0} />
        <StatCard title="进行中作业" value={data.activeHomework ?? 0} />
        <StatCard title="名下学员" value={data.activeStudents} />
      </Grid>

      <Grid columns={2} gap={4}>
        <Card padding={4}>
          <Stack gap={3}>
            <Text type="large" as="h2">
              今日 / 近 7 日课表
            </Text>
            {schedules.length === 0 ? (
              <EmptyState title="近 7 日暂无排课" isCompact />
            ) : (
              <Stack gap={2}>
                {schedules.map((s) => (
                  <Stack
                    key={s.id}
                    direction="horizontal"
                    gap={3}
                    vAlign="center"
                    justify="between"
                    padding={2}
                    style={{
                      borderBottom: '1px solid var(--color-border)',
                    }}
                  >
                    <Stack gap={0.5}>
                      <Text type="body" weight="semibold">
                        {s.title}
                      </Text>
                      <Text type="supporting" color="secondary">
                        {formatTime(s.startTime)}–{formatTime(s.endTime)} · {s.studentName || '-'} ·{' '}
                        {s.subject || '-'}
                      </Text>
                    </Stack>
                    <EnterClassroomButton schedule={s} />
                  </Stack>
                ))}
              </Stack>
            )}
            <Button
              label="查看完整课表"
              variant="secondary"
              size="sm"
              onClick={() => navigate('/schedule')}
            />
          </Stack>
        </Card>

        <Card padding={4}>
          <Stack gap={3}>
            <Text type="large" as="h2">
              待批改优先队列
            </Text>
            {(data.recentSubmissions || []).length === 0 ? (
              <EmptyState title="暂无待批改，休息一下" isCompact />
            ) : (
              <Stack gap={2}>
                {data.recentSubmissions.map((item) => (
                  <Stack
                    key={item.submissionId}
                    direction="horizontal"
                    gap={3}
                    vAlign="center"
                    justify="between"
                    padding={2}
                    style={{ borderBottom: '1px solid var(--color-border)' }}
                  >
                    <Stack gap={0.5}>
                      <Text type="body" weight="semibold">
                        {item.studentName} · {item.homeworkTitle}
                      </Text>
                      <Text type="supporting" color="secondary">
                        提交于 {formatDateTime(item.submittedAt)}
                      </Text>
                    </Stack>
                    <Button
                      label="去批改"
                      size="sm"
                      onClick={() => navigate(`/grading/${item.submissionId}`)}
                    />
                  </Stack>
                ))}
              </Stack>
            )}
            <Button
              label="批改中心"
              variant="secondary"
              size="sm"
              onClick={() => navigate('/grading')}
            />
          </Stack>
        </Card>
      </Grid>

      <Card padding={4}>
        <Stack gap={3}>
          <Text type="large" as="h2">
            快捷入口
          </Text>
          <Stack direction="horizontal" gap={3} wrap="wrap">
            <Button
              label="发布作业"
              icon={<BookOpen size={16} />}
              onClick={() => navigate('/homework/new')}
            />
            <Button
              label="查看课表"
              icon={<CalendarDays size={16} />}
              variant="secondary"
              onClick={() => navigate('/schedule')}
            />
            <Button
              label="学生进度"
              icon={<TrendingUp size={16} />}
              variant="secondary"
              onClick={() => navigate('/progress')}
            />
            <Button
              label={`雅思待看${inboxCount > 0 ? `（${inboxCount}）` : ''}`}
              icon={<Inbox size={16} />}
              variant="secondary"
              onClick={() => navigate('/ielts-inbox')}
            />
          </Stack>
        </Stack>
      </Card>
    </Stack>
  );
}
