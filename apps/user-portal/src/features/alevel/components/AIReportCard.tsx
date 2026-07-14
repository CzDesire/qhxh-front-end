import { Card, Stack, Text, Token, Section } from '@qhxh/ui';
import { Heading } from '@astryxdesign/core/Heading';
import type { AlevelReportDto } from '@qhxh/types';

interface AIReportCardProps {
  report: AlevelReportDto;
}

export function AIReportCard({ report }: AIReportCardProps) {
  return (
    <Stack gap={6}>
      <Card padding={6}>
        <Stack gap={4}>
          <Stack direction="horizontal" hAlign="between" vAlign="center">
            <Stack gap={1}>
              <Text type="label" color="secondary">
                {report.title}
              </Text>
              <Heading level={2}>
                {report.score} / {report.totalScore}
              </Heading>
            </Stack>
            {report.manualReview && <Token label="Manual Review" color="red" />}
          </Stack>
          <Text type="label" color="secondary">
            Request ID: {report.requestId}
          </Text>
        </Stack>
      </Card>

      <Card padding={4}>
        <Stack gap={2}>
          <Heading level={3}>AI Feedback</Heading>
          <Text type="body" color="secondary" style={{ whiteSpace: 'pre-wrap' }}>
            {report.aiFeedback}
          </Text>
        </Stack>
      </Card>

      <Card padding={0}>
        <Section padding={4} dividers={['bottom']}>
          <Heading level={3}>Corrections</Heading>
        </Section>
        <Stack>
          {report.corrections.map((item) => (
            <Section key={item.questionId} padding={4} dividers={['bottom']}>
              <Stack direction="horizontal" hAlign="between" vAlign="center">
                <Text type="label" weight="medium">
                  Question {item.questionId}
                </Text>
                <Heading level={3}>{item.score} pts</Heading>
              </Stack>
              <Text type="body" color="secondary">
                {item.comment}
              </Text>
            </Section>
          ))}
        </Stack>
      </Card>
    </Stack>
  );
}
