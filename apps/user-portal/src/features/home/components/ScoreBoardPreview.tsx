import { ArrowUpRight, TrendingUp } from 'lucide-react';
import { Card, Grid, Heading, Stack, Text } from '@qhxh/ui';
import type { ScoreBoardCaseDto } from '@qhxh/types';
import { ScrollReveal } from './ScrollReveal';

interface ScoreBoardPreviewProps {
  cases: ScoreBoardCaseDto[];
}

export function ScoreBoardPreview({ cases }: ScoreBoardPreviewProps) {
  if (cases.length === 0) return null;

  return (
    <ScrollReveal delay={200}>
      <Stack gap={4} data-testid="scoreboard-preview">
        <Stack direction="horizontal" gap={2} vAlign="center">
          <TrendingUp size={20} color="var(--color-success)" />
          <Heading level={3}>提分榜</Heading>
        </Stack>
        <Grid columns={{ minWidth: 220, max: 4 }} gap={3}>
          {cases.slice(0, 4).map((item) => (
            <Card
              key={item.id}
              padding={4}
              style={{
                backgroundColor: 'var(--color-background-surface)',
                border: '1px solid var(--color-border)',
              }}
            >
              <Stack direction="horizontal" hAlign="between" vAlign="center">
                <Stack gap={1}>
                  <Text type="label" weight="medium">
                    {item.studentName}
                  </Text>
                  <Text type="supporting" size="sm">
                    {item.examType.toUpperCase()} {item.beforeScore} → {item.afterScore}
                  </Text>
                </Stack>
                <Stack
                  direction="horizontal"
                  gap={1}
                  vAlign="center"
                  style={{
                    color: 'var(--color-success)',
                    backgroundColor: 'rgba(39, 145, 65, 0.08)',
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-full)',
                  }}
                >
                  <Text type="label" weight="semibold" style={{ color: 'var(--color-success)' }}>
                    +{item.afterScore - item.beforeScore}
                  </Text>
                  <ArrowUpRight size={14} />
                </Stack>
              </Stack>
            </Card>
          ))}
        </Grid>
      </Stack>
    </ScrollReveal>
  );
}
