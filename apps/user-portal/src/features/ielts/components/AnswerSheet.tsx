import { Card, Grid, Stack, Text } from '@qhxh/ui';
import type { QuestionDto } from '@qhxh/types';

interface AnswerSheetProps {
  questions: QuestionDto[];
  answers: Record<string | number, unknown>;
  currentId?: number;
  onSelect: (questionId: number) => void;
  title?: string;
}

export function AnswerSheet({
  questions,
  answers,
  currentId,
  onSelect,
  title = '答题卡',
}: AnswerSheetProps) {
  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Text type="label" weight="medium">
          {title}
        </Text>
        <Grid columns={5} gap={2}>
          {questions.map((q, idx) => {
            const value = answers[q.id] ?? answers[String(q.id)];
            const answered = value !== undefined && value !== '';
            const isCurrent = currentId === q.id;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onSelect(q.id)}
                aria-label={`第 ${idx + 1} 题`}
                style={{
                  height: 36,
                  borderRadius: 6,
                  border: '1px solid var(--color-border)',
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 150ms ease',
                  borderColor: isCurrent
                    ? 'var(--color-text-primary)'
                    : answered
                      ? 'var(--geist-green-700, #28a948)'
                      : 'var(--color-border)',
                  backgroundColor: isCurrent
                    ? 'var(--color-text-primary)'
                    : answered
                      ? 'var(--geist-green-100, #e8f8ee)'
                      : 'transparent',
                  color: isCurrent
                    ? '#ffffff'
                    : answered
                      ? 'var(--geist-green-900, #0d5c2e)'
                      : 'var(--color-text-primary)',
                }}
              >
                {idx + 1}
              </button>
            );
          })}
        </Grid>
      </Stack>
    </Card>
  );
}
