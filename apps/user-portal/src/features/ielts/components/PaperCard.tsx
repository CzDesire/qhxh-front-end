import { ClickableCard, Stack, Text } from '@qhxh/ui';
import type { PaperDto } from '@qhxh/types';

interface PaperCardProps<T extends PaperDto> {
  paper: T;
  onClick?: (paper: T) => void;
}

export function PaperCard<T extends PaperDto>({ paper, onClick }: PaperCardProps<T>) {
  return (
    <ClickableCard
      label={paper.title}
      onClick={() => onClick?.(paper)}
      padding={4}
      style={{ textAlign: 'left', width: '100%' }}
    >
      <Stack gap={1}>
        <Text type="label" weight="medium">
          {paper.title}
        </Text>
        <Text type="supporting">
          {paper.questions.length} questions · {formatDuration(paper.durationSeconds)}
        </Text>
      </Stack>
    </ClickableCard>
  );
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  return `${m} min`;
}
