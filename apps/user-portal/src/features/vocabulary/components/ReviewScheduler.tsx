import { Button, Card, Stack, Text } from '@qhxh/ui';
import type { WordDto, WordMasteryDto } from '@qhxh/types';

interface ReviewSchedulerProps {
  words: (WordDto & WordMasteryDto)[];
  onRate?: (wordId: number, level: 'known' | 'vague' | 'unknown') => void;
}

export function ReviewScheduler({ words, onRate }: ReviewSchedulerProps) {
  if (words.length === 0) {
    return (
      <Text type="body" color="secondary">
        No words to review today.
      </Text>
    );
  }

  return (
    <Stack gap={3}>
      {words.map((word) => (
        <Card key={word.id} padding={4}>
          <Stack direction="horizontal" hAlign="between" vAlign="center">
            <Stack gap={1}>
              <Text type="label" weight="medium">
                {word.word}
              </Text>
              <Text type="supporting">{word.definition}</Text>
            </Stack>
            {onRate && (
              <Stack direction="horizontal" gap={2}>
                <Button
                  variant="destructive"
                  size="sm"
                  label="Hard"
                  onClick={() => onRate(word.id, 'unknown')}
                />
                <Button
                  variant="secondary"
                  size="sm"
                  label="Good"
                  onClick={() => onRate(word.id, 'vague')}
                />
                <Button
                  variant="primary"
                  size="sm"
                  label="Easy"
                  onClick={() => onRate(word.id, 'known')}
                />
              </Stack>
            )}
          </Stack>
        </Card>
      ))}
    </Stack>
  );
}
