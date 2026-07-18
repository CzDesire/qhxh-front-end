import { Card, Grid, Heading, Stack, StatCard, Text } from '@qhxh/ui';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';

export default function VocabularyStatsPage() {
  return (
    <IeltsPageShell>
      <Stack gap={2}>
        <Heading level={1}>词汇统计</Heading>
        <Text type="supporting">掌握度分布、学习曲线与复习计划概览</Text>
      </Stack>

      <Grid columns={{ minWidth: 160, max: 4 }} gap={3}>
        <StatCard title="已学单词" value={320} />
        <StatCard title="待复习" value={28} />
        <StatCard title="已掌握" value={146} />
        <StatCard title="连续打卡" value={5} change="天" />
      </Grid>

      <Card padding={4}>
        <Stack gap={2}>
          <Heading level={4}>掌握度分布</Heading>
          <Text type="supporting">新词 18% · 学习中 36% · 熟悉 30% · 掌握 16%</Text>
          <div
            style={{
              display: 'flex',
              height: 12,
              borderRadius: 9999,
              overflow: 'hidden',
            }}
          >
            <div style={{ width: '18%', background: 'var(--color-gray-400)' }} />
            <div style={{ width: '36%', background: 'var(--geist-amber-500, #f5a623)' }} />
            <div style={{ width: '30%', background: 'var(--geist-blue-500, #94ccff)' }} />
            <div style={{ width: '16%', background: 'var(--geist-green-700, #28a948)' }} />
          </div>
        </Stack>
      </Card>

      <Card padding={4}>
        <Stack gap={2}>
          <Heading level={4}>未来 7 天复习计划</Heading>
          {['今天', '明天', '周三', '周四', '周五', '周六', '周日'].map((day, i) => (
            <Stack
              key={day}
              direction="horizontal"
              hAlign="between"
              style={{ paddingBlock: 8, borderBottom: '1px solid var(--color-border)' }}
            >
              <Text type="body">{day}</Text>
              <Text type="supporting">{12 + i * 3} 词</Text>
            </Stack>
          ))}
        </Stack>
      </Card>
    </IeltsPageShell>
  );
}
