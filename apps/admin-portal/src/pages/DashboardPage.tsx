import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  Grid,
  Stack,
  Text,
  StatCard,
  DataChart,
  LineChart,
  BarChart,
  Thinking,
} from '@qhxh/ui';
import { useDashboardStats } from '../features/dashboard/hooks/useDashboardStats';
import { contentPaths } from '../routes/contentPaths';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { stats, isLoading } = useDashboardStats();

  if (isLoading || !stats) return <Thinking variant="page" />;

  return (
    <Stack gap={6} padding={0}>
      <Stack direction="horizontal" justify="between" vAlign="center">
        <Stack gap={1}>
          <Text type="display-2" as="h1">
            数据看板
          </Text>
          <Text type="supporting">平台运营总览：用户、练习、AI、转化与待办</Text>
        </Stack>
        <Badge label={`待人工批改 ${stats.pendingManualReview}`} variant="warning" />
      </Stack>

      <Grid columns={{ minWidth: 200, max: 4 }} gap={4}>
        <StatCard title="总用户数" value={stats.userCount} />
        <StatCard title="今日活跃" value={stats.todayActive} />
        <StatCard title="付费用户" value={stats.paidUserCount} />
        <StatCard title="会员转化率" value={`${stats.membershipRate}%`} />
        <StatCard title="本周雅思练习" value={stats.weekIeltsPractice} />
        <StatCard title="本周 A-Level 练习" value={stats.weekAlevelPractice} />
        <StatCard title="本周拍照批改" value={stats.weekPhotoCorrection} />
        <StatCard title="本周 AI 会话" value={stats.weekAiSessions} />
      </Grid>

      <Grid columns={{ minWidth: 320, max: 2 }} gap={4}>
        <DataChart title="用户增长趋势（近 7 日）">
          <LineChart data={stats.userGrowth} />
        </DataChart>
        <DataChart title="雅思四科练习分布">
          <BarChart data={stats.ieltsDistribution} />
        </DataChart>
        <DataChart title="A-Level 科目练习分布">
          <BarChart data={stats.alevelDistribution} />
        </DataChart>
        <DataChart title="免费试做 → 会员转化漏斗">
          <BarChart data={stats.conversionFunnel} />
        </DataChart>
        <DataChart title="模块活跃度">
          <BarChart data={stats.moduleActivity} />
        </DataChart>

        <Card padding={4}>
          <Stack gap={3}>
            <Text type="large">快捷操作 / 待办</Text>
            <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
              <Button
                label={`待批改 ${stats.pendingManualReview}`}
                variant="secondary"
                size="sm"
                onClick={() => navigate(contentPaths.alevelPapers)}
              />
              <Button
                label="用户列表"
                variant="secondary"
                size="sm"
                onClick={() => navigate('/users/list')}
              />
              <Button
                label="雅思真题"
                variant="secondary"
                size="sm"
                onClick={() => navigate(contentPaths.ieltsSets)}
              />
              <Button
                label="排课管理"
                variant="secondary"
                size="sm"
                onClick={() => navigate('/schedule/list')}
              />
            </Stack>
            <Text type="supporting">最新注册</Text>
            {stats.recentUsers.map((u) => (
              <Stack key={u.userId} direction="horizontal" justify="between">
                <Text>
                  {u.nickName || u.userName}（{u.userId}）
                </Text>
                <Text type="supporting">{new Date(u.createdAt).toLocaleString()}</Text>
              </Stack>
            ))}
            <Text type="supporting">最近操作</Text>
            {stats.recentLogs.map((log) => (
              <Stack key={log.id} direction="horizontal" justify="between">
                <Text>
                  {log.operatorName} · {log.action}
                </Text>
                <Text type="supporting">{new Date(log.createdAt).toLocaleString()}</Text>
              </Stack>
            ))}
          </Stack>
        </Card>
      </Grid>
    </Stack>
  );
}
