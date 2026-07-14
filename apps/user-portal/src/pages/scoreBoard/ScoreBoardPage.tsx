import { Heading, Stack, Text } from '@qhxh/ui';

export default function ScoreBoardPage() {
  return (
    <Stack gap={4} style={{ padding: 'var(--spacing-8)' }}>
      <Heading level={1}>Score Board</Heading>
      <Text type="body" color="secondary">
        Student improvement cases.
      </Text>
    </Stack>
  );
}
