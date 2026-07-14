import { Card } from '@astryxdesign/core/Card';
import { Stack } from '@astryxdesign/core/Stack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import type { PracticeReportDto } from '@qhxh/types';

interface ReportCardProps {
  report: PracticeReportDto;
  style?: React.CSSProperties;
}

export function ReportCard({ report, style }: ReportCardProps) {
  const accuracy =
    report.totalCount > 0 ? Math.round((report.correctCount / report.totalCount) * 100) : 0;

  return (
    <Stack gap={6} style={style}>
      <Card padding={6}>
        <Stack direction="horizontal" justify="between" vAlign="start">
          <Stack gap={1}>
            <Text type="label" color="secondary">
              {report.title}
            </Text>
            <Heading level={2}>
              {report.score} / {report.totalScore}
            </Heading>
          </Stack>
          <Stack gap={1} style={{ textAlign: 'end' }}>
            <Heading level={3}>{accuracy}% Correct</Heading>
            <Text type="label" color="secondary">
              {report.correctCount} / {report.totalCount} Questions
            </Text>
          </Stack>
        </Stack>
      </Card>

      <Card padding={0}>
        <div
          style={{
            padding: 'var(--spacing-3) var(--spacing-4)',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          <Heading level={3}>Answer Details</Heading>
        </div>
        <Stack gap={0}>
          {report.details.map((detail, idx) => (
            <div
              key={detail.questionId}
              style={{
                padding: 'var(--spacing-4)',
                borderBottom: '1px solid var(--color-border)',
              }}
            >
              <Stack direction="horizontal" justify="between" vAlign="center">
                <Text type="label" weight="medium">
                  Question {idx + 1}
                </Text>
                <Text
                  type="label"
                  weight="medium"
                  style={{ color: detail.correct ? 'var(--color-success)' : 'var(--color-error)' }}
                >
                  {detail.correct ? 'Correct' : 'Incorrect'} {detail.score} pts
                </Text>
              </Stack>
              {!detail.correct && (
                <Stack gap={1} style={{ marginTop: 'var(--spacing-2)' }}>
                  <Text type="supporting">Your answer: {formatAnswer(detail.userAnswer)}</Text>
                  <Text type="supporting">
                    Correct answer: {formatAnswer(detail.correctAnswer)}
                  </Text>
                  {detail.explanation && (
                    <Text type="supporting">Explanation: {detail.explanation}</Text>
                  )}
                </Stack>
              )}
            </div>
          ))}
        </Stack>
      </Card>
    </Stack>
  );
}

function formatAnswer(value: unknown): string {
  if (value === undefined || value === null) return '-';
  if (typeof value === 'string') return value || '-';
  if (Array.isArray(value)) return value.length ? value.join(', ') : '-';
  return String(value);
}
