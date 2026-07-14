import { Heading, Stack, Text } from '@qhxh/ui';

export default function ProfilePage() {
  return (
    <Stack gap={4} style={{ padding: 'var(--spacing-8)' }}>
      <Heading level={1}>My Profile</Heading>
      <Text type="body" color="secondary">
        Manage your account and learning progress.
      </Text>
    </Stack>
  );
}
