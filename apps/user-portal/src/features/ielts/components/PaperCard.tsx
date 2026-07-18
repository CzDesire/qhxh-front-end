import { ClickableCard, Stack, Text } from '@qhxh/ui';
import type { PaperDto } from '@qhxh/types';

/** @deprecated 使用 SetCard；保留兼容旧列表 */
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
          {paper.questions.length} 题 · {Math.floor(paper.durationSeconds / 60)} 分钟
        </Text>
      </Stack>
    </ClickableCard>
  );
}
