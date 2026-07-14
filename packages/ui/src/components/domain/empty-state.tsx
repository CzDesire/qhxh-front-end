import { Stack } from '@astryxdesign/core/Stack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  style?: React.CSSProperties;
}

export function EmptyState({ title, description, action, style }: EmptyStateProps) {
  return (
    <Stack
      gap={3}
      vAlign="center"
      hAlign="center"
      style={{ paddingBlock: 'var(--spacing-12)', textAlign: 'center', ...style }}
    >
      <Heading level={3}>{title}</Heading>
      {description && (
        <Text type="supporting" style={{ maxWidth: 384, textAlign: 'center' }}>
          {description}
        </Text>
      )}
      {action}
    </Stack>
  );
}
