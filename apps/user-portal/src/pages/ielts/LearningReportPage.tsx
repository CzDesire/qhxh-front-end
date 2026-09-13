import { useState } from 'react';
import { Card, Grid, Heading, LineChart, Stack, StatCard, Text, Thinking } from '@qhxh/ui';
import { IELTS_SUBJECT_LABELS } from '@qhxh/types';
import { IeltsPageShell } from '../../features/ielts/components/IeltsPageShell';
import { UnlockDialog } from '../../features/ielts/components/UnlockDialog';
import { useLearningReport } from '../../features/ielts/hooks/useIeltsReport';
import { useMembership } from '../../features/ielts/hooks/useMembership';
import { formatScore } from '../../features/ielts/utils/score';

export default function LearningReportPage() {
  const { canPractice } = useMembership();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [period, setPeriod] = useState('30d');
  const { data, isLoading } = useLearningReport(period);

  if (!canPractice) {
    return (
      <IeltsPageShell>
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            会员
          </p>
          <h1 className="shell-display">该功能需要开通完整练习</h1>
          <p>开通后可查看跨套数学习报告。</p>
          <button type="button" className="shell-cta" onClick={() => setUnlockOpen(true)}>
            了解会员
          </button>
        </div>
        <UnlockDialog open={unlockOpen} onOpenChange={setUnlockOpen} />
      </IeltsPageShell>
    );
  }

  if (isLoading) return <Thinking variant="page" />;
  if (!data) {
    return (
      <IeltsPageShell>
        <div className="shell-empty">
          <p className="shell-kicker">
            <i />
            报告
          </p>
          <h1 className="shell-display">暂无报告</h1>
          <p>完成练习后生成学习报告。</p>
        </div>
      </IeltsPageShell>
    );
  }

  const accuracyPct = Math.round((data.overallAccuracy ?? 0) * 100);
  const bandLabel = formatScore(data.averageBand);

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
          <Heading level={1} className="shell-display">
            学习报告总览
          </Heading>
          <Text type="supporting">跨套数聚合趋势与弱项分析</Text>
        </Stack>
        <Stack direction="horizontal" gap={2}>
          {[
            { value: '7d', label: '近 7 天' },
            { value: '30d', label: '近 30 天' },
            { value: '90d', label: '近 90 天' },
          ].map((p) => (
            <button
              key={p.value}
              type="button"
              className={
                period === p.value
                  ? 'shell-cta shell-cta-sm'
                  : 'shell-cta shell-cta-sm shell-cta-ghost'
              }
              onClick={() => setPeriod(p.value)}
            >
              {p.label}
            </button>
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
                style={{
                  paddingBlock: 8,
                  borderBottom: '1px solid var(--shell-hairline-strong, #00000014)',
                }}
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
