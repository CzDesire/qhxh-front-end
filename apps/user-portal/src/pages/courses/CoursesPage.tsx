import { Heading, Stack, Text } from '@qhxh/ui';

export default function CoursesPage() {
  return (
    <Stack gap={4} style={{ padding: 'var(--spacing-8)' }}>
      <Heading level={1}>Public Courses</Heading>
      <Text type="body" color="secondary">
        Browse all available courses.
      </Text>
    </Stack>
  );
}
