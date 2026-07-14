import { Stack, Text } from '@qhxh/ui';
import { useTeacherCrud } from '../../features/teacher/hooks/useTeacherCrud';
import { ScheduleCalendar } from '../../features/teacher/components/ScheduleCalendar';
import type { ScheduleDto } from '@qhxh/types';

export default function SchedulePage() {
  const { list } = useTeacherCrud<ScheduleDto>('schedule');

  return (
    <Stack gap={4} padding={0}>
      <Text type="display-2" as="h1">
        我的课表
      </Text>
      <ScheduleCalendar
        schedules={list.data || []}
        loading={list.isLoading}
        onEdit={(schedule) => {
          // eslint-disable-next-line no-console
          console.log('edit schedule', schedule);
        }}
      />
    </Stack>
  );
}
