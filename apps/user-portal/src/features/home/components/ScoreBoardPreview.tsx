import { ArrowUpRight } from 'lucide-react';
import { Card, Grid, Heading, Stack, Text } from '@qhxh/ui';
import type { ScoreBoardCaseDto } from '@qhxh/types';

interface ScoreBoardPreviewProps {
  cases: ScoreBoardCaseDto[];
}

export function ScoreBoardPreview({ cases }: ScoreBoardPreviewProps) {
  if (cases.length === 0) return null;

  return (
    <Stack gap={3}>
      <Heading level={3}>Score Board</Heading>
      <Grid columns={{ minWidth: 240, max: 2 }} gap={3}>
        {cases.slice(0, 4).map((item) => (
          <Card key={item.id} padding={4}>
            <Stack direction="horizontal" hAlign="between" vAlign="center">
              <Stack gap={1}>
                <Text type="label" weight="medium">
                  {item.studentName}
                </Text>
                <Text type="supporting">
                  {item.examType.toUpperCase()} {item.beforeScore} - {item.afterScore}
                </Text>
              </Stack>
              <Stack
                direction="horizontal"
                gap={1}
                vAlign="center"
                style={{ color: 'var(--color-success)' }}
              >
                <Heading level={4} style={{ color: 'var(--color-success)' }}>
                  +{item.afterScore - item.beforeScore}
                </Heading>
                <ArrowUpRight size={16} />
              </Stack>
            </Stack>
          </Card>
        ))}
      </Grid>
    </Stack>
  );
}
