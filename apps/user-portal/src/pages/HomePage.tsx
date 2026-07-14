import { Button, Heading, Stack, Text } from '@qhxh/ui';
import { useAuth } from '@qhxh/auth';

export default function HomePage() {
  const { logout } = useAuth();
  return (
    <Stack gap={4} style={{ padding: 'var(--spacing-8)' }}>
      <Heading level={1}>用户端首页</Heading>
      <Text type="body" color="secondary">
        登录成功，后续接入首页模块。
      </Text>
      <Button
        variant="ghost"
        label="退出登录"
        onClick={logout}
        style={{ alignSelf: 'flex-start' }}
      />
    </Stack>
  );
}
