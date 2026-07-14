import { Grid, Stack, Text, StatCard, DataChart, LineChart, BarChart, Thinking } from '@qhxh/ui';
import { useDashboardStats } from '../features/dashboard/hooks/useDashboardStats';

export default function DashboardPage() {
  const { stats, isLoading } = useDashboardStats();

  if (isLoading || !stats) return <Thinking variant="page" />;

  return (
    <Stack gap={6} padding={0}>
      <Text type="display-2" as="h1">
        数据概览
      </Text>
      <Grid columns={{ minWidth: 240, max: 4 }} gap={4}>
        <StatCard title="总用户数" value={stats.userCount} />
        <StatCard title="今日练习" value={stats.todayPractice} />
        <StatCard title="AI 批改数" value={stats.aiGradingCount} />
        <StatCard title="付费用户" value={stats.paidUserCount} />
      </Grid>
      <Grid columns={{ minWidth: 320, max: 2 }} gap={4}>
        <DataChart title="用户增长">
          <LineChart data={stats.userGrowth} />
        </DataChart>
        <DataChart title="模块练习分布">
          <BarChart data={stats.moduleDistribution} />
        </DataChart>
      </Grid>
    </Stack>
  );
}
