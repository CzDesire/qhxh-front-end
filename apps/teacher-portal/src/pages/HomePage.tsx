import { Button, Stack, Text } from '@qhxh/ui';
import { useAuth } from '@qhxh/auth';

export default function HomePage() {
  const { logout } = useAuth();
  return (
    <Stack gap={4} padding={8}>
      <Text type="display-2" as="h1">
        教师端首页
      </Text>
      <Text type="body" color="secondary">
        登录成功，后续接入首页模块。
      </Text>
      <Button
        label="退出登录"
        variant="ghost"
        onClick={logout}
        style={{ alignSelf: 'flex-start' }}
      />
    </Stack>
  );
}
