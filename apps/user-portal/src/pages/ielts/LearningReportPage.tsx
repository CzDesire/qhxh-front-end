import { useState } from 'react';
import {
  Button,
  Card,
  EmptyState,
  Grid,
  Heading,
  LineChart,
  Stack,
  StatCard,
  Text,
  Thinking,
} from '@qhxh/ui';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { useLearningReport } from '../../features/ielts/hooks/useIeltsReport';
import { useMembership } from '../../features/ielts/hooks/useMembership';

export default function LearningReportPage() {
  const { canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [period, setPeriod] = useState('30d');
  const { data, isLoading } = useLearningReport(period);

  if (!canPractice) {
    return (
      <IeltsPageShell>
        <EmptyState
          title="该功能需要付费解锁"
          description="开通会员后可查看跨套数学习报告"
          actions={<Button label="了解会员" onClick={() => setUnlockOpen(true)} />}
        />
        <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} />
      </IeltsPageShell>
    );
  }

  if (isLoading) return <Thinking variant="page" />;
  if (!data) {
    return (
      <IeltsPageShell>
        <EmptyState title="暂无报告" description="完成练习后生成学习报告" />
      </IeltsPageShell>
    );
  }

  const accuracyPct = Math.round((data.overallAccuracy ?? 0) * 100);
  const bandLabel =
    data.averageBand != null && Number.isFinite(data.averageBand)
      ? data.averageBand.toFixed(1)
      : '—';

  // Chart series: convert 0–1 accuracy to percent; drop null subject points as 0 for series continuity
  const trendData = (data.subjectTrend ?? []).map((row) => ({
    date: row.date,
    listening: row.listening == null ? null : Math.round(row.listening * 1000) / 10,
    reading: row.reading == null ? null : Math.round(row.reading * 1000) / 10,
    writing: row.writing == null ? null : Math.round(row.writing * 1000) / 10,
    speaking: row.speaking == null ? null : Math.round(row.speaking * 1000) / 10,
  }));

  return (
    <IeltsPageShell>
      <Stack
        direction="horizontal"
        hAlign="between"
        vAlign="center"
        wrap="wrap"
        style={{ gap: 12 }}
      >
        <Stack gap={1}>
          <Heading level={1}>学习报告总览</Heading>
          <Text type="supporting">跨套数聚合趋势与弱项分析</Text>
        </Stack>
        <Stack direction="horizontal" gap={2}>
          {[
            { value: '7d', label: '近 7 天' },
            { value: '30d', label: '近 30 天' },
            { value: '90d', label: '近 90 天' },
          ].map((p) => (
            <Button
              key={p.value}
              size="sm"
              variant={period === p.value ? 'primary' : 'secondary'}
              label={p.label}
              onClick={() => setPeriod(p.value)}
            />
          ))}
        </Stack>
      </Stack>

      <Grid columns={{ minWidth: 160, max: 4 }} gap={3}>
        <StatCard title="正确率" value={`${accuracyPct}%`} />
        <StatCard title="平均 Band" value={bandLabel} />
        <StatCard title="练习次数" value={data.practiceCount} />
        <StatCard title="连续天数" value={data.streakDays} />
      </Grid>

      <Card padding={4}>
        <Heading level={4} style={{ marginBottom: 12 }}>
          四科正确率趋势（%）
        </Heading>
        <LineChart
          data={trendData as unknown as Record<string, string | number>[]}
          xKey="date"
          series={[
            { key: 'listening', label: '听力' },
            { key: 'reading', label: '阅读' },
            { key: 'writing', label: '写作' },
            { key: 'speaking', label: '口语' },
          ]}
          height={300}
        />
      </Card>

      <Card padding={4}>
        <Heading level={4} style={{ marginBottom: 12 }}>
          薄弱知识点
        </Heading>
        <Stack gap={2}>
          {(data.weakKnowledgePoints ?? []).length === 0 ? (
            <Text type="supporting">暂无薄弱知识点</Text>
          ) : (
            data.weakKnowledgePoints.map((kp) => (
              <Stack
                key={kp.id}
                direction="horizontal"
                hAlign="between"
                style={{ paddingBlock: 8, borderBottom: '1px solid var(--color-border)' }}
              >
                <Text type="body">
                  {kp.name}（{IELTS_SUBJECT_LABELS[kp.subject]}）
                </Text>
                <Text type="supporting">
                  掌握度 {Math.round(kp.mastery * 100)}% · 错 {kp.wrongCount} 次
                </Text>
              </Stack>
            ))
          )}
        </Stack>
      </Card>
    </IeltsPageShell>
  );
}
