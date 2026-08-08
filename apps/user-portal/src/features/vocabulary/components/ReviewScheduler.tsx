import { Button, Card, Stack, Text } from '@qhxh/ui';
import type { StudyRate, WordDto, WordMasteryDto } from '@qhxh/types';
import { STUDY_RATE_LABELS } from '@qhxh/types';

interface ReviewSchedulerProps {
  words: (WordDto & WordMasteryDto)[];
  onRate?: (wordId: number, level: StudyRate) => void;
}

export function ReviewScheduler({ words, onRate }: ReviewSchedulerProps) {
  if (words.length === 0) {
    return (
      <Text type="body" color="secondary">
        今天没有待复习单词。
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
                  label={STUDY_RATE_LABELS.forgot}
                  onClick={() => onRate(word.id, 'forgot')}
                />
                <Button
                  variant="secondary"
                  size="sm"
                  label={STUDY_RATE_LABELS.fuzzy}
                  onClick={() => onRate(word.id, 'fuzzy')}
                />
                <Button
                  variant="primary"
                  size="sm"
                  label={STUDY_RATE_LABELS.known}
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
