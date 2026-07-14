import { Grid, Stack, Text } from '@qhxh/ui';
import { StatCard, DataChart, BarChart, PieChart, RadarChart } from '@qhxh/ui';
import { Thinking } from '@qhxh/ui';
import { useTeacherDashboardStats } from '../features/dashboard/hooks/useTeacherDashboardStats';

export default function DashboardPage() {
  const { stats, isLoading } = useTeacherDashboardStats();

  if (isLoading || !stats) return <Thinking variant="page" />;

  return (
    <Stack gap={6} padding={0}>
      <Text type="display-2" as="h1">
        教师工作台
      </Text>
      <Grid columns={4} gap={4}>
        <StatCard title="班级数" value={stats.classCount} />
        <StatCard title="待批改" value={stats.pendingGrading} />
        <StatCard title="作业提交率" value={`${stats.homeworkSubmitRate}%`} />
        <StatCard title="学生总数" value={stats.studentCount} />
      </Grid>
      <Grid columns={2} gap={4}>
        <DataChart title="班级平均分">
          <BarChart data={stats.classAverages} />
        </DataChart>
        <DataChart title="近期错题分布">
          <PieChart data={stats.wrongQuestionDistribution} />
        </DataChart>
        <div style={{ gridColumn: 'span 2' }}>
          <DataChart title="学生能力雷达图">
            <RadarChart data={stats.studentAbility} />
          </DataChart>
        </div>
      </Grid>
    </Stack>
  );
}
