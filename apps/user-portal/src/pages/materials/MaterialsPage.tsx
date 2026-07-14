import { Heading, Stack, Text } from '@qhxh/ui';

export default function MaterialsPage() {
  return (
    <Stack gap={4} style={{ padding: 'var(--spacing-8)' }}>
      <Heading level={1}>Study Materials</Heading>
      <Text type="body" color="secondary">
        Download PDFs, audio, and video materials.
      </Text>
    </Stack>
  );
}
