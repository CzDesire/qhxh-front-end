import { useState } from 'react';
import { Button, Card, Stack, Text } from '@qhxh/ui';
import { Heading } from '@astryxdesign/core/Heading';
import { Grid } from '@astryxdesign/core/Grid';
import type { WordDto, StudyRate } from '@qhxh/types';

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
            <Heading level={2}>{word.word}</Heading>
            {word.phonetic && (
              <Text type="label" color="secondary">
                /{word.phonetic}/
              </Text>
            )}
          </Stack>
        ) : (
          <Stack gap={4} hAlign="center" vAlign="center" height="100%">
            <Heading level={3}>{word.definition}</Heading>
            {word.example && (
              <Text type="body" color="secondary">
                {word.example}
              </Text>
            )}
          </Stack>
        )}
      </Card>

      {flipped && (
        <Grid columns={3} gap={3}>
          <Button variant="destructive" label="Unknown" onClick={() => onRate('unknown')} />
          <Button variant="secondary" label="Vague" onClick={() => onRate('vague')} />
          <Button variant="primary" label="Known" onClick={() => onRate('known')} />
        </Grid>
      )}
    </Stack>
  );
}
