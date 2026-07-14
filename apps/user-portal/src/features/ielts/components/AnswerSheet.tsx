import { Card, Grid, Stack } from '@qhxh/ui';
import { Heading } from '@astryxdesign/core/Heading';
import type { QuestionDto } from '@qhxh/types';

interface AnswerSheetProps {
  questions: QuestionDto[];
  answers: Record<number, unknown>;
  currentId?: number;
  onSelect: (questionId: number) => void;
}

export function AnswerSheet({ questions, answers, currentId, onSelect }: AnswerSheetProps) {
  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Heading level={3}>Answer Sheet</Heading>
        <Grid columns={5} gap={2}>
          {questions.map((q, idx) => {
            const answered = answers[q.id] !== undefined && answers[q.id] !== '';
            const isCurrent = currentId === q.id;
            return (
              <button
                key={q.id}
                onClick={() => onSelect(q.id)}
                style={{
                  height: 36,
                  borderRadius: 'var(--radius-inner)',
                  border: '1px solid var(--color-border)',
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all var(--duration-fast) var(--ease-standard)',
                  borderColor: isCurrent
                    ? 'var(--color-text-primary)'
                    : answered
                      ? 'var(--color-success)'
                      : 'var(--color-border)',
                  backgroundColor: isCurrent
                    ? 'var(--color-text-primary)'
                    : answered
                      ? 'var(--color-success-muted)'
                      : 'transparent',
                  color: isCurrent
                    ? 'var(--color-background-surface)'
                    : answered
                      ? 'var(--color-success)'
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
