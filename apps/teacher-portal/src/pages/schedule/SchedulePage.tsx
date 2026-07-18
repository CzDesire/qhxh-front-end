import { Stack } from '@qhxh/ui';
import { PageHeader } from '../../features/teacher/components/PageHeader';
import { ScheduleCalendar } from '../../features/teacher/components/ScheduleCalendar';
import { useScheduleList } from '../../features/teacher/hooks/useSchedule';

export default function SchedulePage() {
  const { data, isLoading } = useScheduleList();

  return (
    <Stack gap={4} padding={0}>
      <PageHeader
        title="我的课表"
        description="1v1 课表只读；距开课 15 分钟内可进入 ClassIn"
      />
      <ScheduleCalendar schedules={data?.rows || []} loading={isLoading} />
    </Stack>
  );
}
