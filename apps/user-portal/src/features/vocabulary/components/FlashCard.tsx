import { useState, type MouseEvent } from 'react';
import { Button, Card, Stack, Text } from '@qhxh/ui';
import { Heading } from '@astryxdesign/core/Heading';
import { Grid } from '@astryxdesign/core/Grid';
import type { WordDto, StudyRate } from '@qhxh/types';
import { STUDY_RATE_LABELS } from '@qhxh/types';

interface FlashCardProps {
  word: WordDto;
  onRate: (level: StudyRate) => void;
}

export function FlashCard({ word, onRate }: FlashCardProps) {
  const [flipped, setFlipped] = useState(false);

  return (
    <Stack gap={6} maxWidth={400} style={{ margin: '0 auto' }}>
      <Card
        padding={8}
        minHeight={240}
        onClick={() => setFlipped(!flipped)}
        onKeyDown={(e: React.KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setFlipped(!flipped);
          }
        }}
        style={{ cursor: 'pointer', textAlign: 'center' }}
      >
        {!flipped ? (
          <Stack gap={2} hAlign="center" vAlign="center" height="100%">
            <Heading level={2}>{word.word || '—'}</Heading>
            {word.phonetic ? (
              <Text type="label" color="secondary">
                {word.phonetic.startsWith('/') ? word.phonetic : `/${word.phonetic}/`}
              </Text>
            ) : (
              <Text type="supporting">点击卡片查看释义</Text>
            )}
          </Stack>
        ) : (
          <Stack gap={4} hAlign="center" vAlign="center" height="100%">
            <Heading level={3}>{word.definition || '（暂无释义）'}</Heading>
            {word.example ? (
              <Text type="body" color="secondary">
                {word.example}
              </Text>
            ) : null}
          </Stack>
        )}
      </Card>

      {flipped && (
        <Grid columns={3} gap={3}>
          <Button
            variant="destructive"
            label={STUDY_RATE_LABELS.forgot}
            onClick={(e: MouseEvent) => {
              e.stopPropagation();
              onRate('forgot');
            }}
          />
          <Button
            variant="secondary"
            label={STUDY_RATE_LABELS.fuzzy}
            onClick={(e: MouseEvent) => {
              e.stopPropagation();
              onRate('fuzzy');
            }}
          />
          <Button
            variant="primary"
            label={STUDY_RATE_LABELS.known}
            onClick={(e: MouseEvent) => {
              e.stopPropagation();
              onRate('known');
            }}
          />
        </Grid>
      )}
    </Stack>
  );
}
